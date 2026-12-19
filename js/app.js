(function () {
  const page = document.body.dataset.page;
  const statusEl = document.getElementById('status');
  const container = document.getElementById('table-container');
  const searchEl = document.getElementById('search');
  const groupFilter = document.getElementById('groupFilter');

  const GROUPS_ORDER = ['ИС1-25', 'ИС2-25', 'ИС-24', 'ИСП-23', 'ОИБ-24'];
  const NUM = '\u2116';
  const NUM_DOG = '\u2116 договора';

  function esc(s) {
    return String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  }

  function fmtDate(val) {
    if (!val) return '';
    const s = String(val).trim();
    const m = s.match(/^(\d{1,2})\.(\d{1,2})\.(\d{4})$/);
    if (m) return m[1].padStart(2,'0') + '.' + m[2].padStart(2,'0') + '.' + m[3];
    if (/^\d+(\.\d+)?$/.test(s)) {
      const n = parseFloat(s);
      if (n > 1 && n < 100000) {
        const d = new Date(Date.UTC(1899, 11, 30) + n * 86400000);
        return String(d.getUTCDate()).padStart(2,'0') + '.' + String(d.getUTCMonth()+1).padStart(2,'0') + '.' + d.getUTCFullYear();
      }
    }
    return s;
  }

  function normGroup(g) {
    return String(g || '').replace(/[()]/g, '').trim();
  }

  function showStatus(t, err) {
    statusEl.textContent = t;
    statusEl.className = 'status' + (err ? ' error' : '');
  }

  async function fetchCsv(url) {
    const r = await fetch(url, { cache: 'no-store' });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    const text = await r.text();
    const parsed = Papa.parse(text, { header: true, skipEmptyLines: true });
    return parsed.data.filter(row => Object.values(row).some(v => String(v || '').trim() !== ''));
  }

  async function loadWithFallback(primaryUrl, fallbackUrl) {
    let rows = [], source = 'google';
    try {
      rows = await fetchCsv(primaryUrl);
    } catch (e) {
      rows = [];
    }
    if (!rows.length && fallbackUrl) {
      try {
        rows = await fetchCsv(fallbackUrl);
        if (rows.length) source = 'local';
      } catch (_) {}
    }
    return { rows, source };
  }

  let data = [];

  if (page === 'students') {
    loadWithFallback(CONFIG.studentsCsvUrl, 'data/students.csv').then(({ rows, source }) => {
      data = rows
        .filter(r => (r['ФИО'] || '').trim() && r['ФИО'].trim() !== 'ФИО')
        .map(r => ({
          group: (r['Группа'] || '').trim(),
          name: (r['ФИО'] || '').trim(),
          date: fmtDate(r['Дата рождения'])
        }));

      if (!data.length) {
        showStatus('Данные пусты. Импортируйте data/students.csv в лист «Студенты» Google Таблицы.', true);
        return;
      }

      data.sort((a, b) => {
        const ga = GROUPS_ORDER.indexOf(a.group), gb = GROUPS_ORDER.indexOf(b.group);
        return ((ga < 0 ? 99 : ga) - (gb < 0 ? 99 : gb)) || a.name.localeCompare(b.name, 'ru');
      });

      const groups = [...new Set(data.map(x => x.group).filter(Boolean))]
        .sort((a, b) => {
          const ia = GROUPS_ORDER.indexOf(a), ib = GROUPS_ORDER.indexOf(b);
          return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib);
        });

      groups.forEach(g => {
        const o = document.createElement('option');
        o.value = o.textContent = g;
        groupFilter.add(o);
      });

      if (source === 'local') {
        showStatus('Показаны локальные данные (data/students.csv). Импортируйте файл в Google Таблицу — сайт начнёт брать данные оттуда.', false);
      } else {
        statusEl.className = 'status hidden';
      }

      renderStudents();
    });

    function renderStudents() {
      const q = searchEl.value.toLowerCase().trim();
      const g = groupFilter.value;
      const rows = data.filter(x => (!g || x.group === g) && (!q || x.name.toLowerCase().includes(q)));
      if (!rows.length) {
        container.innerHTML = '<div class="empty">Ничего не найдено</div>';
        return;
      }
      container.innerHTML =
        '<div class="table-wrapper"><table><thead><tr>' +
        '<th>#</th><th>ФИО</th><th>Группа</th><th>Дата рождения</th>' +
        '</tr></thead><tbody>' +
        rows.map((x, i) =>
          `<tr><td class="num">${i + 1}</td><td>${esc(x.name)}</td><td><span class="badge">${esc(x.group)}</span></td><td>${esc(x.date)}</td></tr>`
        ).join('') +
        '</tbody></table></div>';
    }
    searchEl.oninput = groupFilter.onchange = renderStudents;
  }

  if (page === 'practice') {
    const COLS = [
      [NUM, '#'],
      ['Юридическое название', 'Юр. название'],
      ['База практики', 'База практики'],
      [NUM_DOG, NUM_DOG],
      ['Дата договора', 'Дата договора'],
      ['Группа', 'Группа', v => v ? `<span class="badge">${esc(v)}</span>` : ''],
      ['Руководитель практики', 'Руководитель'],
      ['Телефон руководителя', 'Телефон'],
      ['Должность руководителя', 'Должность рук.'],
      ['Директор', 'Директор'],
      ['Должность директора', 'Должность дир.'],
      ['Ссылка Rusprofile', 'Rusprofile', v => v ? `<a href="${esc(String(v).trim())}" target="_blank" rel="noopener">Открыть</a>` : ''],
      ['ИНН', 'ИНН'],
      ['Субъект РФ', 'Субъект РФ'],
      ['Населённый пункт', 'Нас. пункт']
    ];

    loadWithFallback(CONFIG.practiceCsvUrl, 'data/practice.csv').then(({ rows, source }) => {
      data = rows
        .filter(r => (r['Юридическое название'] || '').trim() && r['Юридическое название'].trim() !== 'Юридическое название')
        .map(r => ({
          raw: r,
          groups: normGroup(r['Группа']).split(',').map(s => s.trim()).filter(Boolean),
          blob: Object.values(r).join(' ').toLowerCase()
        }));

      if (!data.length) {
        showStatus('Данные пусты. Импортируйте data/practice.csv в лист «Практики» Google Таблицы.', true);
        return;
      }

      const groups = [...new Set(data.flatMap(x => x.groups))].sort();
      groups.forEach(g => {
        const o = document.createElement('option');
        o.value = o.textContent = g;
        groupFilter.add(o);
      });

      if (source === 'local') {
        showStatus('Показаны локальные данные (data/practice.csv). Импортируйте файл в Google Таблицу — сайт начнёт брать данные оттуда.', false);
      } else {
        statusEl.className = 'status hidden';
      }

      renderPractice();
    });

    function renderPractice() {
      const q = searchEl.value.toLowerCase().trim();
      const g = groupFilter.value;
      const rows = data.filter(x => (!g || x.groups.includes(g)) && (!q || x.blob.includes(q)));
      if (!rows.length) {
        container.innerHTML = '<div class="empty">Ничего не найдено</div>';
        return;
      }
      container.innerHTML =
        '<div class="table-wrapper"><table><thead><tr>' +
        COLS.map(c => `<th>${c[1]}</th>`).join('') +
        '</tr></thead><tbody>' +
        rows.map(x =>
          '<tr>' + COLS.map(c => {
            const val = x.raw[c[0]];
            const cls = c[0] === NUM ? ' class="num"' : '';
            return `<td${cls}>${c[2] ? c[2](val) : esc(val)}</td>`;
          }).join('') + '</tr>'
        ).join('') +
        '</tbody></table></div>';
    }
    searchEl.oninput = groupFilter.onchange = renderPractice;
  }
})();