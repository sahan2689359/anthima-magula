// Firebase Configuration
const firebaseConfig = {
  apiKey: "AIzaSyDcrea_zaqeSYApv_poTOd0QOUJhJdqURg",
  authDomain: "student-marks-system-70838.firebaseapp.com",
  projectId: "student-marks-system-70838",
  storageBucket: "student-marks-system-70838.firebasestorage.app",
  messagingSenderId: "479485014699",
  appId: "1:479485014699:web:ca298fbf9369bc7d8fbdee",
  measurementId: "G-TB3EE7S5MJ"
};

// Initialize variables
const MAIN_ADMIN = { user: "Sahan", pass: "20250925", roleType: 'Main Admin' };
let users = JSON.parse(localStorage.getItem('systemUsers')) || { staff: [], student: [], admins: [] };
let allMarks = JSON.parse(localStorage.getItem('systemMarks')) || [];
let selectedRole = "student", isRegistrationMode = false, currentUser = null, myChart = null;

// Attach functions to window for HTML access
window.selectRole = function(role) {
    selectedRole = role;
    const bgs = { student: "https://images.unsplash.com/photo-1523240795612-9a054b0db644?q=80&w=1920", staff: "https://images.unsplash.com/photo-1497493292307-31c376b6e479?q=80&w=1920", admin: "https://images.unsplash.com/photo-1550751827-4bd374c3f58b?q=80&w=1920" };
    const overlays = { student: 'var(--overlay-student)', staff: 'var(--overlay-staff)', admin: 'var(--overlay-admin)' };
    document.body.style.backgroundImage = `linear-gradient(${overlays[role]}, ${overlays[role]}), url('${bgs[role]}')`;
    
    document.getElementById('portal-title').innerText = role.toUpperCase() + " PORTAL";
    document.querySelectorAll('#role-selector button').forEach(b => b.classList.remove('active'));
    document.getElementById('btn-' + role).classList.add('active');
    document.getElementById('staff-reg-options').classList.toggle('hidden', role !== 'staff');
    window.toggleAuthMode(false);
};

window.toggleAuthMode = function(isReg) {
    isRegistrationMode = isReg;
    document.getElementById('subject-field').className = (isReg && selectedRole === 'staff') ? "" : "hidden";
    document.getElementById('auth-btn').innerText = isReg ? "Register Account" : "Enter System";
};

window.handleAuth = function() {
    const u = document.getElementById('username').value.trim();
    const p = document.getElementById('password').value.trim();
    if(!u || !p) return alert("Please fill all fields");

    if (selectedRole === 'admin') {
        if (u === MAIN_ADMIN.user && p === MAIN_ADMIN.pass) {
            currentUser = { ...MAIN_ADMIN, mainRole: 'admin' };
        } else {
            const sub = users.admins.find(a => a.user === u && a.pass === p);
            if (sub) currentUser = { ...sub, mainRole: 'admin' };
            else return alert("Invalid Admin Access");
        }
        showDashboard(); return;
    }

    if (isRegistrationMode) {
        let roleType = (selectedRole === 'staff') ? document.querySelector('input[name="staffType"]:checked').value : "Student";
        let sc = (selectedRole === 'staff') ? document.getElementById('subjectCode').value.toUpperCase() : "General";
        users[selectedRole].push({ user: u, pass: p, roleType, subjectCode: sc, approved: false });
        localStorage.setItem('systemUsers', JSON.stringify(users));
        alert("Registration Sent! Access Pending Admin Approval.");
        location.reload();
    } else {
        const found = users[selectedRole].find(user => user.user === u && user.pass === p);
        if (found) {
            if (found.approved) { currentUser = { ...found, mainRole: selectedRole }; showDashboard(); }
            else alert("Access Pending: Admin verification required.");
        } else alert("Invalid Credentials");
    }
};

function showDashboard() {
    document.getElementById('login-screen').classList.add('hidden');
    document.getElementById('dashboard').classList.remove('hidden');
    document.getElementById('welcome-msg').innerText = `Welcome, ${currentUser.user}`;
    document.getElementById('user-badge').innerText = currentUser.roleType || "Student";

    if (currentUser.mainRole === 'admin') {
        document.getElementById('admin-panel').classList.remove('hidden');
        if (currentUser.user === MAIN_ADMIN.user) document.getElementById('main-admin-only').classList.remove('hidden');
        renderAdminTables();
    } else if (currentUser.mainRole === 'staff') {
        document.getElementById('staff-entry').classList.remove('hidden');
        document.getElementById('sub-tag').innerText = `Course: ${currentUser.subjectCode}`;
        document.getElementById(currentUser.roleType === 'Lecturer' ? 'lecturer-fields' : 'demonstrator-fields').classList.remove('hidden');
        if(currentUser.roleType === 'Lecturer') document.getElementById('finalizeBtn').classList.remove('hidden');
    }
    renderMarkTable();
}

