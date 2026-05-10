// ===== GLOBAL STATE =====
let currentUser = null;
let currentServer = null;
let currentSearchUserId = null;
let currentModalType = null;
let trustedUsersCache = [];

let allData = {
  guilds: [],
  logs: [],
  stats: {
    guildCount: 0,
    userCount: 0
  },
  noteCount: 0,
  warningCount: 0,
  recentLogs: []
};

// ===== INITIALIZATION =====
document.addEventListener('DOMContentLoaded', async () => {
  console.log('🔄 Dashboard wird initialisiert...');
  
  try {
    // Authentifizierung überprüfen
    console.log('🔐 Authentifizierung wird überprüft...');
    const response = await fetch('/api/dashboard', {
      method: 'GET',
      credentials: 'include',
      headers: {
        'Content-Type': 'application/json'
      }
    });
    
    console.log('Response Status:', response.status);
    
    if (!response.ok) {
      console.error('❌ Authentifizierung fehlgeschlagen! Status:', response.status);
      window.location.href = '/login';
      return;
    }
    
    const data = await response.json();
    console.log('Response Data:', data);
    
    if (!data.success) {
      console.error('❌ API antwortet mit success: false');
      window.location.href = '/login';
      return;
    }
    
    // Daten speichern
    currentUser = data.data?.user || null;
    allData = data.data || allData;
    
    if (!currentUser) {
      console.error('❌ Keine Benutzerdaten vorhanden');
      window.location.href = '/login';
      return;
    }
    
    console.log('✅ Benutzer angemeldet:', currentUser.username);
    
    // Benutzername anzeigen
    const userNameEl = document.getElementById('userName');
    if (userNameEl) {
      userNameEl.textContent = currentUser.username;
    }
    
    // Event Listener einrichten
    setupNavigation();
    setupModals();
    setupUserSearch();
    setupSettings();
    setupFilters();
    
    // Overview laden
    loadOverview();
    
    console.log('✅ Dashboard vollständig initialisiert');
  } catch (err) {
    console.error('❌ Init Error:', err);
    window.location.href = '/login';
  }
});

// ===== NAVIGATION SETUP =====
function setupNavigation() {
  // Nav items
  const navItems = document.querySelectorAll('.nav-item');
  navItems.forEach(item => {
    item.addEventListener('click', (e) => {
      e.preventDefault();
      const page = item.getAttribute('data-page');
      if (page) {
        showPage(page);
      }
    });
  });
  
  // Logout button
  const logoutBtn = document.getElementById('logoutBtn');
  if (logoutBtn) {
    logoutBtn.addEventListener('click', logout);
  }
  
  // Menu toggle
  const menuToggle = document.getElementById('menuToggle');
  if (menuToggle) {
    menuToggle.addEventListener('click', toggleSidebar);
  }
}

function showPage(pageName) {
  try {
    // Alle Seiten verstecken
    document.querySelectorAll('.page').forEach(page => {
      page.classList.remove('active');
    });
    
    // Alle Nav-Items deaktivieren
    document.querySelectorAll('.nav-item').forEach(item => {
      item.classList.remove('active');
    });
    
    // Seite anzeigen
    const pageEl = document.getElementById(pageName + '-page');
    if (pageEl) {
      pageEl.classList.add('active');
    }
    
    // Nav-Item aktivieren
    const navItem = document.querySelector(`[data-page="${pageName}"]`);
    if (navItem) {
      navItem.classList.add('active');
    }
    
    // Titel aktualisieren
    const titles = {
      overview: '📊 Überblick',
      servers: '🏰 Server Management',
      logs: '📋 Bot Logs',
      users: '👥 Benutzer Verwaltung',
      settings: '⚙️ Einstellungen'
    };
    
    const pageTitle = document.getElementById('pageTitle');
    if (pageTitle) {
      pageTitle.textContent = titles[pageName] || pageName;
    }
    
    // Seiten-Spezifische Inhalte laden
    switch (pageName) {
      case 'servers':
        loadServers();
        break;
      case 'logs':
        loadLogs();
        break;
      case 'settings':
        loadSettingsPage();
        break;
      case 'overview':
        loadOverview();
        break;
    }
  } catch (err) {
    console.error('❌ Fehler beim Seitenwechsel:', err);
  }
}

