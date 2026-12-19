var SPREADSHEET_ID = '';

function getSS_() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  if (ss) return ss;
  if (SPREADSHEET_ID) return SpreadsheetApp.openById(SPREADSHEET_ID);
  throw new Error('Скрипт не привязан к таблице. Откройте Google Таблицу → Расширения → Apps Script, либо укажите SPREADSHEET_ID.');
}

function getSheet_(name, headers) {
  var ss = getSS_();
  var sh = ss.getSheetByName(name);
  if (!sh) sh = ss.insertSheet(name);
  if (sh.getLastRow() === 0) sh.appendRow(headers);
  return sh;
}

function datesSheet_() {
  return getSheet_('Даты', ['Период', 'Группа', 'Дата начала', 'Дата окончания']);
}

function assignSheet_() {
  return getSheet_('Назначения', [
    'ID', 'Период', 'Группа', 'Дата начала', 'Дата окончания', 'ФИО',
    'Место практики', 'Адрес', '№ договора', 'Руководитель', 'Телефон',
    'Должность руководителя', 'Директор', 'Должность директора', 'ИНН',
    'Rusprofile', 'Примечание', 'Создано'
  ]);
}

function syncAll_() {
  var dVals = datesSheet_().getDataRange().getDisplayValues();
  var aVals = assignSheet_().getDataRange().getDisplayValues();
  var dates = [];
  for (var i = 1; i < dVals.length; i++) {
    if (!dVals[i][0]) continue;
    dates.push({ period: dVals[i][0], group: dVals[i][1], start: dVals[i][2], end: dVals[i][3] });
  }
  var assignments = [];
  for (var j = 1; j < aVals.length; j++) {
    if (!aVals[j][0]) continue;
    assignments.push({
      id: aVals[j][0], period: aVals[j][1], group: aVals[j][2],
      dateStart: aVals[j][3], dateEnd: aVals[j][4], studentName: aVals[j][5],
      practiceName: aVals[j][6], practiceAddress: aVals[j][7], contractNo: aVals[j][8],
      supervisor: aVals[j][9], supervisorPhone: aVals[j][10], supervisorRole: aVals[j][11],
      director: aVals[j][12], directorRole: aVals[j][13], inn: aVals[j][14],
      rusprofile: aVals[j][15], comment: aVals[j][16], createdAt: aVals[j][17]
    });
  }
  return { ok: true, dates: dates, assignments: assignments };
}

function testSync() {
  var res = syncAll_();
  Logger.log(JSON.stringify(res));
  return res;
}

function saveDate_(p) {
  var sh = datesSheet_();
  var vals = sh.getDataRange().getValues();
  for (var i = 1; i < vals.length; i++) {
    if (String(vals[i][0]) === String(p.period) && String(vals[i][1]) === String(p.group)) {
      sh.getRange(i + 1, 3, 1, 2).setNumberFormat('@').setValues([[p.start, p.end]]);
      return { ok: true };
    }
  }
  sh.appendRow([p.period, p.group, p.start, p.end]);
  sh.getRange(sh.getLastRow(), 3, 1, 2).setNumberFormat('@');
  return { ok: true };
}

function saveAssignment_(p) {
  var a = p.assignment;
  var sh = assignSheet_();
  var vals = sh.getDataRange().getValues();
  var row = [
    a.id, a.period, a.group, a.dateStart, a.dateEnd, a.studentName,
    a.practiceName, a.practiceAddress, a.contractNo, a.supervisor,
    a.supervisorPhone, a.supervisorRole, a.director, a.directorRole,
    a.inn, a.rusprofile, a.comment, a.createdAt
  ];
  var found = -1;
  for (var i = 1; i < vals.length; i++) {
    if (String(vals[i][0]) === String(a.id) ||
        (String(vals[i][1]) === String(a.period) && String(vals[i][5]) === String(a.studentName))) {
      found = i + 1; break;
    }
  }
  if (found > 0) sh.getRange(found, 1, 1, row.length).setValues([row]);
  else sh.appendRow(row);
  return { ok: true };
}

function deleteAssignment_(id) {
  var sh = assignSheet_();
  var vals = sh.getDataRange().getValues();
  for (var i = vals.length - 1; i >= 1; i--) {
    if (String(vals[i][0]) === String(id)) { sh.deleteRow(i + 1); return { ok: true }; }
  }
  return { ok: true };
}

function jsonOut_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

function doGet(e) {
  var action = (e && e.parameter && e.parameter.action) || '';
  var callback = e && e.parameter && e.parameter.callback;
  var result;
  try {
    result = (action === 'sync') ? syncAll_() : { ok: true, service: 'mestapp' };
  } catch (err) {
    result = { ok: false, error: String(err) };
  }
  if (callback) {
    return ContentService.createTextOutput(callback + '(' + JSON.stringify(result) + ');')
      .setMimeType(ContentService.MimeType.JAVASCRIPT);
  }
  return jsonOut_(result);
}

function doPost(e) {
  var lock = LockService.getScriptLock();
  try {
    lock.waitLock(15000);
    var payload = {};
    if (e && e.postData && e.postData.contents) payload = JSON.parse(e.postData.contents);
    else if (e && e.parameter) payload = e.parameter;
    var action = payload.action || '';
    if (action === 'saveDate') return jsonOut_(saveDate_(payload));
    if (action === 'saveAssignment') return jsonOut_(saveAssignment_(payload));
    if (action === 'deleteAssignment') return jsonOut_(deleteAssignment_(payload.id));
    return jsonOut_(syncAll_());
  } catch (err) {
    return jsonOut_({ ok: false, error: String(err) });
  } finally {
    try { lock.releaseLock(); } catch (_) {}
  }
}