function renderAdminTables() {
    const pBody = document.getElementById('pendingBody');
    const sBody = document.getElementById('activeStaffBody');
    const stBody = document.getElementById('activeStudentBody');
    const saBody = document.getElementById('subAdminBody');
    
    pBody.innerHTML = sBody.innerHTML = stBody.innerHTML = saBody.innerHTML = "";
    const isMainAdmin = currentUser.user === MAIN_ADMIN.user;

    users.admins.forEach((admin, i) => {
        let editBtn = isMainAdmin ? `<button class="btn-edit" onclick="editCredentials('admins', ${i})">Edit</button>` : '';
        saBody.innerHTML += `<tr><td>${admin.user}</td><td>${admin.roleType}</td>
            <td>${editBtn} <button class="btn-delete" onclick="deleteSubAdmin(${i})">Remove</button></td></tr>`;
    });

    ['staff', 'student'].forEach(type => {
        users[type].forEach((u, i) => {
            if (!u.approved) {
                pBody.innerHTML += `<tr><td>${u.user}</td><td>${u.roleType}</td><td>${u.subjectCode || 'N/A'}</td>
                    <td><button class="btn-approve" onclick="approveUser('${type}', ${i})">Approve</button>
                    <button class="btn-delete" onclick="deleteUser('${type}', ${i})">Reject</button></td></tr>`;
            } else if (type === 'staff') {
                sBody.innerHTML += `<tr><td>${u.user}</td><td>${u.subjectCode}</td>
                    <td><button class="btn-edit" onclick="editCredentials('staff', ${i})">Edit</button>
                    <button class="btn-delete" onclick="deleteUser('staff', ${i})">Delete</button></td></tr>`;
            } else {
                stBody.innerHTML += `<tr><td>${u.user}</td>
                    <td><button class="btn-edit" onclick="editCredentials('student', ${i})">Edit</button>
                    <button class="btn-delete" onclick="deleteUser('student', ${i})">Delete</button></td></tr>`;
            }
        });
    });
}

window.approveUser = function(type, index) { users[type][index].approved = true; updateSystemUsers(); };
window.deleteUser = function(type, index) { if(confirm("Confirm Deletion?")) { users[type].splice(index, 1); updateSystemUsers(); } };

window.addSubAdmin = function() {
    const u = document.getElementById('subAdminUser').value.trim();
    const p = document.getElementById('subAdminPass').value.trim();
    if(!u || !p) return alert("Fill in username and password");
    users.admins.push({ user: u, pass: p, roleType: 'Sub Admin', approved: true });
    document.getElementById('subAdminUser').value = "";
    document.getElementById('subAdminPass').value = "";
    updateSystemUsers(); 
};

function updateSystemUsers() { localStorage.setItem('systemUsers', JSON.stringify(users)); renderAdminTables(); }

window.saveMarks = function() {
    const isL = currentUser.roleType === 'Lecturer';
    const reg = document.getElementById(isL ? 'stuRegL' : 'stuRegD').value.trim().toUpperCase();
    if(!reg) return alert("Missing Reg No");

    let idx = allMarks.findIndex(m => m.reg === reg && m.sub === currentUser.subjectCode);
    let entry = idx > -1 ? allMarks[idx] : { reg, sub: currentUser.subjectCode, exam: 0, prac: 0, finalized: false };

    if (isL) entry.exam = parseFloat(document.getElementById('examMark').value) || 0;
    else {
        const v = parseFloat(document.getElementById('vivaMark').value) || 0;
        const a = parseFloat(document.getElementById('assignMark').value) || 0;
        const p = parseFloat(document.getElementById('practiceMark').value) || 0;
        entry.prac = (v * 0.3 + a * 0.3 + p * 0.4);
    }
    entry.total = Number(((entry.exam * 0.6) + (entry.prac * 0.4)).toFixed(2));
    if (idx > -1) allMarks[idx] = entry; else allMarks.push(entry);
    localStorage.setItem('systemMarks', JSON.stringify(allMarks));
    alert("Marks Saved."); renderMarkTable();
};

function renderMarkTable() {
    const tbody = document.getElementById('markBody');
    const data = allMarks.filter(m => currentUser.mainRole === 'admin' || (currentUser.mainRole === 'staff' && m.sub === currentUser.subjectCode) || (currentUser.mainRole === 'student' && m.reg === currentUser.user && m.finalized));
    tbody.innerHTML = data.map(m => `<tr><td>${m.sub}</td><td>${m.reg}</td><td>${m.exam}</td><td>${parseFloat(m.prac).toFixed(1)}</td><td>${m.total}</td><td>${m.total >= 40 ? 'PASS' : 'FAIL'}</td></tr>`).join('');
}

window.finalizeAll = function() {
    if(confirm("Publish results for this subject?")) {
        allMarks.forEach(m => { if(m.sub === currentUser.subjectCode) m.finalized = true; });
        localStorage.setItem('systemMarks', JSON.stringify(allMarks));
        alert("Results Live!"); renderMarkTable();
    }
};

window.toggleAnalytics = function() {
    const box = document.getElementById('chart-box');
    box.style.display = box.style.display === 'block' ? 'none' : 'block';
    if(box.style.display === 'block') {
        const ctx = document.getElementById('markChart').getContext('2d');
        if(myChart) myChart.destroy();
        const filtered = allMarks.filter(m => currentUser.mainRole === 'admin' || m.sub === currentUser.subjectCode);
        myChart = new Chart(ctx, { type: 'bar', data: { labels: filtered.map(m => m.reg), datasets: [{ label: 'Final Score', data: filtered.map(m => m.total), backgroundColor: '#3498db' }] } });
    }
};

window.exportPDF = function() { const { jsPDF } = window.jspdf; const doc = new jsPDF(); doc.text("Performance Report", 14, 15); doc.autoTable({ html: '#markTable', startY: 20 }); doc.save("Report.pdf"); };