function toggleSidebar() {
  const sidebar = document.querySelector('.sidebar');
  if (sidebar) {
    sidebar.classList.toggle('open');
  }
}

// ===== OVERVIEW PAGE =====
function loadOverview() {
  try {
    const { stats = {}, noteCount = 0, warningCount = 0, recentLogs = [], guilds = [] } = allData;
    
    // Stats aktualisieren
    const guildCountEl = document.getElementById('guildCount');
    if (guildCountEl) guildCountEl.textContent = stats.guildCount || 0;
    
    const userCountEl = document.getElementById('userCount');
    if (userCountEl) userCountEl.textContent = (stats.userCount || 0).toLocaleString('de-DE');
    
    const warningCountEl = document.getElementById('warningCount');
    if (warningCountEl) warningCountEl.textContent = warningCount || 0;
    
    const noteCountEl = document.getElementById('noteCount');
    if (noteCountEl) noteCountEl.textContent = noteCount || 0;
    
    // Recent Logs anzeigen
    const logsContainer = document.getElementById('recentLogs');
    if (logsContainer) {
      logsContainer.innerHTML = '';
      
      if (!recentLogs || recentLogs.length === 0) {
        logsContainer.innerHTML = '<p class="placeholder">Keine Logs vorhanden</p>';
      } else {
        recentLogs.slice(0, 5).forEach(log => {
          const item = document.createElement('div');
          item.className = 'log-item';
          item.innerHTML = `
            <div class="log-content">
              <div class="log-action">📌 ${(log.action || 'UNKNOWN').toUpperCase()}</div>
              <div class="log-time">${log.timestamp ? new Date(log.timestamp).toLocaleString('de-DE') : 'Unbekannt'}</div>
            </div>
          `;
          logsContainer.appendChild(item);
        });
      }
    }
    
    // Servers Quick View
    const serversQuick = document.getElementById('serversQuick');
    if (serversQuick) {
      serversQuick.innerHTML = '';
      
      if (!guilds || guilds.length === 0) {
        serversQuick.innerHTML = '<p class="placeholder">Keine Server</p>';
      } else {
        guilds.slice(0, 5).forEach(guild => {
          const item = document.createElement('div');
          item.className = 'server-quick-item';
          const iconHtml = guild.icon ? 
            `<img src="${guild.icon}" style="width: 100%; height: 100%; border-radius: 6px; object-fit: cover;">` :
            (guild.name ? guild.name.charAt(0) : '?');
          
          item.innerHTML = `
            <div style="display: flex; align-items: center; gap: 12px;">
              <div style="width: 40px; height: 40px; border-radius: 6px; background: var(--primary); display: flex; align-items: center; justify-content: center; flex-shrink: 0; font-weight: bold;">
                ${iconHtml}
              </div>
              <div style="flex: 1;">
                <strong>${guild.name || 'Unbekannter Server'}</strong>
                <div style="font-size: 12px; color: var(--text-secondary);">${guild.memberCount || 0} Mitglieder</div>
              </div>
            </div>
          `;
          serversQuick.appendChild(item);
        });
      }
    }
  } catch (err) {
    console.error('❌ Fehler beim Laden der Overview:', err);
  }
}

