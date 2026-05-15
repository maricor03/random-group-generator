// ===== Auth State =====
let currentUser = localStorage.getItem('currentUser') || null;

// ===== Utility =====
function show(elId) {
  const el = document.getElementById(elId);
  if (el) el.style.display = 'flex';
}

function hide(elId) {
  const el = document.getElementById(elId);
  if (el) el.style.display = 'none';
}

function getUsers() {
  return JSON.parse(localStorage.getItem('users') || '[]');
}

function saveUsers(users) {
  localStorage.setItem('users', JSON.stringify(users));
}

function getHistory() {
  const user = currentUser || localStorage.getItem('currentUser');
  if (!user) return [];
  return JSON.parse(localStorage.getItem('history_' + user) || '[]');
}

function saveHistory(history) {
  const user = currentUser || localStorage.getItem('currentUser');
  if (!user) return;
  localStorage.setItem('history_' + user, JSON.stringify(history));
}

// ===== Register =====
function register() {
  hide('regError');
  hide('regPasswordError');
  hide('regLengthError');
  hide('regExistsError');
  hide('regSuccess');

  const username = document.getElementById('regUsername').value.trim();
  const password = document.getElementById('regPassword').value;
  const confirm = document.getElementById('regConfirmPassword').value;

  if (!username || !password || !confirm) {
    show('regError');
    return;
  }

  if (password.length < 5) {
    show('regLengthError');
    return;
  }

  if (password !== confirm) {
    show('regPasswordError');
    return;
  }

  const users = getUsers();
  if (users.find(u => u.username === username)) {
    show('regExistsError');
    return;
  }

  users.push({ username, password });
  saveUsers(users);
  show('regSuccess');

  setTimeout(() => {
    window.location.href = 'login.html';
  }, 1200);
}

// ===== Login =====
function login() {
  hide('loginError');

  const username = document.getElementById('loginUsername').value.trim();
  const password = document.getElementById('loginPassword').value;

  if (!username || !password) {
    show('loginError');
    document.querySelector('#loginError span').textContent = 'Please enter username and password';
    return;
  }

  const users = getUsers();
  const user = users.find(u => u.username === username && u.password === password);

  if (user) {
    localStorage.setItem('currentUser', username);
    currentUser = username;
    window.location.href = 'dashboard.html';
  } else {
    show('loginError');
    document.querySelector('#loginError span').textContent = 'Invalid username or password';
  }
}

// ===== Logout =====
function logout() {
  localStorage.removeItem('currentUser');
  currentUser = null;
  window.location.href = 'login.html';
}

// ===== Display Current User =====
function displayUser() {
  const user = localStorage.getItem('currentUser');
  const displays = document.querySelectorAll('#currentUserDisplay span, #historyUserDisplay span');
  displays.forEach(el => {
    if (el) el.textContent = user || 'User';
  });
}

// ===== Protect Pages =====
function requireAuth() {
  const user = localStorage.getItem('currentUser');
  if (!user) {
    window.location.href = 'login.html';
  }
}

// ===== Generate Groups Steps =====
let generatedGroups = [];
let groupNamesList = [];

function goToStep2() {
  const names = document.getElementById('names').value.trim();
  if (!names) {
    alert('Please enter at least one name.');
    return;
  }
  document.getElementById('step1').classList.remove('active');
  document.getElementById('step2').classList.add('active');
  renderGroupNameInputs();
}

function goToStep1() {
  document.getElementById('step2').classList.remove('active');
  document.getElementById('step1').classList.add('active');
}

function goBackToStep2() {
  document.getElementById('step3').classList.remove('active');
  document.getElementById('step2').classList.add('active');
}

function renderGroupNameInputs() {
  const container = document.getElementById('groupNamesContainer');
  const count = parseInt(document.getElementById('groupCount').value) || 0;
  container.innerHTML = '';

  for (let i = 1; i <= count; i++) {
    const existing = groupNamesList[i - 1] || ('Group ' + i);
    const div = document.createElement('div');
    div.className = 'group-name-input';
    div.innerHTML = `
      <label>Group ${i}</label>
      <input type="text" id="groupName${i}" value="${existing}" placeholder="Name for Group ${i}" />
    `;
    container.appendChild(div);
  }
}

// Re-render inputs when count changes, but preserve existing names
document.addEventListener('input', function(e) {
  if (e.target && e.target.id === 'groupCount') {
    const oldCount = groupNamesList.length;
    const newCount = parseInt(e.target.value) || 0;
    const newNames = [];
    for (let i = 1; i <= newCount; i++) {
      const input = document.getElementById('groupName' + i);
      if (input) {
        newNames.push(input.value.trim() || ('Group ' + i));
      } else if (i <= oldCount) {
        newNames.push(groupNamesList[i - 1]);
      } else {
        newNames.push('Group ' + i);
      }
    }
    groupNamesList = newNames;
    renderGroupNameInputs();
  }
});

