var SPREADSHEET_ID = '1HAU2zd8gO6S-DiEPjrGLm6lfHGEjzuhm7lKaQWHzieg';

function getSS_() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  if (ss) return ss;
  return SpreadsheetApp.openById(SPREADSHEET_ID);
}

function getSheet_(name, headers) {
  var ss = getSS_();
  var sh = ss.getSheetByName(name);
  if (!sh) sh = ss.insertSheet(name);
  if (sh.getLastRow() === 0) {
    sh.appendRow(headers);
  }
  return sh;
}

function datesSheet_() {
  var headers = ['Период', 'Группа', 'Дата начала', 'Дата окончания', 'Модули', 'Специальность', 'Курс', 'Режим', 'Руководители'];
  var sh = getSheet_('Даты', headers);
  if (sh.getLastColumn() < 9) {
    sh.getRange(1, 1, 1, 9).setValues([headers]);
  }
  return sh;
}

function assignSheet_() {
  var headers = [
    'ID', 'Период', 'Группа', 'Дата начала', 'Дата окончания', 'ФИО',
    'Место практики', 'Адрес', '№ договора', 'Руководитель', 'Телефон',
    'Должность руководителя', 'Директор', 'Должность директора', 'ИНН',
    'Rusprofile', 'Примечание', 'Создано', 'Основание'
  ];
  var sh = getSheet_('Назначения', headers);
  if (sh.getLastColumn() < 19) {
    sh.getRange(1, 19).setValue('Основание');
  }
  return sh;
}

function syncAll_() {
  var dVals = datesSheet_().getDataRange().getDisplayValues();
  var aVals = assignSheet_().getDataRange().getDisplayValues();
  var dates = [];
  for (var i = 1; i < dVals.length; i++) {
    if (!dVals[i][0]) continue;
    dates.push({
      period: dVals[i][0],
      group: dVals[i][1],
      start: dVals[i][2],
      end: dVals[i][3],
      modules: dVals[i][4] || '',
      specialty: dVals[i][5] || '',
      course: dVals[i][6] || '',
      schedule: dVals[i][7] || '',
      supervisors: dVals[i][8] || ''
    });
  }
  var assignments = [];
  for (var j = 1; j < aVals.length; j++) {
    if (!aVals[j][0]) continue;
    assignments.push({
      id: String(aVals[j][0]),
      period: aVals[j][1],
      group: aVals[j][2],
      dateStart: aVals[j][3],
      dateEnd: aVals[j][4],
      studentName: aVals[j][5],
      practiceName: aVals[j][6],
      practiceAddress: aVals[j][7],
      contractNo: aVals[j][8],
      supervisor: aVals[j][9],
      supervisorPhone: aVals[j][10],
      supervisorRole: aVals[j][11],
      director: aVals[j][12],
      directorRole: aVals[j][13],
      inn: aVals[j][14],
      rusprofile: aVals[j][15],
      comment: aVals[j][16],
      createdAt: aVals[j][17],
      basis: aVals[j][18] || ''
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
  var extra = [
    p.modules || '',
    p.specialty || '',
    p.course || '',
    p.schedule || '',
    p.supervisors || ''
  ];
  for (var i = 1; i < vals.length; i++) {
    if (String(vals[i][0]) === String(p.period) && String(vals[i][1]) === String(p.group)) {
      sh.getRange(i + 1, 3, 1, 7).setNumberFormat('@')
        .setValues([[p.start, p.end, extra[0], extra[1], extra[2], extra[3], extra[4]]]);
      return { ok: true };
    }
  }
  sh.appendRow([p.period, p.group, p.start, p.end, extra[0], extra[1], extra[2], extra[3], extra[4]]);
  sh.getRange(sh.getLastRow(), 3, 1, 7).setNumberFormat('@');
  return { ok: true };
}

function saveAssignments_(list) {
  var sh = assignSheet_();
  var vals = sh.getDataRange().getValues();
  var mapId = {};
  var mapStudent = {};
  for (var i = 1; i < vals.length; i++) {
    if (vals[i][0]) mapId[String(vals[i][0])] = i + 1;
    if (vals[i][5]) {
      var key = String(vals[i][1]) + '||' + String(vals[i][5]);
      mapStudent[key] = i + 1;
    }
  }
  var appended = [];
  for (var k = 0; k < list.length; k++) {
    var a = list[k];
    var row = [
      a.id, a.period, a.group, a.dateStart, a.dateEnd, a.studentName,
      a.practiceName, a.practiceAddress, a.contractNo, a.supervisor,
      a.supervisorPhone, a.supervisorRole, a.director, a.directorRole,
      a.inn, a.rusprofile, a.comment, a.createdAt, a.basis || ''
    ];
    var stKey = String(a.period) + '||' + String(a.studentName);
    var existingRow = mapId[String(a.id)] || mapStudent[stKey];
    if (existingRow) {
      sh.getRange(existingRow, 1, 1, row.length).setValues([row]);
    } else {
      appended.push(row);
    }
  }
  if (appended.length) {
    sh.getRange(sh.getLastRow() + 1, 1, appended.length, 19).setValues(appended);
  }
  return { ok: true, saved: list.length };
}

function saveAssignment_(p) {
  return saveAssignments_([p.assignment]);
}

function deleteAssignment_(id) {
  var sh = assignSheet_();
  var vals = sh.getDataRange().getValues();
  for (var i = vals.length - 1; i >= 1; i--) {
    if (String(vals[i][0]) === String(id)) {
      sh.deleteRow(i + 1);
      return { ok: true };
    }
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
    if (action === 'saveAssignments') return jsonOut_(saveAssignments_(payload.assignments || []));
    if (action === 'saveAssignment') return jsonOut_(saveAssignment_(payload));
    if (action === 'deleteAssignment') return jsonOut_(deleteAssignment_(payload.id));
    return jsonOut_(syncAll_());
  } catch (err) {
    return jsonOut_({ ok: false, error: String(err) });
  } finally {
    try { lock.releaseLock(); } catch (_) {}
  }
}