// ===== SERVERS PAGE =====
async function loadServers() {
  try {
    console.log('📡 Lade Server...');
    const response = await fetch('/api/guilds', { 
      credentials: 'include'
    });
    
    if (!response.ok) {
      console.error('❌ Fehler beim Laden der Server:', response.status);
      return;
    }
    
    const data = await response.json();
    console.log('✅ Server geladen:', data);
    
    if (!data.success) {
      console.error('❌ API antwortet mit success: false');
      return;
    }
    
    const grid = document.getElementById('serversGrid');
    if (!grid) return;
    
    grid.innerHTML = '';
    
    if (!data.guilds || data.guilds.length === 0) {
      grid.innerHTML = '<p class="placeholder">Keine Server gefunden</p>';
      return;
    }
    
    data.guilds.forEach(guild => {
      const card = document.createElement('div');
      card.className = 'server-card';
      
      const iconHtml = guild.icon ? 
        `<img src="${guild.icon}">` :
        (guild.name ? guild.name.charAt(0) : '?');
      
      card.innerHTML = `
        <div class="server-card-header">
          <div class="server-icon">
            ${iconHtml}
          </div>
          <div class="server-info">
            <h3>${guild.name || 'Unbekannter Server'}</h3>
            <p>ID: ${guild.id || 'N/A'}</p>
          </div>
        </div>
        
        <div class="server-stats">
          <div class="server-stat">👥 ${guild.memberCount || 0} Mitglieder</div>
          <div class="server-stat">📺 ${guild.channelCount || 0} Kanäle</div>
        </div>
        
        <div class="server-actions">
          <button class="btn btn-primary" onclick="viewServerSettings('${guild.id}')">⚙️ Einstellungen</button>
          <button class="btn btn-info" onclick="viewServerLogs('${guild.id}')">📋 Logs</button>
        </div>
      `;
      grid.appendChild(card);
    });
  } catch (err) {
    console.error('❌ Fehler beim Laden der Server:', err);
    const grid = document.getElementById('serversGrid');
    if (grid) {
      grid.innerHTML = '<p class="placeholder">Fehler beim Laden der Server</p>';
    }
  }
}

function viewServerSettings(guildId) {
  currentServer = guildId;
  showPage('settings');
  const select = document.getElementById('settingsGuildSelect');
  if (select) {
    select.value = guildId;
    loadServerSettings(guildId);
  }
}

function viewServerLogs(guildId) {
  showPage('logs');
  loadLogsForServer(guildId);
}

// ===== LOGS PAGE =====
async function loadLogs() {
  try {
    console.log('📡 Lade alle Logs...');
    const response = await fetch('/api/logs', { 
      credentials: 'include'
    });
    
    if (!response.ok) {
      console.error('❌ Fehler beim Laden der Logs:', response.status);
      return;
    }
    
    const data = await response.json();
    
    if (!data.success) {
      console.error('❌ API antwortet mit success: false');
      return;
    }
    
    displayLogs(data.logs || []);
  } catch (err) {
    console.error('❌ Fehler beim Laden der Logs:', err);
    const table = document.getElementById('logsTable');
    if (table) {
      table.innerHTML = '<p class="placeholder">Fehler beim Laden der Logs</p>';
    }
  }
}

function displayLogs(logs) {
  const table = document.getElementById('logsTable');
  if (!table) return;
  
  table.innerHTML = '';
  
  if (!logs || logs.length === 0) {
    table.innerHTML = '<p class="placeholder">Keine Logs vorhanden</p>';
    return;
  }
  
  // Header
  const header = document.createElement('div');
  header.className = 'logs-table-header';
  header.innerHTML = `
    <div><strong>Aktion</strong></div>
    <div><strong>Benutzer</strong></div>
    <div><strong>Server</strong></div>
    <div><strong>Zeit</strong></div>
  `;
  table.appendChild(header);
  
  // Rows
  logs.forEach(log => {
    const row = document.createElement('div');
    row.className = 'logs-table-row';
    row.innerHTML = `
      <div><span class="log-action-tag">${log.action || 'UNKNOWN'}</span></div>
      <div>${log.user_id || 'N/A'}</div>
      <div>${log.guild_id || 'N/A'}</div>
      <div>${log.timestamp ? new Date(log.timestamp).toLocaleString('de-DE') : 'Unbekannt'}</div>
    `;
    table.appendChild(row);
  });
}

async function loadLogsForServer(guildId) {
  try {
    const response = await fetch('/api/logs', { 
      credentials: 'include'
    });
    
    if (!response.ok) return;
    
    const data = await response.json();
    if (!data.success) return;
    
    const filtered = (data.logs || []).filter(log => log.guild_id === guildId);
    displayLogs(filtered);
  } catch (err) {
    console.error('❌ Fehler beim Laden der Server-Logs:', err);
  }
}