function generateGroups() {
  const namesText = document.getElementById('names').value.trim();
  const count = parseInt(document.getElementById('groupCount').value);

  if (!namesText) {
    alert('Please enter names.');
    return;
  }
  if (!count || count < 1) {
    alert('Please enter a valid number of groups.');
    return;
  }

  let names = namesText.split('\n').map(n => n.trim()).filter(n => n);
  if (names.length === 0) {
    alert('Please enter at least one name.');
    return;
  }

  // Collect group names
  groupNamesList = [];
  for (let i = 1; i <= count; i++) {
    const input = document.getElementById('groupName' + i);
    groupNamesList.push(input && input.value.trim() ? input.value.trim() : ('Group ' + i));
  }

  // Shuffle names
  for (let i = names.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [names[i], names[j]] = [names[j], names[i]];
  }

  // Distribute
  const groups = Array.from({ length: count }, () => []);
  names.forEach((name, idx) => {
    groups[idx % count].push(name);
  });

  generatedGroups = groups.map((members, idx) => ({
    name: groupNamesList[idx],
    members: members
  }));

  // Save to history (no duplicates)
  const history = getHistory();
  const entry = {
    date: new Date().toLocaleString(),
    groups: generatedGroups
  };

  // Check for duplicate (same groups same names)
  const isDuplicate = history.some(h => {
    if (h.groups.length !== entry.groups.length) return false;
    return h.groups.every((g, i) => {
      if (g.name !== entry.groups[i].name) return false;
      if (g.members.length !== entry.groups[i].members.length) return false;
      return g.members.every((m, j) => m === entry.groups[i].members[j]);
    });
  });

  if (!isDuplicate) {
    history.unshift(entry);
    saveHistory(history);
  }

  renderResults();
  document.getElementById('step2').classList.remove('active');
  document.getElementById('step3').classList.add('active');
  show('savedNotice');
}

function renderResults() {
  const output = document.getElementById('output');
  output.innerHTML = '';
  generatedGroups.forEach(group => {
    const div = document.createElement('div');
    div.className = 'group-result';
    div.innerHTML = `
      <h4>${escapeHtml(group.name)}</h4>
      <ul>
        ${group.members.map(m => `<li>${escapeHtml(m)}</li>`).join('')}
      </ul>
    `;
    output.appendChild(div);
  });
}

function resetGenerator() {
  document.getElementById('names').value = '';
  document.getElementById('groupCount').value = '';
  document.getElementById('groupNamesContainer').innerHTML = '';
  document.getElementById('output').innerHTML = '';
  groupNamesList = [];
  generatedGroups = [];
  hide('savedNotice');
  document.getElementById('step3').classList.remove('active');
  document.getElementById('step1').classList.add('active');
}

function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

// ===== History Page =====
function renderHistory() {
  const history = getHistory();
  const list = document.getElementById('historyList');
  const empty = document.getElementById('emptyState');

  if (!list) return;

  if (history.length === 0) {
    list.innerHTML = '';
    if (empty) empty.style.display = 'block';
    return;
  }

  if (empty) empty.style.display = 'none';
  list.innerHTML = '';

  history.forEach((entry, index) => {
    const item = document.createElement('div');
    item.className = 'history-item';

    let groupsHtml = '';
    entry.groups.forEach(g => {
      groupsHtml += `
        <div class="group-result">
          <h4>${escapeHtml(g.name)}</h4>
          <ul>
            ${g.members.map(m => `<li>${escapeHtml(m)}</li>`).join('')}
          </ul>
        </div>
      `;
    });

    item.innerHTML = `
      <div class="history-item-header">
        <span class="history-item-date">${escapeHtml(entry.date)}</span>
        <button onclick="deleteHistoryItem(${index})" class="btn btn-danger btn-small">Delete</button>
      </div>
      ${groupsHtml}
    `;
    list.appendChild(item);
  });
}

function deleteHistoryItem(index) {
  const history = getHistory();
  history.splice(index, 1);
  saveHistory(history);
  renderHistory();
}

function clearAllHistory() {
  if (confirm('Are you sure you want to clear all history?')) {
    saveHistory([]);
    renderHistory();
  }
}

// ===== Init =====
document.addEventListener('DOMContentLoaded', function() {
  displayUser();

  const path = window.location.pathname;

  if (path.includes('dashboard.html') || path.includes('generate.html') || path.includes('history.html')) {
    requireAuth();
  }

  if (path.includes('history.html')) {
    renderHistory();
  }

  if (path.includes('generate.html')) {
    hide('savedNotice');
  }
});