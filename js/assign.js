(function () {
  const statusEl = document.getElementById('status');
  const toastEl = document.getElementById('toast');

  const periodSelect = document.getElementById('periodSelect');
  const dateGroupSelect = document.getElementById('dateGroupSelect');
  const dateStart = document.getElementById('dateStart');
  const dateEnd = document.getElementById('dateEnd');
  const saveDatesBtn = document.getElementById('saveDatesBtn');
  const addPeriodBtn = document.getElementById('addPeriodBtn');
  const groupDatesSummary = document.getElementById('groupDatesSummary');

  const studentSection = document.getElementById('studentSection');
  const placeSection = document.getElementById('placeSection');
  const studentGroupFilter = document.getElementById('studentGroupFilter');
  const studentSearch = document.getElementById('studentSearch');
  const studentList = document.getElementById('studentList');

  const placeSearch = document.getElementById('placeSearch');
  const placeMatchGroup = document.getElementById('placeMatchGroup');
  const placeList = document.getElementById('placeList');

  const jumpStudentBtn = document.getElementById('jumpStudentBtn');
  const jumpPlaceBtn = document.getElementById('jumpPlaceBtn');
  const selStudentText = document.getElementById('selStudentText');
  const selPlaceText = document.getElementById('selPlaceText');
  const mobileDatesToggle = document.getElementById('mobileDatesToggle');
  const mobileDatesText = document.getElementById('mobileDatesText');
  const actionInputs = document.getElementById('actionInputs');
  const assignDateStart = document.getElementById('assignDateStart');
  const assignDateEnd = document.getElementById('assignDateEnd');
  const assignComment = document.getElementById('assignComment');
  const assignBtn = document.getElementById('assignBtn');

  const assignPeriodFilter = document.getElementById('assignPeriodFilter');
  const assignGroupFilter = document.getElementById('assignGroupFilter');
  const assignSearch = document.getElementById('assignSearch');
  const exportAssignBtn = document.getElementById('exportAssignBtn');
  const exportDatesBtn = document.getElementById('exportDatesBtn');
  const statsRow = document.getElementById('statsRow');
  const unassignedBox = document.getElementById('unassignedBox');
  const assignTable = document.getElementById('assignTable');

  const scriptUrlInput = document.getElementById('scriptUrlInput');
  const saveScriptUrlBtn = document.getElementById('saveScriptUrlBtn');
  const syncStatus = document.getElementById('syncStatus');

  const GROUPS_ORDER = ['ИС1-25', 'ИС2-25', 'ИС-24', 'ИСП-23', 'ОИБ-24'];
  const LS_DATES = 'mestapp_group_dates_v1';
  const LS_ASSIGN = 'mestapp_assignments_v1';
  const LS_PERIODS = 'mestapp_periods_v1';
  const LS_SCRIPT_URL = 'mestapp_apps_script_url_v1';

  let students = [];
  let practices = [];
  let periods = [];
  let currentPeriod = '';
  let groupDates = {};
  let assignments = [];
  let selectedStudent = null;
  let selectedPlace = null;

  function esc(s) {
    return String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  }
  function showToast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add('show');
    clearTimeout(showToast._t);
    showToast._t = setTimeout(() => toastEl.classList.remove('show'), 2600);
  }
  function showStatus(msg, err) {
    statusEl.textContent = msg;
    statusEl.className = 'status' + (err ? ' error' : '');
  }
  function hideStatus() { statusEl.className = 'status hidden'; }
  function isMobile() { return window.matchMedia('(max-width: 768px)').matches; }

  function formatDateDisplay(val) {
    if (!val) return '';
    const s = String(val).trim();
    let m = s.match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (m) return `${m[3]}.${m[2]}.${m[1]}`;
    m = s.match(/^(\d{1,2})\.(\d{1,2})\.(\d{4})$/);
    if (m) return `${m[1].padStart(2,'0')}.${m[2].padStart(2,'0')}.${m[3]}`;
    if (/^\d+(\.\d+)?$/.test(s)) {
      const n = parseFloat(s);
      if (n > 1 && n < 100000) {
        const d = new Date(Date.UTC(1899, 11, 30) + n * 86400000);
        return `${String(d.getUTCDate()).padStart(2,'0')}.${String(d.getUTCMonth()+1).padStart(2,'0')}.${d.getUTCFullYear()}`;
      }
    }
    return s;
  }

  function toIsoDate(val) {
    if (!val) return '';
    const s = String(val).trim();
    let m = s.match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (m) return s;
    m = s.match(/^(\d{1,2})\.(\d{1,2})\.(\d{4})$/);
    if (m) return `${m[3]}-${m[2].padStart(2,'0')}-${m[1].padStart(2,'0')}`;
    if (/^\d+(\.\d+)?$/.test(s)) {
      const n = parseFloat(s);
      if (n > 1 && n < 100000) {
        const d = new Date(Date.UTC(1899, 11, 30) + n * 86400000);
        return `${d.getUTCFullYear()}-${String(d.getUTCMonth()+1).padStart(2,'0')}-${String(d.getUTCDate()).padStart(2,'0')}`;
      }
    }
    return '';
  }

  function defaultDatesForPeriod(period) {
    if (period.includes('2026') && period.toLowerCase().includes('осен')) return { start: '2026-10-01', end: '2026-12-20' };
    if (period.includes('2027') && period.toLowerCase().includes('весн')) return { start: '2027-02-01', end: '2027-05-31' };
    if (period.includes('2027') && period.toLowerCase().includes('осен')) return { start: '2027-10-01', end: '2027-12-20' };
    const y = new Date().getFullYear();
    return { start: `${y}-10-01`, end: `${y}-12-20` };
  }

  function normGroup(g) { return String(g || '').replace(/[()]/g, '').trim(); }

  function extractGroupsFromPractice(r) {
    const set = new Set();
    const raw = normGroup(r['Группа']);
    raw.split(',').map(x => x.trim()).filter(Boolean).forEach(x => set.add(x));
    const basis = String(r['Основание'] || '');
    const m = basis.match(/\(([^)]+)\)/g);
    if (m) {
      m.forEach(part => {
        part.replace(/[()]/g, '').split(',').map(x => x.trim()).filter(Boolean).forEach(x => set.add(x));
      });
    }
    return [...set];
  }

  function getScriptUrl() {
    return (localStorage.getItem(LS_SCRIPT_URL) || (window.CONFIG && CONFIG.appsScriptUrl) || '').trim();
  }

  async function apiGetSync() {
    const url = getScriptUrl();
    if (!url) return null;
    try {
      const r = await fetch(url + (url.includes('?') ? '&' : '?') + 'action=sync', { cache: 'no-store' });
      if (!r.ok) throw new Error('HTTP ' + r.status);
      const data = await r.json();
      if (data && data.ok) return data;
    } catch (e) {
      console.warn('Apps Script sync error', e);
    }
    return null;
  }

  async function apiPost(payload) {
    const url = getScriptUrl();
    if (!url) return null;
    try {
      const r = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify(payload)
      });
      return await r.json();
    } catch (e) {
      console.warn('Apps Script post error', e);
      showToast('Нет связи с Google Таблицей (сохранено локально)');
      return null;
    }
  }

  async function fetchCsv(url) {
    const r = await fetch(url, { cache: 'no-store' });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    const text = await r.text();
    const parsed = Papa.parse(text, { header: true, skipEmptyLines: true });
    return parsed.data.filter(row => Object.values(row).some(v => String(v || '').trim() !== ''));
  }

  function loadLocalState() {
    try {
      const p = JSON.parse(localStorage.getItem(LS_PERIODS) || 'null');
      const d = JSON.parse(localStorage.getItem(LS_DATES) || '{}');
      const a = JSON.parse(localStorage.getItem(LS_ASSIGN) || '[]');
      periods = Array.isArray(p) && p.length ? p : [...(CONFIG.periods || ['Осень 2026', 'Весна 2027', 'Осень 2027'])];
      groupDates = d && typeof d === 'object' ? d : {};
      assignments = Array.isArray(a) ? a : [];
    } catch (_) {
      periods = [...(CONFIG.periods || ['Осень 2026', 'Весна 2027', 'Осень 2027'])];
      groupDates = {};
      assignments = [];
    }
    currentPeriod = localStorage.getItem('mestapp_current_period') || CONFIG.defaultPeriod || 'Осень 2026';
    if (!periods.includes(currentPeriod)) periods.unshift(currentPeriod);
  }

  function saveLocalState() {
    localStorage.setItem(LS_PERIODS, JSON.stringify(periods));
    localStorage.setItem(LS_DATES, JSON.stringify(groupDates));
    localStorage.setItem(LS_ASSIGN, JSON.stringify(assignments));
    localStorage.setItem('mestapp_current_period', currentPeriod);
  }

  function ensureGroupDates(period, group) {
    if (!groupDates[period]) groupDates[period] = {};
    if (!groupDates[period][group]) {
      groupDates[period][group] = defaultDatesForPeriod(period);
    }
    return groupDates[period][group];
  }

  function updateSyncStatus() {
    const url = getScriptUrl();
    if (url) {
      syncStatus.textContent = 'Синхронизация с Google Таблицей включена: ' + url.slice(0, 48) + '...';
      syncStatus.style.color = '#166534';
    } else {
      syncStatus.textContent = 'Google Таблица не подключена — данные сохраняются в браузере и доступны для экспорта в CSV.';
      syncStatus.style.color = '#64748b';
    }
    scriptUrlInput.value = url;
  }

  function allGroups() {
    const set = new Set();
    students.forEach(s => s.group && set.add(s.group));
    practices.forEach(p => p.groups.forEach(g => set.add(g)));
    return [...set].filter(Boolean).sort((a, b) => {
      const ia = GROUPS_ORDER.indexOf(a), ib = GROUPS_ORDER.indexOf(b);
      if (ia >= 0 || ib >= 0) return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib);
      return a.localeCompare(b);
    });
  }

  function populateSelectors() {
    periodSelect.innerHTML = periods.map(p => `<option value="${esc(p)}">${esc(p)}</option>`).join('');
    periodSelect.value = currentPeriod;

    const groups = allGroups();
    dateGroupSelect.innerHTML = groups.map(g => `<option value="${esc(g)}">${esc(g)}</option>`).join('');
    studentGroupFilter.innerHTML = '<option value="">Все группы</option>' + groups.map(g => `<option value="${esc(g)}">${esc(g)}</option>`).join('');
    assignGroupFilter.innerHTML = '<option value="">Все группы</option>' + groups.map(g => `<option value="${esc(g)}">${esc(g)}</option>`).join('');
    assignPeriodFilter.innerHTML = '<option value="">Все периоды</option>' + periods.map(p => `<option value="${esc(p)}">${esc(p)}</option>`).join('');
    assignPeriodFilter.value = currentPeriod;
  }

  function loadDatesIntoInputs() {
    const g = dateGroupSelect.value;
    if (!g) return;
    const d = ensureGroupDates(currentPeriod, g);
    dateStart.value = d.start || '';
    dateEnd.value = d.end || '';
    updateGroupSummary();
  }

  function updateGroupSummary() {
    const g = dateGroupSelect.value;
    if (!g) { groupDatesSummary.textContent = ''; return; }
    const d = ensureGroupDates(currentPeriod, g);
    const cnt = students.filter(s => s.group === g).length;
    groupDatesSummary.innerHTML =
      `Группа <strong>${esc(g)}</strong> · <strong>${esc(currentPeriod)}</strong>: ` +
      `${d.start ? formatDateDisplay(d.start) : '—'} — ${d.end ? formatDateDisplay(d.end) : '—'} ` +
      `(студентов в группе: ${cnt})`;
  }

  function renderStudentsList() {
    const g = studentGroupFilter.value;
    const q = studentSearch.value.trim().toLowerCase();
    const list = students.filter(s => (!g || s.group === g) && (!q || s.name.toLowerCase().includes(q)));
    if (!list.length) {
      studentList.innerHTML = '<div class="empty" style="padding:20px;">Студенты не найдены</div>';
      return;
    }
    studentList.innerHTML = list.map(s => {
      const isSel = selectedStudent && selectedStudent.name === s.name && selectedStudent.group === s.group;
      return `<div class="picker-item${isSel ? ' selected' : ''}" data-name="${esc(s.name)}" data-group="${esc(s.group)}">
        <div class="title">${esc(s.name)}</div>
        <div class="meta"><span class="badge">${esc(s.group)}</span> ${esc(s.birthDate)}</div>
      </div>`;
    }).join('');
    studentList.querySelectorAll('.picker-item').forEach(el => {
      el.onclick = () => {
        const name = el.dataset.name, group = el.dataset.group;
        selectedStudent = students.find(x => x.name === name && x.group === group) || null;
        if (selectedStudent) {
          dateGroupSelect.value = selectedStudent.group;
          studentGroupFilter.value = selectedStudent.group;
          loadDatesIntoInputs();
          const d = ensureGroupDates(currentPeriod, selectedStudent.group);
          assignDateStart.value = d.start || '';
          assignDateEnd.value = d.end || '';
          renderStudentsList();
          renderPlacesList();
          updateSelectedInfo();
          if (isMobile() && !selectedPlace && placeSection) {
            setTimeout(() => {
              const rect = placeSection.getBoundingClientRect();
              if (rect.top > window.innerHeight * 0.55 || rect.top < 0) {
                placeSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
              }
            }, 120);
          }
        }
      };
    });
  }

  function countPlaceLoad(place) {
    return assignments.filter(a => a.period === currentPeriod && a.practiceName === place.name && a.contractNo === place.contractNo).length;
  }

  function renderPlacesList() {
    const q = placeSearch.value.trim().toLowerCase();
    const onlyGroup = placeMatchGroup.checked && selectedStudent;
    const list = practices.filter(p => {
      if (onlyGroup && p.groups.length > 0 && !p.groups.includes(selectedStudent.group)) return false;
      if (q && !p.searchBlob.includes(q)) return false;
      return true;
    });
    if (!list.length) {
      placeList.innerHTML = '<div class="empty" style="padding:20px;">Места не найдены</div>';
      return;
    }
    placeList.innerHTML = list.map(p => {
      const isSel = selectedPlace && selectedPlace.name === p.name && selectedPlace.contractNo === p.contractNo;
      const load = countPlaceLoad(p);
      const gr = p.groups.length ? p.groups.map(g => `<span class="badge">${esc(g)}</span>`).join(' ') : '<span class="badge gray">Без группы</span>';
      const addr = (p.address || '').replace(/\s+/g, ' ').trim();
      return `<div class="picker-item${isSel ? ' selected' : ''}" data-name="${esc(p.name)}" data-contract="${esc(p.contractNo)}">
        <div class="title">${esc(p.name)}</div>
        <div class="meta">${gr} · Дог. ${esc(p.contractNo || '—')}${p.supervisor ? ' · ' + esc(p.supervisor) : ''}${load ? ' · <span class="badge green">Записано: ' + load + '</span>' : ''}</div>
        <div class="addr">${esc(addr)}</div>
      </div>`;
    }).join('');
    placeList.querySelectorAll('.picker-item').forEach(el => {
      el.onclick = () => {
        const name = el.dataset.name, contract = el.dataset.contract;
        selectedPlace = practices.find(x => x.name === name && x.contractNo === contract) || null;
        renderPlacesList();
        updateSelectedInfo();
        if (isMobile()) {
          showToast(selectedPlace ? 'Место выбрано — нажмите «Назначить» внизу' : 'Выбор сброшен');
        }
      };
    });
  }

  function updateMobileDatesText() {
    const s = assignDateStart.value;
    const e = assignDateEnd.value;
    if (s && e) {
      mobileDatesText.textContent = `${formatDateDisplay(s)} — ${formatDateDisplay(e)}`;
    } else {
      mobileDatesText.textContent = 'не заданы';
    }
  }

  function updateSelectedInfo() {
    selStudentText.textContent = selectedStudent ? `${selectedStudent.name} (${selectedStudent.group})` : 'не выбран';
    selPlaceText.textContent = selectedPlace ? `${selectedPlace.name}${selectedPlace.contractNo ? ' (дог. ' + selectedPlace.contractNo + ')' : ''}` : 'не выбрано';
    assignBtn.disabled = !(selectedStudent && selectedPlace);
    updateMobileDatesText();
  }

  function renderAssignments() {
    const pf = assignPeriodFilter.value;
    const gf = assignGroupFilter.value;
    const q = assignSearch.value.trim().toLowerCase();

    const rows = assignments.filter(a => {
      if (pf && a.period !== pf) return false;
      if (gf && a.group !== gf) return false;
      if (q) {
        const blob = [a.studentName, a.practiceName, a.contractNo, a.supervisor, a.comment].join(' ').toLowerCase();
        if (!blob.includes(q)) return false;
      }
      return true;
    });

    const activePeriod = pf || currentPeriod;
    const activeGroup = gf;
    let statsHtml = '';
    if (activeGroup) {
      const total = students.filter(s => s.group === activeGroup).length;
      const assignedSet = new Set(assignments.filter(a => a.period === activePeriod && a.group === activeGroup).map(a => a.studentName));
      const assignedCount = assignedSet.size;
      const unassigned = students.filter(s => s.group === activeGroup && !assignedSet.has(s.name));
      statsHtml =
        `<div class="stat-chip">Период: <b>${esc(activePeriod)}</b></div>` +
        `<div class="stat-chip">Группа: <b>${esc(activeGroup)}</b></div>` +
        `<div class="stat-chip">Всего: <b>${total}</b></div>` +
        `<div class="stat-chip">Назначено: <b>${assignedCount}</b></div>` +
        `<div class="stat-chip">Свободно: <b>${Math.max(0, total - assignedCount)}</b></div>`;
      if (unassigned.length) {
        unassignedBox.style.display = 'block';
        unassignedBox.innerHTML = `<strong>Ещё не выбрали место (${unassigned.length}):</strong> ` +
          unassigned.map(s => esc(s.name)).join(', ');
      } else {
        unassignedBox.style.display = 'none';
      }
    } else {
      statsHtml = `<div class="stat-chip">Всего назначений: <b>${assignments.length}</b></div>`;
      unassignedBox.style.display = 'none';
    }
    statsRow.innerHTML = statsHtml;

    if (!rows.length) {
      assignTable.innerHTML = '<div class="empty">Назначений пока нет</div>';
      return;
    }

    assignTable.innerHTML =
      '<div class="table-wrapper"><table><thead><tr>' +
      '<th>#</th><th>Период</th><th>Даты</th><th>Группа</th><th>ФИО</th><th>Место практики</th><th>№ договора</th><th>Руководитель</th><th>Телефон</th><th>Примечание</th><th></th>' +
      '</tr></thead><tbody>' +
      rows.map((a, i) => `<tr>
        <td class="num" data-label="№">${i + 1}</td>
        <td data-label="Период">${esc(a.period)}</td>
        <td data-label="Даты">${esc(formatDateDisplay(a.dateStart))} — ${esc(formatDateDisplay(a.dateEnd))}</td>
        <td data-label="Группа"><span class="badge">${esc(a.group)}</span></td>
        <td data-label="Студент">${esc(a.studentName)}</td>
        <td data-label="Место">${esc(a.practiceName)}</td>
        <td data-label="Договор">${esc(a.contractNo)}</td>
        <td data-label="Руководитель">${esc(a.supervisor)}</td>
        <td data-label="Телефон">${esc(a.supervisorPhone)}</td>
        <td data-label="Примечание">${esc(a.comment)}</td>
        <td><button type="button" class="danger" data-del="${esc(a.id)}">Удалить</button></td>
      </tr>`).join('') +
      '</tbody></table></div>';

    assignTable.querySelectorAll('button[data-del]').forEach(btn => {
      btn.onclick = () => deleteAssignment(btn.dataset.del);
    });
  }

  async function saveGroupDates() {
    const g = dateGroupSelect.value;
    if (!g) return;
    const start = dateStart.value;
    const end = dateEnd.value;
    if (!start || !end) { showToast('Укажите обе даты'); return; }
    if (start > end) { showToast('Дата начала позже даты окончания'); return; }
    ensureGroupDates(currentPeriod, g);
    groupDates[currentPeriod][g] = { start, end };
    saveLocalState();
    await apiPost({ action: 'saveDate', period: currentPeriod, group: g, start, end });
    updateGroupSummary();
    if (selectedStudent && selectedStudent.group === g) {
      assignDateStart.value = start;
      assignDateEnd.value = end;
      updateMobileDatesText();
    }
    renderAssignments();
    showToast(`Даты для ${g} (${currentPeriod}) сохранены`);
  }

  async function assignStudent() {
    if (!selectedStudent || !selectedPlace) return;
    const period = currentPeriod;
    const group = selectedStudent.group;
    const dateS = assignDateStart.value || ensureGroupDates(period, group).start;
    const dateE = assignDateEnd.value || ensureGroupDates(period, group).end;
    if (!dateS || !dateE) { showToast('Не заданы даты практики'); return; }

    const existingIdx = assignments.findIndex(a => a.period === period && a.studentName === selectedStudent.name);
    if (existingIdx >= 0) {
      const ok = confirm(`У ${selectedStudent.name} уже есть место на период «${period}». Заменить на «${selectedPlace.name}»?`);
      if (!ok) return;
      assignments.splice(existingIdx, 1);
    }

    const rec = {
      id: 'a' + Date.now() + '_' + Math.random().toString(36).slice(2, 7),
      period,
      group,
      dateStart: dateS,
      dateEnd: dateE,
      studentName: selectedStudent.name,
      studentBirth: selectedStudent.birthDate,
      practiceName: selectedPlace.name,
      practiceAddress: (selectedPlace.address || '').replace(/\s+/g, ' ').trim(),
      contractNo: selectedPlace.contractNo,
      contractDate: selectedPlace.contractDate,
      supervisor: selectedPlace.supervisor,
      supervisorPhone: selectedPlace.supervisorPhone,
      supervisorRole: selectedPlace.supervisorRole,
      director: selectedPlace.director,
      directorRole: selectedPlace.directorRole,
      inn: selectedPlace.inn,
      rusprofile: selectedPlace.rusprofile,
      comment: assignComment.value.trim(),
      createdAt: new Date().toISOString()
    };
    assignments.push(rec);
    saveLocalState();
    await apiPost({ action: 'saveAssignment', assignment: rec });

    selectedPlace = null;
    assignComment.value = '';
    renderPlacesList();
    updateSelectedInfo();
    renderAssignments();
    showToast(`Назначено: ${rec.studentName} → ${rec.practiceName}`);
  }

  async function deleteAssignment(id) {
    const idx = assignments.findIndex(a => a.id === id);
    if (idx < 0) return;
    if (!confirm('Удалить назначение?')) return;
    assignments.splice(idx, 1);
    saveLocalState();
    await apiPost({ action: 'deleteAssignment', id });
    renderAssignments();
    renderPlacesList();
    showToast('Назначение удалено');
  }

  function downloadCsv(filename, rows) {
    const csv = '\uFEFF' + rows.map(r => r.map(v => {
      const s = String(v ?? '');
      return /[",\r\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
    }).join(',')).join('\r\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = filename;
    a.click();
    URL.revokeObjectURL(a.href);
  }

  function exportAssignments() {
    const rows = [[
      'ID','Период','Группа','Дата начала','Дата окончания','ФИО','Место практики',
      'Адрес','№ договора','Руководитель','Телефон','Должность руководителя',
      'Директор','Должность директора','ИНН','Rusprofile','Примечание','Создано'
    ]];
    assignments.forEach(a => rows.push([
      a.id, a.period, a.group, formatDateDisplay(a.dateStart), formatDateDisplay(a.dateEnd),
      a.studentName, a.practiceName, a.practiceAddress, a.contractNo,
      a.supervisor, a.supervisorPhone, a.supervisorRole, a.director, a.directorRole,
      a.inn, a.rusprofile, a.comment, a.createdAt
    ]));
    downloadCsv('assignments.csv', rows);
    showToast('Экспорт назначений: assignments.csv');
  }

  function exportDates() {
    const rows = [['Период','Группа','Дата начала','Дата окончания']];
    periods.forEach(p => {
      const map = groupDates[p] || {};
      Object.keys(map).forEach(g => {
        const d = map[g];
        rows.push([p, g, formatDateDisplay(d.start), formatDateDisplay(d.end)]);
      });
    });
    downloadCsv('group_dates.csv', rows);
    showToast('Экспорт дат: group_dates.csv');
  }

  async function init() {
    showStatus('Загрузка данных...', false);
    loadLocalState();

    try {
      const [stRows, prRows] = await Promise.all([
        fetchCsv(CONFIG.studentsCsvUrl).catch(() => fetchCsv('data/students.csv')),
        fetchCsv(CONFIG.practiceCsvUrl).catch(() => fetchCsv('data/practice.csv'))
      ]);

      students = stRows
        .filter(r => (r['ФИО'] || '').trim() && r['ФИО'].trim() !== 'ФИО')
        .map(r => ({
          group: (r['Группа'] || '').trim(),
          name: (r['ФИО'] || '').trim(),
          birthDate: formatDateDisplay(r['Дата рождения'])
        }))
        .sort((a, b) => {
          const ia = GROUPS_ORDER.indexOf(a.group), ib = GROUPS_ORDER.indexOf(b.group);
          return ((ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib)) || a.name.localeCompare(b.name, 'ru');
        });

      practices = prRows
        .filter(r => (r['Юридическое название'] || '').trim() && r['Юридическое название'].trim() !== 'Юридическое название')
        .map(r => ({
          name: (r['Юридическое название'] || '').trim(),
          address: (r['База практики'] || '').trim(),
          contractNo: (r['№ договора'] || '').trim(),
          contractDate: (r['Дата договора'] || '').trim(),
          groups: extractGroupsFromPractice(r),
          supervisor: (r['Руководитель практики'] || '').trim(),
          supervisorPhone: (r['Телефон руководителя'] || '').trim(),
          supervisorRole: (r['Должность руководителя'] || '').trim(),
          director: (r['Директор'] || '').trim(),
          directorRole: (r['Должность директора'] || '').trim(),
          inn: (r['ИНН'] || '').trim(),
          rusprofile: (r['Ссылка Rusprofile'] || '').trim(),
          searchBlob: Object.values(r).join(' ').toLowerCase()
        }));

      const syncData = await apiGetSync();
      if (syncData) {
        if (Array.isArray(syncData.dates) && syncData.dates.length) {
          syncData.dates.forEach(d => {
            if (!groupDates[d.period]) groupDates[d.period] = {};
            groupDates[d.period][d.group] = {
              start: toIsoDate(d.start),
              end: toIsoDate(d.end)
            };
          });
        }
        if (Array.isArray(syncData.assignments)) {
          assignments = syncData.assignments.map(a => ({
            id: String(a.id || ('a' + Math.random().toString(36).slice(2, 8))),
            period: a.period || '',
            group: a.group || '',
            dateStart: toIsoDate(a.dateStart),
            dateEnd: toIsoDate(a.dateEnd),
            studentName: a.studentName || '',
            studentBirth: a.studentBirth || '',
            practiceName: a.practiceName || '',
            practiceAddress: a.practiceAddress || '',
            contractNo: a.contractNo || '',
            contractDate: a.contractDate || '',
            supervisor: a.supervisor || '',
            supervisorPhone: a.supervisorPhone || '',
            supervisorRole: a.supervisorRole || '',
            director: a.director || '',
            directorRole: a.directorRole || '',
            inn: a.inn || '',
            rusprofile: a.rusprofile || '',
            comment: a.comment || '',
            createdAt: a.createdAt || ''
          }));
        }
        saveLocalState();
      }

      populateSelectors();
      loadDatesIntoInputs();
      renderStudentsList();
      renderPlacesList();
      updateSelectedInfo();
      renderAssignments();
      updateSyncStatus();
      hideStatus();

      const params = new URLSearchParams(location.search);
      if (params.get('period')) {
        currentPeriod = params.get('period');
        if (!periods.includes(currentPeriod)) periods.push(currentPeriod);
        populateSelectors();
        loadDatesIntoInputs();
        renderAssignments();
      }
      if (params.get('student')) {
        const sName = params.get('student');
        const st = students.find(x => x.name === sName);
        if (st) {
          selectedStudent = st;
          studentGroupFilter.value = st.group;
          dateGroupSelect.value = st.group;
          loadDatesIntoInputs();
          const d = ensureGroupDates(currentPeriod, st.group);
          assignDateStart.value = d.start;
          assignDateEnd.value = d.end;
          renderStudentsList();
          renderPlacesList();
          updateSelectedInfo();
        }
      }
      if (params.get('place')) {
        const pName = params.get('place');
        const pl = practices.find(x => x.name === pName);
        if (pl) {
          selectedPlace = pl;
          renderPlacesList();
          updateSelectedInfo();
        }
      }
    } catch (e) {
      showStatus('Ошибка загрузки данных: ' + e.message, true);
      console.error(e);
    }
  }

  periodSelect.onchange = () => {
    currentPeriod = periodSelect.value;
    saveLocalState();
    loadDatesIntoInputs();
    if (selectedStudent) {
      const d = ensureGroupDates(currentPeriod, selectedStudent.group);
      assignDateStart.value = d.start || '';
      assignDateEnd.value = d.end || '';
      updateMobileDatesText();
    }
    renderPlacesList();
    renderAssignments();
    assignPeriodFilter.value = currentPeriod;
  };
  dateGroupSelect.onchange = loadDatesIntoInputs;
  saveDatesBtn.onclick = saveGroupDates;
  addPeriodBtn.onclick = () => {
    const name = prompt('Название периода (например, Осень 2028):');
    if (!name || !name.trim()) return;
    const p = name.trim();
    if (!periods.includes(p)) {
      periods.push(p);
      currentPeriod = p;
      saveLocalState();
      populateSelectors();
      loadDatesIntoInputs();
      renderAssignments();
      showToast('Добавлен период: ' + p);
    }
  };

  studentGroupFilter.onchange = renderStudentsList;
  studentSearch.oninput = renderStudentsList;
  placeSearch.oninput = renderPlacesList;
  placeMatchGroup.onchange = renderPlacesList;

  assignBtn.onclick = assignStudent;

  mobileDatesToggle.onclick = () => {
    const open = actionInputs.classList.toggle('expanded');
    mobileDatesToggle.classList.toggle('open', open);
  };
  assignDateStart.onchange = updateMobileDatesText;
  assignDateEnd.onchange = updateMobileDatesText;

  jumpStudentBtn.onclick = () => {
    if (studentSection) studentSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };
  jumpPlaceBtn.onclick = () => {
    if (placeSection) placeSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  assignPeriodFilter.onchange = renderAssignments;
  assignGroupFilter.onchange = renderAssignments;
  assignSearch.oninput = renderAssignments;

  exportAssignBtn.onclick = exportAssignments;
  exportDatesBtn.onclick = exportDates;

  saveScriptUrlBtn.onclick = async () => {
    const u = scriptUrlInput.value.trim();
    localStorage.setItem(LS_SCRIPT_URL, u);
    updateSyncStatus();
    if (u) {
      showStatus('Проверка связи с Google Таблицей...', false);
      const syncData = await apiGetSync();
      if (syncData) {
        showToast('Связь с Google Таблицей установлена!');
        location.reload();
      } else {
        showStatus('Не удалось подключиться к Apps Script. Проверьте URL и доступ «Все».', true);
      }
    } else {
      showToast('URL очищен, сохранение локальное');
    }
  };

  init();
})();