// ===== FILTER SETUP =====
function setupFilters() {
  const filterInput = document.getElementById('logFilter');
  const typeFilter = document.getElementById('logTypeFilter');
  
  if (filterInput) {
    filterInput.addEventListener('input', applyFilters);
  }
  if (typeFilter) {
    typeFilter.addEventListener('change', applyFilters);
  }
}

function applyFilters() {
  const filterText = (document.getElementById('logFilter')?.value || '').toLowerCase();
  const filterType = document.getElementById('logTypeFilter')?.value || '';
  
  const rows = document.querySelectorAll('.logs-table-row');
  rows.forEach(row => {
    let visible = true;
    
    if (filterText) {
      const content = row.textContent.toLowerCase();
      visible = content.includes(filterText);
    }
    
    if (visible && filterType) {
      const action = row.querySelector('.log-action-tag')?.textContent || '';
      visible = action.toLowerCase().includes(filterType.toLowerCase());
    }
    
    row.style.display = visible ? '' : 'none';
  });
}

// ===== USER SEARCH =====
function setupUserSearch() {
  const searchBtn = document.getElementById('userSearchBtn');
  const searchInput = document.getElementById('userSearchInput');
  
  if (searchBtn) {
    searchBtn.addEventListener('click', searchUser);
  }
  if (searchInput) {
    searchInput.addEventListener('keypress', (e) => {
      if (e.key === 'Enter') {
        searchUser();
      }
    });
  }
  
  // Tab switching
  document.querySelectorAll('.tab-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
      const tab = e.currentTarget.getAttribute('data-tab');
      if (tab) {
        switchUserTab(tab);
      }
    });
  });
}

async function searchUser() {
  const userInput = document.getElementById('userSearchInput');
  if (!userInput) {
    alert('Eingabefeld nicht gefunden!');
    return;
  }
  
  const userId = userInput.value.trim();
  if (!userId) {
    alert('Bitte User ID eingeben!');
    return;
  }
  
  currentSearchUserId = userId;
  
  const resultDiv = document.getElementById('userResult');
  if (resultDiv) {
    resultDiv.style.display = 'block';
  }
  
  const userNameEl = document.getElementById('resultUserName');
  if (userNameEl) {
    userNameEl.textContent = 'Benutzer: ' + userId;
  }
  
  const userIdEl = document.getElementById('resultUserId');
  if (userIdEl) {
    userIdEl.textContent = userId;
  }
  
  await loadUserWarnings(userId);
  await loadUserNotes(userId);
  
  // Zu Ergebnis scrollen
  if (resultDiv) {
    resultDiv.scrollIntoView({ behavior: 'smooth' });
  }
}

async function loadUserWarnings(userId) {
  try {
    const response = await fetch(`/api/user/${userId}/warnings`, {
      credentials: 'include'
    });
    const data = await response.json();
    
    const list = document.getElementById('warningsList');
    if (!list) return;
    
    list.innerHTML = '';
    
    if (!data.success || !data.warnings || data.warnings.length === 0) {
      list.innerHTML = '<p class="placeholder">Keine Warnungen</p>';
      return;
    }
    
    data.warnings.forEach((warning, i) => {
      const item = document.createElement('div');
      item.className = 'list-item';
      item.innerHTML = `
        <div class="list-item-content">
          <strong>⚠️ ${warning.text || 'Keine Beschreibung'}</strong>
          <small>Von: ${warning.by || 'Unbekannt'} • ${warning.time ? new Date(warning.time).toLocaleString('de-DE') : 'Unbekannt'}</small>
        </div>
        <button class="list-item-delete" onclick="deleteUserWarning('${userId}', ${i})">Löschen</button>
      `;
      list.appendChild(item);
    });
  } catch (err) {
    console.error('❌ Fehler beim Laden der Warnungen:', err);
  }
}

