(function () {
  const statusEl = document.getElementById('status');
  const toastEl = document.getElementById('toast');

  const periodSelect = document.getElementById('periodSelect');
  const dateGroupSelect = document.getElementById('dateGroupSelect');
  const dateStart = document.getElementById('dateStart');
  const dateEnd = document.getElementById('dateEnd');
  const metaModules = document.getElementById('metaModules');
  const metaSpecialty = document.getElementById('metaSpecialty');
  const metaCourse = document.getElementById('metaCourse');
  const metaSchedule = document.getElementById('metaSchedule');
  const metaSupervisors = document.getElementById('metaSupervisors');
  const saveDatesBtn = document.getElementById('saveDatesBtn');
  const exportGroupDocBtn = document.getElementById('exportGroupDocBtn');
  const exportGroupReportBtn = document.getElementById('exportGroupReportBtn');
  const addPeriodBtn = document.getElementById('addPeriodBtn');
  const groupDatesSummary = document.getElementById('groupDatesSummary');

  const studentSection = document.getElementById('studentSection');
  const placeSection = document.getElementById('placeSection');
  const studentGroupFilter = document.getElementById('studentGroupFilter');
  const studentSearch = document.getElementById('studentSearch');
  const studentList = document.getElementById('studentList');
  const studentSelectedCount = document.getElementById('studentSelectedCount');
  const selectedStudentsChips = document.getElementById('selectedStudentsChips');
  const selectAllVisibleBtn = document.getElementById('selectAllVisibleBtn');
  const clearStudentsBtn = document.getElementById('clearStudentsBtn');

  const placeSearch = document.getElementById('placeSearch');
  const placeMatchGroup = document.getElementById('placeMatchGroup');
  const placeList = document.getElementById('placeList');

  const jumpStudentBtn = document.getElementById('jumpStudentBtn');
  const jumpPlaceBtn = document.getElementById('jumpPlaceBtn');
  const selStudentText = document.getElementById('selStudentText');
  const selPlaceText = document.getElementById('selPlaceText');
  const mobileDatesToggle = document.getElementById('mobileDatesToggle');
  const mobileDatesText = document.getElementById('mobileDatesText');
  const multiDatesNote = document.getElementById('multiDatesNote');
  const actionInputs = document.getElementById('actionInputs');
  const assignDateStart = document.getElementById('assignDateStart');
  const assignDateEnd = document.getElementById('assignDateEnd');
  const assignComment = document.getElementById('assignComment');
  const assignBtn = document.getElementById('assignBtn');

  const assignPeriodFilter = document.getElementById('assignPeriodFilter');
  const assignGroupFilter = document.getElementById('assignGroupFilter');
  const assignSearch = document.getElementById('assignSearch');
  const refreshSyncBtn = document.getElementById('refreshSyncBtn');
  const exportDocBtn = document.getElementById('exportDocBtn');
  const exportReportBtn = document.getElementById('exportReportBtn');
  const exportTeacherReportBtn = document.getElementById('exportTeacherReportBtn');
  const reportExpelledCheck = document.getElementById('reportExpelledCheck');
  const exportAssignBtn = document.getElementById('exportAssignBtn');
  const exportDatesBtn = document.getElementById('exportDatesBtn');
  const syncInfo = document.getElementById('syncInfo');
  const statsRow = document.getElementById('statsRow');
  const unassignedBox = document.getElementById('unassignedBox');
  const assignTable = document.getElementById('assignTable');

  const scriptUrlInput = document.getElementById('scriptUrlInput');
  const saveScriptUrlBtn = document.getElementById('saveScriptUrlBtn');
  const syncStatus = document.getElementById('syncStatus');

  const GROUPS_ORDER = ['ИС1-25', 'ИС2-25', 'ИС-24', 'ИСП-23', 'ИСВ-23', 'ОИБ-24'];
  const MONTHS_RU = ['января','февраля','марта','апреля','мая','июня','июля','августа','сентября','октября','ноября','декабря'];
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
  let selectedStudents = [];
  let selectedPlace = null;

  function esc(s) {
    return String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  }
  function escMultiline(s) {
    return esc(s).replace(/\n/g, '<br>');
  }
  function normalizeText(s) {
    return String(s ?? '').replace(/\s+/g, ' ').trim();
  }
  function showToast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add('show');
    clearTimeout(showToast._t);
    showToast._t = setTimeout(() => toastEl.classList.remove('show'), 2800);
  }
  function showStatus(msg, err) {
    statusEl.textContent = msg;
    statusEl.className = 'status' + (err ? ' error' : '');
  }
  function hideStatus() { statusEl.className = 'status hidden'; }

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

  function formatDateLong(val) {
    const iso = toIsoDate(val);
    if (!iso) return '—';
    const [y, m, d] = iso.split('-').map(Number);
    if (!y || !m || !d) return '—';
    return `${d} ${MONTHS_RU[m - 1]} ${y}`;
  }

  function defaultMetaForGroup(group) {
    const g = String(group || '').toUpperCase().trim();
    const isOIB = g.startsWith('ОИБ');
    const specialty = isOIB
      ? '10.02.05 Обеспечение информационной безопасности автоматизированных систем'
      : '09.02.07 Информационные системы и программирование';

    if (g === 'ИС-24') {
      return {
        modules: 'ПП.08 ПМ.08 Разработка дизайна веб-приложений, ПП.13 ПМ.13 Техническая поддержка процессов сопровождения веб-приложений',
        specialty,
        course: '2',
        schedule: 'понедельник-пятница',
        supervisors: 'Жирнова Ю.В.\nТарджиманян Л.Н.'
      };
    }
    if (g === 'ИСП-23') {
      return {
        modules: 'ПП.04 ПМ.04 Сопровождение и обслуживание программного обеспечения компьютерных систем, ПП.12 ПМ 12 Разработчик Python',
        specialty,
        course: '3',
        schedule: 'понедельник-пятница',
        supervisors: 'Жирнова Ю.В.\nГришакова Т.Н.'
      };
    }
    if (g === 'ИСВ-23') {
      return {
        modules: 'ПП.05 ПМ.05 Проектирование и разработка информационных систем',
        specialty,
        course: '3',
        schedule: 'понедельник-пятница',
        supervisors: 'Жирнова Ю.В.\nТарджиманян Л.Н.'
      };
    }
    if (g === 'ОИБ-24') {
      return {
        modules: 'ПП.04 ПМ.04 Выполнение работ по одной или нескольким профессиям рабочих, должностям служащих',
        specialty,
        course: '2',
        schedule: 'понедельник-пятница',
        supervisors: 'Жирнова Ю.В.\nТарджиманян Л.Н.'
      };
    }
    if (g === 'ИС1-25' || g === 'ИС2-25') {
      return {
        modules: 'ПМ.14 Выполнение работ по освоению профессии 16199 Оператор ЭВМ',
        specialty,
        course: '2',
        schedule: 'понедельник-пятница',
        supervisors: 'Жирнова Ю.В.\nТарджиманян Л.Н.'
      };
    }
    return {
      modules: '',
      specialty,
      course: '',
      schedule: 'понедельник-пятница',
      supervisors: 'Жирнова Ю.В.\nТарджиманян Л.Н.'
    };
  }

  function defaultDatesForPeriod(period, group) {
    const p = String(period || '').toLowerCase();
    const g = String(group || '').toUpperCase();
    if (p.includes('весн') && p.includes('2026')) {
      if (g === 'ИС-24') return { start: '2026-05-25', end: '2026-06-21' };
      if (g === 'ИСП-23') return { start: '2026-06-08', end: '2026-06-28' };
      if (g === 'ИСВ-23') return { start: '2026-03-24', end: '2026-04-13' };
      if (g === 'ОИБ-24') return { start: '2026-06-02', end: '2026-06-22' };
      return { start: '2026-06-01', end: '2026-06-21' };
    }
    if (p.includes('осен') && p.includes('2026')) {
      if (g === 'ИС1-25' || g === 'ИС2-25') return { start: '2026-12-01', end: '2026-12-21' };
      return { start: '2026-10-01', end: '2026-12-20' };
    }
    if (p.includes('весн') && p.includes('2027')) return { start: '2027-02-01', end: '2027-05-31' };
    if (p.includes('осен') && p.includes('2027')) return { start: '2027-10-01', end: '2027-12-20' };
    const y = new Date().getFullYear();
    return { start: `${y}-10-01`, end: `${y}-12-20` };
  }

  function ensureGroupDates(period, group) {
    if (!groupDates[period]) groupDates[period] = {};
    const defMeta = defaultMetaForGroup(group);
    if (!groupDates[period][group]) {
      const def = defaultDatesForPeriod(period, group);
      groupDates[period][group] = {
        start: def.start,
        end: def.end,
        modules: defMeta.modules,
        specialty: defMeta.specialty,
        course: defMeta.course,
        schedule: defMeta.schedule,
        supervisors: defMeta.supervisors
      };
    } else {
      const cur = groupDates[period][group];
      if (!cur.start || !cur.end) {
        const def = defaultDatesForPeriod(period, group);
        cur.start = cur.start || def.start;
        cur.end = cur.end || def.end;
      }
      if (!cur.modules || !String(cur.modules).trim()) cur.modules = defMeta.modules;
      if (!cur.specialty || !String(cur.specialty).trim()) cur.specialty = defMeta.specialty;
      if (!cur.course || !String(cur.course).trim()) cur.course = defMeta.course;
      if (!cur.schedule || !String(cur.schedule).trim()) cur.schedule = defMeta.schedule;
      if (!cur.supervisors || !String(cur.supervisors).trim()) cur.supervisors = defMeta.supervisors;
    }
    return groupDates[period][group];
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

  function setSyncInfo(text, isError) {
    if (!syncInfo) return;
    syncInfo.innerHTML = text;
    syncInfo.style.color = isError ? '#991b1b' : '#475569';
  }

  function apiJsonp(url, action) {
    return new Promise((resolve) => {
      const cbName = 'mestapp_cb_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6);
      window[cbName] = function (data) { cleanup(); resolve(data); };
      const script = document.createElement('script');
      const sep = url.includes('?') ? '&' : '?';
      script.src = url + sep + 'action=' + encodeURIComponent(action) + '&t=' + Date.now() + '&callback=' + cbName;
      script.onerror = function () { cleanup(); resolve(null); };
      function cleanup() {
        try { delete window[cbName]; } catch (_) { window[cbName] = undefined; }
        if (script.parentNode) script.parentNode.removeChild(script);
      }
      document.body.appendChild(script);
      setTimeout(() => { cleanup(); resolve(null); }, 12000);
    });
  }

  async function apiGetSync() {
    const url = getScriptUrl();
    if (!url) return null;
    apiGetSync.lastError = '';
    try {
      const r = await fetch(url + (url.includes('?') ? '&' : '?') + 'action=sync&t=' + Date.now(), { cache: 'no-store' });
      if (r.ok) {
        const data = await r.json();
        if (data && data.ok) return data;
        if (data && data.error) apiGetSync.lastError = data.error;
      }
    } catch (e) {
      console.warn('Apps Script fetch error, trying JSONP...', e);
    }
    const data = await apiJsonp(url, 'sync');
    if (data && data.ok) return data;
    if (data && data.error) apiGetSync.lastError = data.error;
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
      try { return await r.json(); } catch (_) { return { ok: true }; }
    } catch (e) {
      console.warn('Apps Script post error', e);
      return null;
    }
  }

  async function fetchCsv(url) {
    const r = await fetch(url + (url.includes('?') ? '&' : '?') + 't=' + Date.now(), { cache: 'no-store' });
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
      periods = Array.isArray(p) && p.length ? p : [...(CONFIG.periods || ['Весна 2026', 'Осень 2026', 'Весна 2027', 'Осень 2027'])];
      groupDates = d && typeof d === 'object' ? d : {};
      assignments = Array.isArray(a) ? a : [];
    } catch (_) {
      periods = [...(CONFIG.periods || ['Весна 2026', 'Осень 2026', 'Весна 2027', 'Осень 2027'])];
      groupDates = {};
      assignments = [];
    }
    currentPeriod = localStorage.getItem('mestapp_current_period') || CONFIG.defaultPeriod || 'Весна 2026';
    if (!periods.includes(currentPeriod)) periods.unshift(currentPeriod);
  }

  function saveLocalState() {
    localStorage.setItem(LS_PERIODS, JSON.stringify(periods));
    localStorage.setItem(LS_DATES, JSON.stringify(groupDates));
    localStorage.setItem(LS_ASSIGN, JSON.stringify(assignments));
    localStorage.setItem('mestapp_current_period', currentPeriod);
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

  function groupSort(a, b) {
    const ia = GROUPS_ORDER.indexOf(a), ib = GROUPS_ORDER.indexOf(b);
    if (ia >= 0 || ib >= 0) return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib);
    return a.localeCompare(b);
  }

  function allGroups() {
    const set = new Set();
    students.forEach(s => s.group && set.add(s.group));
    practices.forEach(p => p.groups.forEach(g => set.add(g)));
    assignments.forEach(a => a.group && set.add(a.group));
    return [...set].filter(Boolean).sort(groupSort);
  }

  function repairAllGroupDates() {
    const allP = new Set(periods);
    allP.add(currentPeriod);
    Object.keys(groupDates).forEach(p => allP.add(p));
    const groups = allGroups();
    allP.forEach(p => {
      if (!p) return;
      if (!groupDates[p]) groupDates[p] = {};
      Object.keys(groupDates[p]).forEach(g => ensureGroupDates(p, g));
      groups.forEach(g => ensureGroupDates(p, g));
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
    metaModules.value = d.modules || '';
    metaSpecialty.value = d.specialty || '';
    metaCourse.value = d.course || '';
    metaSchedule.value = d.schedule || '';
    metaSupervisors.value = d.supervisors || '';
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
      `(студентов в группе: ${cnt})` +
      (d.modules ? `<br><span style="color:#64748b;">Модули: ${esc(d.modules)}</span>` : '') +
      (d.supervisors ? `<br><span style="color:#64748b;">Руководители: ${esc(d.supervisors.replace(/\n/g, ', '))}</span>` : '');
  }

  function isStudentSelected(student) {
    return selectedStudents.some(s => s.name === student.name && s.group === student.group);
  }

  function renderSelectedChips() {
    selectedStudentsChips.innerHTML = selectedStudents.map(s => {
      const d = ensureGroupDates(currentPeriod, s.group);
      return `<span class="chip" data-name="${esc(s.name)}" data-group="${esc(s.group)}">
        <span>${esc(s.name)}</span>
        <span class="chip-sub">(${esc(s.group)}: ${esc(formatDateDisplay(d.start))}–${esc(formatDateDisplay(d.end))})</span>
        <button type="button" title="Убрать" data-remove-student="1">×</button>
      </span>`;
    }).join('');

    selectedStudentsChips.querySelectorAll('button[data-remove-student]').forEach(btn => {
      btn.onclick = (e) => {
        e.stopPropagation();
        const chip = btn.closest('.chip');
        const name = chip.dataset.name, group = chip.dataset.group;
        selectedStudents = selectedStudents.filter(s => !(s.name === name && s.group === group));
        renderStudentsList();
        renderSelectedChips();
        renderPlacesList();
        updateSelectedInfo();
      };
    });
  }

  function getVisibleStudents() {
    const g = studentGroupFilter.value;
    const q = studentSearch.value.trim().toLowerCase();
    return students.filter(s => (!g || s.group === g) && (!q || s.name.toLowerCase().includes(q)));
  }

  function renderStudentsList() {
    const list = getVisibleStudents();
    studentSelectedCount.textContent = `Выбрано: ${selectedStudents.length}`;
    if (!list.length) {
      studentList.innerHTML = '<div class="empty" style="padding:20px;">Студенты не найдены</div>';
      renderSelectedChips();
      return;
    }
    studentList.innerHTML = list.map(s => {
      const isSel = isStudentSelected(s);
      return `<div class="picker-item${isSel ? ' selected' : ''}" data-name="${esc(s.name)}" data-group="${esc(s.group)}">
        <div class="title">${esc(s.name)}</div>
        <div class="meta"><span class="badge">${esc(s.group)}</span> ${esc(s.birthDate)}</div>
      </div>`;
    }).join('');

    studentList.querySelectorAll('.picker-item').forEach(el => {
      el.onclick = () => {
        const name = el.dataset.name, group = el.dataset.group;
        const st = students.find(x => x.name === name && x.group === group);
        if (!st) return;
        if (isStudentSelected(st)) {
          selectedStudents = selectedStudents.filter(x => !(x.name === name && x.group === group));
        } else {
          selectedStudents.push(st);
        }
        renderStudentsList();
        renderSelectedChips();
        renderPlacesList();
        updateSelectedInfo();
      };
    });
    renderSelectedChips();
  }

  function countPlaceLoad(place) {
    return assignments.filter(a => a.period === currentPeriod && a.practiceName === place.name && a.contractNo === place.contractNo).length;
  }

  function renderPlacesList() {
    const q = placeSearch.value.trim().toLowerCase();
    const onlyGroup = placeMatchGroup.checked && selectedStudents.length > 0;
    const selectedGroups = new Set(selectedStudents.map(s => s.group));

    const list = practices.filter(p => {
      if (onlyGroup) {
        if (p.groups.length > 0 && !p.groups.some(g => selectedGroups.has(g))) return false;
      }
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
      return `<div class="picker-item place-item${isSel ? ' selected' : ''}" data-name="${esc(p.name)}" data-contract="${esc(p.contractNo)}">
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
      };
    });
  }

  function updateMobileDatesText() {
    if (selectedStudents.length > 1) {
      mobileDatesText.textContent = `по группам (${selectedStudents.length})`;
      multiDatesNote.classList.add('show');
      assignDateStart.disabled = true;
      assignDateEnd.disabled = true;
      return;
    }
    multiDatesNote.classList.remove('show');
    assignDateStart.disabled = false;
    assignDateEnd.disabled = false;

    const s = assignDateStart.value;
    const e = assignDateEnd.value;
    if (s && e) {
      mobileDatesText.textContent = `${formatDateDisplay(s)} — ${formatDateDisplay(e)}`;
    } else {
      mobileDatesText.textContent = 'не заданы';
    }
  }

  function syncDateInputsForSelection() {
    if (selectedStudents.length === 1) {
      const st = selectedStudents[0];
      dateGroupSelect.value = st.group;
      loadDatesIntoInputs();
      const d = ensureGroupDates(currentPeriod, st.group);
      assignDateStart.value = d.start || '';
      assignDateEnd.value = d.end || '';
    } else if (selectedStudents.length > 1) {
      assignDateStart.value = '';
      assignDateEnd.value = '';
    }
    updateMobileDatesText();
  }

  function updateSelectedInfo() {
    if (selectedStudents.length === 0) {
      selStudentText.textContent = 'не выбраны';
    } else if (selectedStudents.length === 1) {
      selStudentText.textContent = `${selectedStudents[0].name} (${selectedStudents[0].group})`;
    } else {
      const groups = [...new Set(selectedStudents.map(s => s.group))].join(', ');
      selStudentText.textContent = `выбрано: ${selectedStudents.length} (${groups})`;
    }

    selPlaceText.textContent = selectedPlace
      ? `${selectedPlace.name}${selectedPlace.contractNo ? ' (дог. ' + selectedPlace.contractNo + ')' : ''}`
      : 'не выбрано';

    assignBtn.disabled = !(selectedStudents.length && selectedPlace);
    assignBtn.textContent = selectedStudents.length > 1
      ? `Назначить (${selectedStudents.length} студ.)`
      : 'Назначить на практику';

    syncDateInputsForSelection();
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
      '<th>#</th><th>Период</th><th>Даты</th><th>Группа</th><th>ФИО</th><th>Место практики</th><th>Основание</th><th>№ договора</th><th>Руководитель</th><th>Телефон</th><th>Примечание</th><th></th>' +
      '</tr></thead><tbody>' +
      rows.map((a, i) => `<tr>
        <td class="num" data-label="№">${i + 1}</td>
        <td data-label="Период">${esc(a.period)}</td>
        <td data-label="Даты">${esc(formatDateDisplay(a.dateStart))} — ${esc(formatDateDisplay(a.dateEnd))}</td>
        <td data-label="Группа"><span class="badge">${esc(a.group)}</span></td>
        <td data-label="Студент">${esc(a.studentName)}</td>
        <td data-label="Место">${esc(a.practiceName)}</td>
        <td data-label="Основание">${esc(getBasisForAssignment(a))}</td>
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
    const d = ensureGroupDates(currentPeriod, g);
    d.start = start;
    d.end = end;
    d.modules = metaModules.value.trim();
    d.specialty = metaSpecialty.value.trim();
    d.course = metaCourse.value.trim();
    d.schedule = metaSchedule.value.trim();
    d.supervisors = metaSupervisors.value.trim();
    saveLocalState();
    apiPost({
      action: 'saveDate',
      period: currentPeriod,
      group: g,
      start,
      end,
      modules: d.modules,
      specialty: d.specialty,
      course: d.course,
      schedule: d.schedule,
      supervisors: d.supervisors
    });
    updateGroupSummary();
    if (selectedStudents.length === 1 && selectedStudents[0].group === g) {
      assignDateStart.value = start;
      assignDateEnd.value = end;
    }
    renderSelectedChips();
    updateMobileDatesText();
    renderAssignments();
    showToast(`Настройки для ${g} (${currentPeriod}) сохранены`);
  }

  function assignStudents() {
    if (!selectedStudents.length || !selectedPlace) return;
    const period = currentPeriod;
    const single = selectedStudents.length === 1;

    const existing = assignments.filter(a => a.period === period && selectedStudents.some(s => s.name === a.studentName));
    if (existing.length) {
      const ok = confirm(`У ${existing.length} студент(ов) уже есть место на период «${period}». Заменить на «${selectedPlace.name}»?`);
      if (!ok) return;
      assignments = assignments.filter(a => !(a.period === period && selectedStudents.some(s => s.name === a.studentName)));
    }

    const created = [];
    let idx = 0;
    for (const st of selectedStudents) {
      idx++;
      let dateS, dateE;
      if (single) {
        const gd = ensureGroupDates(period, st.group);
        dateS = assignDateStart.value || gd.start;
        dateE = assignDateEnd.value || gd.end;
      } else {
        const gd = ensureGroupDates(period, st.group);
        dateS = gd.start;
        dateE = gd.end;
      }
      if (!dateS || !dateE) {
        showToast(`Не заданы даты для группы ${st.group} в периоде ${period}`);
        return;
      }
      const rec = {
        id: 'a' + Date.now() + '_' + idx + '_' + Math.random().toString(36).slice(2, 5),
        period,
        group: st.group,
        dateStart: dateS,
        dateEnd: dateE,
        studentName: st.name,
        studentBirth: st.birthDate,
        practiceName: selectedPlace.name,
        practiceAddress: (selectedPlace.address || '').replace(/\s+/g, ' ').trim(),
        contractNo: selectedPlace.contractNo,
        contractDate: selectedPlace.contractDate,
        basis: selectedPlace.basis || '',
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
      created.push(rec);
    }

    assignments.push(...created);
    saveLocalState();

    selectedPlace = null;
    selectedStudents = [];
    assignComment.value = '';
    placeMatchGroup.checked = false;
    renderStudentsList();
    renderPlacesList();
    updateSelectedInfo();
    renderAssignments();
    showToast(`Назначено: ${created.length} студ. → ${created[0].practiceName}`);

    apiPost({ action: 'saveAssignments', assignments: created }).then(res => {
      if (!res || !res.ok) {
        setSyncInfo('⚠️ Не удалось подтвердить сохранение в Google Таблицу (сохранено локально).', true);
      } else {
        setSyncInfo(`✅ В Google Таблицу отправлено строк: ${created.length}`, false);
      }
    });
  }

  async function deleteAssignment(id) {
    const idx = assignments.findIndex(a => a.id === id);
    if (idx < 0) return;
    if (!confirm('Удалить назначение?')) return;
    assignments.splice(idx, 1);
    saveLocalState();
    apiPost({ action: 'deleteAssignment', id });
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

  function cleanAddressForDoc(baseName, address) {
    const raw = String(address || '').replace(/\r/g, '').trim();
    if (!raw) return '';
    let lines = raw.split('\n').map(s => s.trim()).filter(Boolean);
    const norm = s => String(s || '').toLowerCase().replace(/[«»"]/g, '"').replace(/\s+/g, ' ').trim();
    const bn = norm(baseName);
    if (lines.length > 1) {
      const first = norm(lines[0]);
      if (first === bn || first.includes(bn) || (bn && bn.includes(first))) {
        lines.shift();
      }
    }
    let res = lines.join('\n').trim();
    const bnRaw = String(baseName || '').trim();
    if (res && bnRaw && res.toLowerCase().startsWith(bnRaw.toLowerCase())) {
      res = res.slice(bnRaw.length).replace(/^[\s,;:]+/, '').trim();
    }
    return res;
  }

  function getBasisForAssignment(a) {
    const b = normalizeText(a.basis);
    if (b && !/^Договор\s*№\s*от\s*г\.?$/i.test(b)) return b;
    const p = practices.find(x => x.name === a.practiceName && x.contractNo === a.contractNo)
           || practices.find(x => x.name === a.practiceName);
    if (p) {
      const pb = normalizeText(p.basis);
      if (pb && !/^Договор\s*№\s*от\s*г\.?$/i.test(pb)) return pb;
    }
    if (a.contractNo) {
      const d = a.contractDate ? ' от ' + normalizeText(a.contractDate) : '';
      return `Договор №${a.contractNo}${d}`;
    }
    return '';
  }

  function collectStudentsForGroup(period, group) {
    const map = new Map();
    students.filter(s => s.group === group).forEach(s => map.set(s.name, s));
    assignments.filter(a => a.period === period && a.group === group).forEach(a => {
      if (a.studentName && !map.has(a.studentName)) {
        map.set(a.studentName, { group, name: a.studentName, birthDate: a.studentBirth || '' });
      }
    });
    return [...map.values()].sort((a, b) => a.name.localeCompare(b.name, 'ru'));
  }

  function buildGroupDocHtml(period, group, isFirst) {
    const gd = ensureGroupDates(period, group);
    const defMeta = defaultMetaForGroup(group);
    const groupAssignments = assignments.filter(a => a.period === period && a.group === group);
    if (!groupAssignments.length) return '';

    const basesMap = new Map();
    groupAssignments.forEach(a => {
      const name = (a.practiceName || '').trim();
      const address = (a.practiceAddress || '').replace(/\s+/g, ' ').trim();
      const key = name + '||' + address;
      if (!basesMap.has(key)) {
        basesMap.set(key, { name, address, students: [] });
      }
      const entry = basesMap.get(key);
      if (a.studentName && !entry.students.includes(a.studentName)) {
        entry.students.push(a.studentName);
      }
    });
    const baseRows = [...basesMap.values()];
    if (!baseRows.length) return '';
    baseRows.forEach(b => b.students.sort((x, y) => x.localeCompare(y, 'ru')));

    const modules = (gd.modules || '').trim() || defMeta.modules || '';
    const specialty = (gd.specialty || '').trim() || defMeta.specialty || '';
    const course = (gd.course || '').trim() || defMeta.course || '';
    const schedule = (gd.schedule || '').trim() || defMeta.schedule || 'понедельник-пятница';

    const rowsHtml = baseRows.map((b, idx) => {
      const cleanAddr = cleanAddressForDoc(b.name, b.address);
      return `<tr style="page-break-inside:avoid;mso-row-break:avoid;">
        <td class="col-num" style="width:45pt;">${idx + 1}</td>
        <td class="col-fio" style="width:190pt;">${b.students.map(esc).join('<br>')}</td>
        <td class="col-base" style="width:275pt;">${esc(b.name)}${cleanAddr ? '<br>' + escMultiline(cleanAddr) : ''}</td>
      </tr>`;
    }).join('');

    return `<div class="${isFirst ? '' : 'page-break'}">
      <h1 class="doc-title">Закрепление за базами практической подготовки</h1>
      <p class="doc-line">Практическая подготовка по ${esc(modules)}</p>
      <p class="doc-line">Специальность: ${esc(specialty)}</p>
      <p class="doc-line">Курс ${esc(course)} группа ${esc(group)}</p>
      <p class="doc-line">Сроки и режим практики: с ${esc(formatDateLong(gd.start))} по ${esc(formatDateLong(gd.end))} – ${esc(schedule)}</p>
      <table class="doc-table" style="width:510pt;table-layout:fixed;border-collapse:collapse;mso-table-lspace:0pt;mso-table-rspace:0pt;" cellspacing="0" cellpadding="3" border="1">
        <thead>
          <tr style="page-break-inside:avoid;mso-row-break:avoid;">
            <th class="col-num" style="width:45pt;">№№<br>п/п</th>
            <th class="col-fio" style="width:190pt;">ФИО студента</th>
            <th class="col-base" style="width:275pt;">База практики</th>
          </tr>
        </thead>
        <tbody>${rowsHtml}</tbody>
      </table>
    </div>`;
  }

  function parseSupervisors(raw) {
    const s = String(raw || '').trim();
    if (!s) return ['Жирнова Ю.В.', 'Тарджиманян Л.Н.'];
    let parts;
    if (/[\n;]+/.test(s)) {
      parts = s.split(/[\n;]+/);
    } else {
      parts = s.split(/,\s*/);
    }
    parts = parts.map(x => x.trim()).filter(Boolean);
    return parts.length ? parts : ['Жирнова Ю.В.', 'Тарджиманян Л.Н.'];
  }

  function buildGroupReportHtml(period, group, isFirst, markExpelled) {
    const gd = ensureGroupDates(period, group);
    const defMeta = defaultMetaForGroup(group);
    const groupStudents = collectStudentsForGroup(period, group);
    if (!groupStudents.length) return '';

    const specialty = (gd.specialty || '').trim() || defMeta.specialty || '';
    const groupAssignments = assignments.filter(a => a.period === period && a.group === group);

    const rowsHtml = groupStudents.map((st, idx) => {
      const a = groupAssignments.find(x => x.studentName === st.name);
      let place = '';
      let basis = '';
      if (a) {
        place = a.practiceName || '';
        basis = getBasisForAssignment(a);
      } else if (markExpelled) {
        place = 'на отчисление';
      }
      return `<tr style="page-break-inside:avoid;mso-row-break:avoid;">
        <td class="col-num" style="width:30pt;">${idx + 1}</td>
        <td class="col-fio" style="width:140pt;">${esc(st.name)}</td>
        <td class="col-place" style="width:135pt;">${escMultiline(place)}</td>
        <td class="col-basis" style="width:155pt;">${escMultiline(basis)}</td>
        <td class="col-sign" style="width:50pt;">&nbsp;</td>
      </tr>`;
    }).join('');

    const sups = parseSupervisors(gd.supervisors);
    const firstSup = sups[0] || '';
    const restSup = sups.slice(1);

    const footerLines = [
      `Руководители практической подготовки __________________ ${esc(firstSup)}`,
      ...restSup.map(s => `<span class="report-footer-indent">__________________ ${esc(s)}</span>`)
    ].join('<br>');

    return `<div class="${isFirst ? '' : 'page-break'}">
      <div class="report-title">ОТЧЕТ<br>ПО ПРАКТИЧЕСКОЙ ПОДГОТОВКЕ</div>
      <p class="report-group">ГРУППА ${esc(group)}</p>
      <p class="doc-line">Специальность: ${esc(specialty)}</p>
      <p class="doc-line">с ${esc(formatDateLong(gd.start))} по ${esc(formatDateLong(gd.end))} – производственная практическая подготовка</p>
      <table class="report-table" style="width:510pt;table-layout:fixed;border-collapse:collapse;mso-table-lspace:0pt;mso-table-rspace:0pt;" cellspacing="0" cellpadding="3" border="1">
        <thead>
          <tr style="page-break-inside:avoid;mso-row-break:avoid;">
            <th class="col-num" style="width:30pt;">№<br>п/п</th>
            <th class="col-fio" style="width:140pt;">ФИО</th>
            <th class="col-place" style="width:135pt;">Место практической<br>подготовки</th>
            <th class="col-basis" style="width:155pt;">Основание (реквизиты Договора, приложения к Договору)</th>
            <th class="col-sign" style="width:50pt;">Подпись<br>студента</th>
          </tr>
        </thead>
        <tbody>${rowsHtml}</tbody>
      </table>
      <div class="report-footer">
        ${footerLines}
      </div>
    </div>`;
  }

  const TS_WIDTHS = [26, 44, 100, 80, 48, 190, 46, 64, 50, 50, 82];

  function buildTeacherSummaryHtml(period, groups, markExpelled) {
    const activeGroups = groups.filter(g => {
      const sts = collectStudentsForGroup(period, g);
      const asgs = assignments.filter(a => a.period === period && a.group === g);
      return sts.length > 0 || asgs.length > 0;
    });
    if (!activeGroups.length) return '';

    const rowsHtml = activeGroups.map((g, i) => {
      const gd = ensureGroupDates(period, g);
      const defMeta = defaultMetaForGroup(g);
      const sts = collectStudentsForGroup(period, g);
      const asgs = assignments.filter(a => a.period === period && a.group === g);
      const total = sts.length;
      const passedSet = new Set(asgs.map(a => a.studentName).filter(Boolean));
      const passed = passedSet.size;
      const unassigned = sts.filter(st => !passedSet.has(st.name));
      const failed = Math.max(0, total - passed);

      const orgs = [];
      const orgSeen = new Set();
      asgs.forEach(a => {
        const name = (a.practiceName || '').trim();
        if (name && !orgSeen.has(name)) {
          orgSeen.add(name);
          orgs.push(name);
        }
      });

      const sups = [];
      const supSeen = new Set();
      asgs.forEach(a => {
        const s = normalizeText(a.supervisor);
        if (s && !supSeen.has(s)) {
          supSeen.add(s);
          sups.push(s);
        }
      });

      const specialty = (gd.specialty || '').trim() || defMeta.specialty || '';
      const datesLine = `с ${formatDateLong(gd.start)} по ${formatDateLong(gd.end)}`;
      const orgsHtml = orgs.length ? orgs.map(esc).join('<br>') : '—';
      const supsCount = sups.length ? String(sups.length) : '-';
      const masterClasses = '-';
      const passedStr = passed ? String(passed) : '-';
      const failedStr = failed ? String(failed) : '-';
      let reasonsHtml = '-';
      if (unassigned.length) {
        const lines = unassigned.map(s => {
          const nm = esc(s.name);
          return markExpelled ? `${nm} — на отчисление` : nm;
        });
        reasonsHtml = lines.join('<br>');
      }

      return `<tr style="page-break-inside:avoid;mso-row-break:avoid;">
        <td class="ts-num" style="width:${TS_WIDTHS[0]}pt;">${i + 1}</td>
        <td class="ts-group" style="width:${TS_WIDTHS[1]}pt;">${esc(g)}</td>
        <td class="ts-specialty" style="width:${TS_WIDTHS[2]}pt;">${esc(specialty)}</td>
        <td class="ts-dates" style="width:${TS_WIDTHS[3]}pt;">${esc(datesLine)}</td>
        <td class="ts-total" style="width:${TS_WIDTHS[4]}pt;">${total}</td>
        <td class="ts-orgs" style="width:${TS_WIDTHS[5]}pt;">${orgsHtml}</td>
        <td class="ts-sups" style="width:${TS_WIDTHS[6]}pt;">${supsCount}</td>
        <td class="ts-mc" style="width:${TS_WIDTHS[7]}pt;">${masterClasses}</td>
        <td class="ts-passed" style="width:${TS_WIDTHS[8]}pt;">${passedStr}</td>
        <td class="ts-failed" style="width:${TS_WIDTHS[9]}pt;">${failedStr}</td>
        <td class="ts-reasons" style="width:${TS_WIDTHS[10]}pt;">${reasonsHtml}</td>
      </tr>`;
    }).join('');

    const numbering = [1,2,3,4,5,6,7,8,9,10,11].map((n, idx) => `<td class="ts-num-num" style="width:${TS_WIDTHS[idx]}pt;">${n}</td>`).join('');

    return `<div>
      <p class="ts-append">Приложение 1<br>к приказу № ____ от «__»_______2026</p>
      <div class="report-title">Отчет<br>по практической подготовке</div>
      <table class="teacher-summary-table" style="width:780pt;table-layout:fixed;border-collapse:collapse;mso-table-lspace:0pt;mso-table-rspace:0pt;" cellspacing="0" cellpadding="2" border="1">
        <thead>
          <tr style="page-break-inside:avoid;mso-row-break:avoid;">
            <th class="ts-num" style="width:${TS_WIDTHS[0]}pt;">№<br>п/п</th>
            <th class="ts-group" style="width:${TS_WIDTHS[1]}pt;">Группа</th>
            <th class="ts-specialty" style="width:${TS_WIDTHS[2]}pt;">Код и<br>наименование<br>профессии/<br>специальности СПО</th>
            <th class="ts-dates" style="width:${TS_WIDTHS[3]}pt;">Срок<br>прохождения<br>практики</th>
            <th class="ts-total" style="width:${TS_WIDTHS[4]}pt;">Общее<br>количество<br>обучающихся</th>
            <th class="ts-orgs" style="width:${TS_WIDTHS[5]}pt;">Предприятия/Организации<br>(где проходит практика)</th>
            <th class="ts-sups" style="width:${TS_WIDTHS[6]}pt;">Количество<br>наставников<br>от предприятия</th>
            <th class="ts-mc" style="width:${TS_WIDTHS[7]}pt;">Количество<br>проведенных<br>мастер-классов с<br>использованием<br>материальной<br>базы работодателя</th>
            <th class="ts-passed" style="width:${TS_WIDTHS[8]}pt;">Количество<br>обучающихся<br>прошедших<br>практику</th>
            <th class="ts-failed" style="width:${TS_WIDTHS[9]}pt;">Количество<br>обучающихся<br>не прошедших<br>практику</th>
            <th class="ts-reasons" style="width:${TS_WIDTHS[10]}pt;">Причины</th>
          </tr>
          <tr class="ts-numbering-row" style="page-break-inside:avoid;mso-row-break:avoid;">${numbering}</tr>
        </thead>
        <tbody>${rowsHtml}</tbody>
      </table>
    </div>`;
  }

  function downloadWordDoc(filename, bodyHtml, orientation) {
    const isLandscape = orientation === 'landscape';
    const pageCss = isLandscape
      ? '@page WordSection1 { size: 841.9pt 595.3pt; mso-page-orientation: landscape; margin: 28.35pt 28.35pt 28.35pt 28.35pt; } div.WordSection1 { page: WordSection1; }'
      : '@page WordSection1 { size: 595.3pt 841.9pt; mso-page-orientation: portrait; margin: 51.02pt 42.52pt 51.02pt 42.52pt; } div.WordSection1 { page: WordSection1; }';

    const styles = isLandscape
      ? `
        body { font-family: "Times New Roman", Times, serif; font-size: 9pt; line-height: 1.15; color: #000; }
        .ts-append { text-align: right; font-size: 9pt; margin: 0 0 6pt; line-height: 1.25; }
        .report-title { text-align: center; font-size: 12pt; font-weight: bold; margin: 0 0 8pt; }
        .teacher-summary-table { border-collapse: collapse; width: 780pt; table-layout: fixed; mso-table-lspace: 0pt; mso-table-rspace: 0pt; }
        .teacher-summary-table th, .teacher-summary-table td { border: 1pt solid #000; padding: 2pt 3pt; vertical-align: top; font-size: 8pt; line-height: 1.1; word-wrap: break-word; }
        .teacher-summary-table th { text-align: center; font-weight: bold; vertical-align: middle; }
        .ts-numbering-row td { text-align: center; vertical-align: middle; font-size: 8pt; padding: 1pt 2pt; }
        .ts-num, .ts-total, .ts-sups, .ts-mc, .ts-passed, .ts-failed, .ts-num-num { text-align: center; vertical-align: middle; }
        .ts-group { text-align: center; vertical-align: middle; font-weight: bold; }
        .ts-specialty, .ts-dates, .ts-orgs, .ts-reasons { text-align: left; vertical-align: top; }
      `
      : `
        body { font-family: "Times New Roman", Times, serif; font-size: 12pt; line-height: 1.25; color: #000; }
        .doc-title { text-align: center; font-size: 13pt; font-weight: bold; margin: 0 0 10pt; }
        .report-title { text-align: center; font-size: 14pt; font-weight: bold; margin: 0 0 8pt; }
        .report-group { text-align: center; font-size: 13pt; font-weight: bold; margin: 0 0 6pt; }
        .doc-line { margin: 0 0 4pt; }
        .doc-table { border-collapse: collapse; width: 510pt; table-layout: fixed; margin-top: 12pt; mso-table-lspace: 0pt; mso-table-rspace: 0pt; }
        .doc-table th, .doc-table td { border: 1pt solid #000; padding: 4pt 6pt; vertical-align: top; font-size: 11pt; word-wrap: break-word; }
        .doc-table th { text-align: center; font-weight: bold; vertical-align: middle; }
        .report-table { border-collapse: collapse; width: 510pt; table-layout: fixed; margin-top: 10pt; mso-table-lspace: 0pt; mso-table-rspace: 0pt; }
        .report-table th, .report-table td { border: 1pt solid #000; padding: 4pt 6pt; vertical-align: top; font-size: 11pt; word-wrap: break-word; }
        .report-table th { text-align: center; font-weight: bold; vertical-align: middle; }
        .col-num { text-align: center; }
        .col-sign { text-align: center; min-height: 36pt; }
        .report-footer { margin-top: 14pt; font-size: 11pt; line-height: 1.6; }
        .report-footer-indent { padding-left: 218pt; }
        .page-break { page-break-before: always; }
      `;

    const docHtml = '<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" xmlns="http://www.w3.org/TR/REC-html40"><head><meta charset="utf-8"><title>Документ практики</title><style>' +
      pageCss +
      styles +
      '</style></head><body><div class="WordSection1">' + bodyHtml + '</div></body></html>';

    const blob = new Blob(['\ufeff', docHtml], { type: 'application/msword;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
  }

  function generateDocForGroups(groups, period) {
    const sortedGroups = [...groups].sort(groupSort);
    const parts = [];
    let first = true;
    sortedGroups.forEach(g => {
      const html = buildGroupDocHtml(period, g, first);
      if (html) {
        parts.push(html);
        first = false;
      }
    });
    if (!parts.length) {
      showToast('Нет назначений для формирования документа');
      return;
    }
    const safePeriod = String(period).replace(/[^\wа-яА-ЯёЁ-]+/g, '_');
    const suffix = sortedGroups.length === 1 ? sortedGroups[0] : 'все_группы';
    downloadWordDoc(`Закрепление_практики_${safePeriod}_${suffix}.doc`, parts.join('\n'), 'portrait');
    showToast('Документ «Закрепление» сформирован');
  }

  function generateReportForGroups(groups, period, markExpelled) {
    const sortedGroups = [...groups].sort(groupSort);
    const parts = [];
    let first = true;
    sortedGroups.forEach(g => {
      const html = buildGroupReportHtml(period, g, first, markExpelled);
      if (html) {
        parts.push(html);
        first = false;
      }
    });
    if (!parts.length) {
      showToast('Нет данных для формирования отчёта');
      return;
    }
    const safePeriod = String(period).replace(/[^\wа-яА-ЯёЁ-]+/g, '_');
    const suffix = sortedGroups.length === 1 ? sortedGroups[0] : 'все_группы';
    downloadWordDoc(`Отчет_практическая_подготовка_${safePeriod}_${suffix}.doc`, parts.join('\n'), 'portrait');
    showToast('Документ «Отчёт» сформирован');
  }

  function generateTeacherSummary(groups, period, markExpelled) {
    const sortedGroups = [...groups].sort(groupSort);
    const html = buildTeacherSummaryHtml(period, sortedGroups, markExpelled);
    if (!html) {
      showToast('Нет данных для сводного отчёта преподавателя');
      return;
    }
    const safePeriod = String(period).replace(/[^\wа-яА-ЯёЁ-]+/g, '_');
    downloadWordDoc(`Отчет_преподавателя_свод_${safePeriod}.doc`, html, 'landscape');
    showToast('Документ «Свод преподавателя» сформирован');
  }

  function exportAssignments() {
    const rows = [[
      'ID','Период','Группа','Дата начала','Дата окончания','ФИО','Место практики',
      'Адрес','Основание','№ договора','Руководитель','Телефон','Должность руководителя',
      'Директор','Должность директора','ИНН','Rusprofile','Примечание','Создано'
    ]];
    assignments.forEach(a => rows.push([
      a.id, a.period, a.group, formatDateDisplay(a.dateStart), formatDateDisplay(a.dateEnd),
      a.studentName, a.practiceName, a.practiceAddress, getBasisForAssignment(a), a.contractNo,
      a.supervisor, a.supervisorPhone, a.supervisorRole, a.director, a.directorRole,
      a.inn, a.rusprofile, a.comment, a.createdAt
    ]));
    downloadCsv('assignments.csv', rows);
    showToast('Экспорт назначений: assignments.csv');
  }

  function exportDates() {
    const rows = [['Период','Группа','Дата начала','Дата окончания','Модули','Специальность','Курс','Режим','Руководители']];
    periods.forEach(p => {
      const map = groupDates[p] || {};
      Object.keys(map).forEach(g => {
        const d = ensureGroupDates(p, g);
        rows.push([
          p, g, formatDateDisplay(d.start), formatDateDisplay(d.end),
          d.modules || '', d.specialty || '', d.course || '', d.schedule || '', d.supervisors || ''
        ]);
      });
    });
    downloadCsv('group_dates.csv', rows);
    showToast('Экспорт дат и модулей: group_dates.csv');
  }

  async function syncFromSheet(showResult) {
    const syncData = await apiGetSync();
    if (!syncData) {
      const err = apiGetSync.lastError ? ' (' + apiGetSync.lastError + ')' : '';
      setSyncInfo('⚠️ Не удалось получить данные из Google Таблицы' + err + '.', true);
      if (showResult) showToast('Нет связи с Google Таблицей');
      return false;
    }
    if (Array.isArray(syncData.dates) && syncData.dates.length) {
      syncData.dates.forEach(d => {
        if (!groupDates[d.period]) groupDates[d.period] = {};
        const cur = groupDates[d.period][d.group] || {};
        groupDates[d.period][d.group] = {
          start: toIsoDate(d.start) || cur.start || '',
          end: toIsoDate(d.end) || cur.end || '',
          modules: d.modules !== undefined && d.modules !== '' ? d.modules : (cur.modules || ''),
          specialty: d.specialty !== undefined && d.specialty !== '' ? d.specialty : (cur.specialty || ''),
          course: d.course !== undefined && d.course !== '' ? d.course : (cur.course || ''),
          schedule: d.schedule !== undefined && d.schedule !== '' ? d.schedule : (cur.schedule || ''),
          supervisors: d.supervisors !== undefined && d.supervisors !== '' ? d.supervisors : (cur.supervisors || '')
        };
      });
    }
    if (Array.isArray(syncData.assignments)) {
      const serverList = syncData.assignments.map(a => ({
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
        basis: a.basis || '',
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
      if (serverList.length > 0 || assignments.length === 0) {
        assignments = serverList;
      }
      setSyncInfo(`✅ Загружено из Google Таблицы: назначений — <b>${serverList.length}</b>, дат — <b>${(syncData.dates || []).length}</b>`, false);
    }
    repairAllGroupDates();
    saveLocalState();
    populateSelectors();
    loadDatesIntoInputs();
    renderSelectedChips();
    renderPlacesList();
    renderAssignments();
    if (showResult) showToast('Данные обновлены из Google Таблицы');
    return true;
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
          const ga = GROUPS_ORDER.indexOf(a.group), gb = GROUPS_ORDER.indexOf(b.group);
          return ((ga < 0 ? 99 : ga) - (gb < 0 ? 99 : gb)) || a.name.localeCompare(b.name, 'ru');
        });

      practices = prRows
        .filter(r => (r['Юридическое название'] || '').trim() && r['Юридическое название'].trim() !== 'Юридическое название')
        .map(r => ({
          name: (r['Юридическое название'] || '').trim(),
          address: (r['База практики'] || '').trim(),
          basis: normalizeText(r['Основание']),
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

      repairAllGroupDates();
      populateSelectors();
      loadDatesIntoInputs();
      renderStudentsList();
      renderPlacesList();
      updateSelectedInfo();
      renderAssignments();
      updateSyncStatus();
      hideStatus();

      if (getScriptUrl()) {
        await syncFromSheet(false);
      } else {
        setSyncInfo('Google Таблица не подключена — показаны локальные данные.', false);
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
    if (selectedStudents.length === 1) {
      const d = ensureGroupDates(currentPeriod, selectedStudents[0].group);
      assignDateStart.value = d.start || '';
      assignDateEnd.value = d.end || '';
    }
    renderSelectedChips();
    updateMobileDatesText();
    renderPlacesList();
    renderAssignments();
    assignPeriodFilter.value = currentPeriod;
  };
  dateGroupSelect.onchange = loadDatesIntoInputs;
  saveDatesBtn.onclick = saveGroupDates;

  if (exportGroupDocBtn) {
    exportGroupDocBtn.onclick = () => {
      const g = dateGroupSelect.value;
      if (!g) return;
      generateDocForGroups([g], currentPeriod);
    };
  }

  if (exportGroupReportBtn) {
    exportGroupReportBtn.onclick = () => {
      const g = dateGroupSelect.value;
      if (!g) return;
      const markExpelled = !!(reportExpelledCheck && reportExpelledCheck.checked);
      generateReportForGroups([g], currentPeriod, markExpelled);
    };
  }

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
  selectAllVisibleBtn.onclick = () => {
    const visible = getVisibleStudents();
    visible.forEach(st => {
      if (!isStudentSelected(st)) selectedStudents.push(st);
    });
    renderStudentsList();
    renderSelectedChips();
    renderPlacesList();
    updateSelectedInfo();
    showToast(`Выбрано студентов: ${selectedStudents.length}`);
  };
  clearStudentsBtn.onclick = () => {
    selectedStudents = [];
    renderStudentsList();
    renderSelectedChips();
    renderPlacesList();
    updateSelectedInfo();
  };

  placeSearch.oninput = renderPlacesList;
  placeMatchGroup.onchange = renderPlacesList;
  assignBtn.onclick = assignStudents;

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

  if (refreshSyncBtn) {
    refreshSyncBtn.onclick = async () => {
      refreshSyncBtn.disabled = true;
      refreshSyncBtn.textContent = '⏳ Обновление...';
      await syncFromSheet(true);
      refreshSyncBtn.disabled = false;
      refreshSyncBtn.textContent = '🔄 Обновить из таблицы';
    };
  }

  if (exportDocBtn) {
    exportDocBtn.onclick = () => {
      const period = assignPeriodFilter.value || currentPeriod;
      const gf = assignGroupFilter.value;
      let groups;
      if (gf) {
        groups = [gf];
      } else {
        const set = new Set(assignments.filter(a => a.period === period).map(a => a.group).filter(Boolean));
        groups = [...set].sort(groupSort);
      }
      if (!groups.length) {
        showToast('Нет назначений для экспорта');
        return;
      }
      generateDocForGroups(groups, period);
    };
  }

  if (exportReportBtn) {
    exportReportBtn.onclick = () => {
      const period = assignPeriodFilter.value || currentPeriod;
      const gf = assignGroupFilter.value;
      let groups;
      if (gf) {
        groups = [gf];
      } else {
        const set = new Set();
        students.forEach(s => s.group && set.add(s.group));
        assignments.filter(a => a.period === period).forEach(a => a.group && set.add(a.group));
        groups = [...set].sort(groupSort);
      }
      if (!groups.length) {
        showToast('Нет групп для отчёта');
        return;
      }
      const markExpelled = !!(reportExpelledCheck && reportExpelledCheck.checked);
      generateReportForGroups(groups, period, markExpelled);
    };
  }

  if (exportTeacherReportBtn) {
    exportTeacherReportBtn.onclick = () => {
      const period = assignPeriodFilter.value || currentPeriod;
      const gf = assignGroupFilter.value;
      let groups;
      if (gf) {
        groups = [gf];
      } else {
        const set = new Set();
        students.forEach(s => s.group && set.add(s.group));
        assignments.filter(a => a.period === period).forEach(a => a.group && set.add(a.group));
        groups = [...set].sort(groupSort);
      }
      if (!groups.length) {
        showToast('Нет групп для сводного отчёта');
        return;
      }
      const markExpelled = !!(reportExpelledCheck && reportExpelledCheck.checked);
      generateTeacherSummary(groups, period, markExpelled);
    };
  }

  exportAssignBtn.onclick = exportAssignments;
  exportDatesBtn.onclick = exportDates;

  saveScriptUrlBtn.onclick = async () => {
    let u = scriptUrlInput.value.trim();
    if (u && u.includes('googleusercontent.com')) {
      showStatus('Это ссылка редиректа googleusercontent.com. Нужна ссылка вида https://script.google.com/macros/s/.../exec.', true);
      return;
    }
    if (u && !u.endsWith('/exec') && !u.endsWith('/dev')) {
      showStatus('URL должен заканчиваться на /exec.', true);
      return;
    }
    localStorage.setItem(LS_SCRIPT_URL, u);
    updateSyncStatus();
    if (u) {
      showStatus('Проверка связи с Google Таблицей...', false);
      const ok = await syncFromSheet(true);
      if (ok) {
        hideStatus();
        showToast('Связь с Google Таблицей установлена!');
      } else {
        showStatus('Не удалось подключиться к Apps Script. Запустите testSync и создайте Новую версию развёртывания.', true);
      }
    } else {
      showToast('URL очищен, сохранение локальное');
    }
  };

  init();
})();