async function loadUserNotes(userId) {
  try {
    const response = await fetch(`/api/user/${userId}/notes`, {
      credentials: 'include'
    });
    const data = await response.json();
    
    const list = document.getElementById('notesList');
    if (!list) return;
    
    list.innerHTML = '';
    
    if (!data.success || !data.notes || data.notes.length === 0) {
      list.innerHTML = '<p class="placeholder">Keine Notizen</p>';
      return;
    }
    
    data.notes.forEach((note, i) => {
      const item = document.createElement('div');
      item.className = 'list-item';
      item.innerHTML = `
        <div class="list-item-content">
          <strong>📝 ${note.text || 'Keine Beschreibung'}</strong>
          <small>Von: ${note.by || 'Unbekannt'} • ${note.time ? new Date(note.time).toLocaleString('de-DE') : 'Unbekannt'}</small>
        </div>
        <button class="list-item-delete" onclick="deleteUserNote('${userId}', ${i})">Löschen</button>
      `;
      list.appendChild(item);
    });
  } catch (err) {
    console.error('❌ Fehler beim Laden der Notizen:', err);
  }
}

async function deleteUserWarning(userId, index) {
  if (!confirm('Wirklich löschen?')) return;
  
  try {
    const response = await fetch(`/api/user/${userId}/warning/${index}`, {
      method: 'DELETE',
      credentials: 'include'
    });
    const data = await response.json();
    
    if (data.success) {
      await loadUserWarnings(userId);
    } else {
      alert('Fehler beim Löschen');
    }
  } catch (err) {
    console.error('❌ Fehler beim Löschen der Warnung:', err);
  }
}

async function deleteUserNote(userId, index) {
  if (!confirm('Wirklich löschen?')) return;
  
  try {
    const response = await fetch(`/api/user/${userId}/note/${index}`, {
      method: 'DELETE',
      credentials: 'include'
    });
    const data = await response.json();
    
    if (data.success) {
      await loadUserNotes(userId);
    } else {
      alert('Fehler beim Löschen');
    }
  } catch (err) {
    console.error('❌ Fehler beim Löschen der Notiz:', err);
  }
}

function switchUserTab(tab) {
  try {
    // Alle Tab-Buttons deaktivieren
    document.querySelectorAll('.tab-btn').forEach(b => {
      b.classList.remove('active');
    });
    
    // Alle Tab-Inhalte verstecken
    document.querySelectorAll('.tab-content').forEach(c => {
      c.classList.remove('active');
    });
    
    // Event.target durch das aktuelle Element ersetzen
    const activeBtn = document.querySelector(`[data-tab="${tab}"]`);
    if (activeBtn) {
      activeBtn.classList.add('active');
    }
    
    // Tab-Inhalt anzeigen
    const content = document.getElementById(tab + '-content');
    if (content) {
      content.classList.add('active');
    }
  } catch (err) {
    console.error('❌ Fehler beim Tab-Wechsel:', err);
  }
}

// ===== MODALS =====
function setupModals() {
  const modal = document.getElementById('modal');
  const closeBtn = document.querySelector('.close-btn');
  const closeAlt = document.querySelector('.close-btn-alt');
  
  if (closeBtn) {
    closeBtn.addEventListener('click', () => {
      if (modal) modal.classList.remove('show');
    });
  }
  if (closeAlt) {
    closeAlt.addEventListener('click', () => {
      if (modal) modal.classList.remove('show');
    });
  }
  
  const addWarningBtn = document.getElementById('addWarningBtn');
  if (addWarningBtn) {
    addWarningBtn.addEventListener('click', () => {
      openModal('Verwarnung hinzufügen', 'warning');
    });
  }
  
  const addNoteBtn = document.getElementById('addNoteBtn');
  if (addNoteBtn) {
    addNoteBtn.addEventListener('click', () => {
      openModal('Notiz hinzufügen', 'note');
    });
  }
  
  const modalForm = document.getElementById('modalForm');
  if (modalForm) {
    modalForm.addEventListener('submit', submitModal);
  }
}

function openModal(title, type) {
  currentModalType = type;
  const modalTitle = document.getElementById('modalTitle');
  if (modalTitle) {
    modalTitle.textContent = title;
  }
  
  const modalInput = document.getElementById('modalInput');
  if (modalInput) {
    modalInput.value = '';
  }
  
  const modal = document.getElementById('modal');
  if (modal) {
    modal.classList.add('show');
  }
}

async function submitModal(e) {
  e.preventDefault();
  
  try {
    const modalInput = document.getElementById('modalInput');
    const text = (modalInput?.value || '').trim();
    
    if (!text) {
      alert('Bitte Text eingeben!');
      return;
    }
    
    if (!currentSearchUserId) {
      alert('Bitte erst einen Benutzer suchen!');
      return;
    }
    
    const endpoint = currentModalType === 'warning' ? 'warn' : 'note';
    
    const response = await fetch(`/api/user/${currentSearchUserId}/${endpoint}`, {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text })
    });
    
    const data = await response.json();
    if (data.success) {
      const modal = document.getElementById('modal');
      if (modal) {
        modal.classList.remove('show');
      }
      
      if (currentModalType === 'warning') {
        await loadUserWarnings(currentSearchUserId);
      } else {
        await loadUserNotes(currentSearchUserId);
      }
    } else {
      alert('Fehler beim Speichern');
    }
  } catch (err) {
    console.error('❌ Fehler beim Modal submit:', err);
    alert('Fehler beim Speichern');
  }
}

// ===== SETTINGS PAGE =====
function setupSettings() {
  const guildSelect = document.getElementById('settingsGuildSelect');
  if (guildSelect) {
    guildSelect.addEventListener('change', (e) => {
      if (e.target.value) {
        loadServerSettings(e.target.value);
      } else {
        const form = document.getElementById('settingsForm');
        if (form) form.style.display = 'none';
      }
    });
  }
  
  const saveBtn = document.getElementById('saveSettingsBtn');
  if (saveBtn) {
    saveBtn.addEventListener('click', saveSettings);
  }
  
  const resetBtn = document.getElementById('resetSettingsBtn');
  if (resetBtn) {
    resetBtn.addEventListener('click', loadSettingsPage);
  }
  
  const addTrustedBtn = document.getElementById('addTrustedUserBtn');
  if (addTrustedBtn) {
    addTrustedBtn.addEventListener('click', addTrustedUser);
  }
}

async function loadSettingsPage() {
  try {
    console.log('📡 Lade Settings Page...');
    const response = await fetch('/api/guilds', { 
      credentials: 'include'
    });
    
    if (!response.ok) {
      console.error('❌ Fehler beim Laden der Guilds');
      return;
    }
    
    const data = await response.json();
    
    if (!data.success) {
      console.error('❌ API antwortet mit success: false');
      return;
    }
    
    const select = document.getElementById('settingsGuildSelect');
    if (!select) return;
    
    select.innerHTML = '<option value="">Bitte wähle einen Server...</option>';
    
    if (data.guilds && Array.isArray(data.guilds)) {
      data.guilds.forEach(guild => {
        const option = document.createElement('option');
        option.value = guild.id;
        option.textContent = guild.name || 'Unbekannter Server';
        select.appendChild(option);
      });
    }
  } catch (err) {
    console.error('❌ Fehler beim Laden der Settings Page:', err);
  }
}

async function loadServerSettings(guildId) {
  try {
    console.log('📡 Lade Server-Settings für:', guildId);
    const response = await fetch(`/api/guilds/${guildId}`, {
      credentials: 'include'
    });
    
    if (!response.ok) {
      console.error('❌ Fehler beim Laden der Server-Settings');
      return;
    }
    
    const data = await response.json();
    
    if (!data.success) {
      console.error('❌ API antwortet mit success: false');
      return;
    }
    
    const { guild = {}, settings = {} } = data;
    currentServer = guildId;
    
    // Form anzeigen
    const form = document.getElementById('settingsForm');
    if (form) form.style.display = 'block';
    
    // Checkboxes
    const enabledCheckbox = document.getElementById('setting_enabled');
    if (enabledCheckbox) enabledCheckbox.checked = settings.enabled !== false;
    
    const inviteCheckbox = document.getElementById('setting_inviteProtection');
    if (inviteCheckbox) inviteCheckbox.checked = settings.inviteProtection !== false;
    
    const autoVCCheckbox = document.getElementById('setting_autoCreateVC');
    if (autoVCCheckbox) autoVCCheckbox.checked = settings.autoCreateVC !== false;
    
    // Log Channel Select
    const logChannelSelect = document.getElementById('setting_logChannel');
    if (logChannelSelect) {
      logChannelSelect.innerHTML = '';
      
      if (guild.channels && Array.isArray(guild.channels)) {
        guild.channels.forEach(channel => {
          if (channel.type === 0) { // Text channel
            const option = document.createElement('option');
            option.value = channel.id;
            option.textContent = '# ' + (channel.name || 'Unbekannter Kanal');
            if (settings.logChannelId === channel.id) {
              option.selected = true;
            }
            logChannelSelect.appendChild(option);
          }
        });
      }
    }
    
    // Moderation Role Select
    const roleSelect = document.getElementById('setting_moderationRole');
    if (roleSelect) {
      roleSelect.innerHTML = '';
      
      if (guild.roles && Array.isArray(guild.roles)) {
        guild.roles.forEach(role => {
          const option = document.createElement('option');
          option.value = role.id;
          option.textContent = '@' + (role.name || 'Unbekannte Rolle');
          if (settings.moderationRoleId === role.id) {
            option.selected = true;
          }
          roleSelect.appendChild(option);
        });
      }
    }
    
    // Trusted Users laden
    loadTrustedUsers(guildId, settings.trustedUsers || []);
  } catch (err) {
    console.error('❌ Fehler beim Laden der Server-Settings:', err);
  }
}

function loadTrustedUsers(guildId, users) {
  const list = document.getElementById('trustedUsersList');
  if (!list) return;
  
  trustedUsersCache = [...users];
  list.innerHTML = '';
  
  if (!users || users.length === 0) {
    list.innerHTML = '<p class="placeholder">Keine Vertrauenspersonen</p>';
    return;
  }
  
  users.forEach((userId, i) => {
    const item = document.createElement('div');
    item.className = 'list-item';
    item.innerHTML = `
      <div class="list-item-content">
        <strong>${userId}</strong>
      </div>
      <button class="list-item-delete" onclick="removeTrustedUser('${guildId}', ${i})">Entfernen</button>
    `;
    list.appendChild(item);
  });
}

function addTrustedUser() {
  const input = document.getElementById('newTrustedUserId');
  if (!input) return;
  
  const userId = input.value.trim();
  if (!userId) {
    alert('Bitte User ID eingeben!');
    return;
  }
  
  if (!currentServer) {
    alert('Bitte wähle einen Server aus');
    return;
  }
  
  trustedUsersCache.push(userId);
  input.value = '';
  loadTrustedUsers(currentServer, trustedUsersCache);
}

function removeTrustedUser(guildId, index) {
  if (index >= 0 && index < trustedUsersCache.length) {
    trustedUsersCache.splice(index, 1);
    loadTrustedUsers(guildId, trustedUsersCache);
  }
}

async function saveSettings() {
  try {
    if (!currentServer) {
      alert('Bitte wähle einen Server aus');
      return;
    }
    
    const settings = {
      enabled: document.getElementById('setting_enabled')?.checked ?? true,
      inviteProtection: document.getElementById('setting_inviteProtection')?.checked ?? true,
      autoCreateVC: document.getElementById('setting_autoCreateVC')?.checked ?? true,
      logChannelId: document.getElementById('setting_logChannel')?.value || '',
      moderationRoleId: document.getElementById('setting_moderationRole')?.value || '',
      trustedUsers: trustedUsersCache
    };
    
    console.log('💾 Speichere Settings:', settings);
    
    const response = await fetch(`/api/guilds/${currentServer}/settings`, {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ settings })
    });
    
    const data = await response.json();
    if (data.success) {
      alert('✅ Einstellungen gespeichert!');
    } else {
      alert('❌ Fehler beim Speichern der Einstellungen');
    }
  } catch (err) {
    console.error('❌ Fehler beim Speichern:', err);
    alert('Fehler beim Speichern der Einstellungen');
  }
}

// ===== LOGOUT =====
async function logout() {
  if (confirm('Wirklich abmelden?')) {
    try {
      await fetch('/api/logout', { 
        method: 'POST',
        credentials: 'include'
      });
      window.location.href = '/login';
    } catch (err) {
      console.error('❌ Fehler beim Logout:', err);
      window.location.href = '/login';
    }
  }
}
