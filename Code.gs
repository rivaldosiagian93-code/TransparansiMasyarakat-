const SHEETS = {
  recipients: 'Penerima',
  areas: 'Wilayah',
  reports: 'Laporan'
};

const HEADERS = {
  recipients: ['ID', 'Nama', 'Dusun', 'RT', 'Jenis Bantuan', 'Status', 'Diubah Pada'],
  areas: ['Dusun', 'RT', 'Kuota', 'Penerima'],
  reports: ['Kode Tiket', 'Jenis', 'Nama Warga', 'Dusun', 'RT', 'Alasan', 'Catatan', 'Nama Pelapor', 'Rahasia', 'Foto ID', 'Status', 'Dibuat Pada', 'Diubah Pada']
};

function doGet() {
  return HtmlService.createHtmlOutputFromFile('index')
    .setTitle('TransparansiMasyarakat — Portal Bantuan Sosial')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1');
}

function setupDatabase() {
  const spreadsheet = SpreadsheetApp.getActiveSpreadsheet();
  if (!spreadsheet) {
    throw new Error('Buka Apps Script dari Google Sheets yang akan dipakai, lalu jalankan setupDatabase() kembali.');
  }

  const props = PropertiesService.getScriptProperties();
  props.setProperty('SPREADSHEET_ID', spreadsheet.getId());

  Object.keys(SHEETS).forEach(function(key) {
    const sheet = spreadsheet.getSheetByName(SHEETS[key]) || spreadsheet.insertSheet(SHEETS[key]);
    if (sheet.getLastRow() === 0) {
      sheet.getRange(1, 1, 1, HEADERS[key].length).setValues([HEADERS[key]]);
      sheet.setFrozenRows(1);
      sheet.getRange(1, 1, 1, HEADERS[key].length).setFontWeight('bold');
    }
  });

  const recipients = spreadsheet.getSheetByName(SHEETS.recipients);
  if (recipients.getLastRow() === 1) {
    recipients.getRange(2, 1, 6, 7).setValues([
      ['P-001', 'Budi Santoso', 'Krajan', '02', 'PKH', 'Sudah Cair', new Date()],
      ['P-002', 'Siti Aminah', 'Krajan', '02', 'BPNT', 'Sudah Cair', new Date()],
      ['P-003', 'Dedi Pratama', 'Krajan', '02', 'BLT Desa', 'Sedang Diurus', new Date()],
      ['P-004', 'Rina Wulandari', 'Krajan', '03', 'KIP-Kuliah', 'Sudah Cair', new Date()],
      ['P-005', 'Agus Setiawan', 'Krajan', '03', 'PKH', 'Belum Cair', new Date()],
      ['P-006', 'Maya Lestari', 'Mulyo', '01', 'BPNT', 'Sudah Cair', new Date()]
    ]);
  }

  const areas = spreadsheet.getSheetByName(SHEETS.areas);
  if (areas.getLastRow() === 1) {
    areas.getRange(2, 1, 3, 4).setValues([
      ['Krajan', '02', 50, 45],
      ['Krajan', '03', 40, 32],
      ['Mulyo', '01', 35, 29]
    ]);
  }

  const reports = spreadsheet.getSheetByName(SHEETS.reports);
  if (reports.getLastRow() === 1) {
    reports.getRange(2, 1, 2, 13).setValues([
      ['TM-1024', 'sanggah', 'Contoh Warga', 'Krajan', '02', 'Punya mobil/toko besar', '', '', true, '', 'Survei ke Rumah', new Date(), new Date()],
      ['TM-1025', 'usul', 'Contoh Warga', 'Mulyo', '01', 'Pekerjaan tidak tetap', '', '', true, '', 'Dicek Petugas', new Date(), new Date()]
    ]);
  }

  let folderId = props.getProperty('EVIDENCE_FOLDER_ID');
  if (!folderId) {
    const folder = DriveApp.createFolder('Bukti Laporan TransparansiMasyarakat');
    folderId = folder.getId();
    props.setProperty('EVIDENCE_FOLDER_ID', folderId);
  }

  return {
    message: 'Database siap. Data contoh telah ditambahkan hanya pada sheet yang masih kosong.',
    spreadsheetUrl: spreadsheet.getUrl(),
    evidenceFolder: 'Folder bukti disimpan secara pribadi di Google Drive pemilik aplikasi.'
  };
}

function getPublicData(searchText, selectedArea) {
  const spreadsheet = getSpreadsheet_();
  const needle = cleanText_(searchText, 80).toLocaleLowerCase('id');
  const areaFilter = cleanText_(selectedArea, 50);
  const recipientRows = readRows_(spreadsheet.getSheetByName(SHEETS.recipients));
  const areaRows = readRows_(spreadsheet.getSheetByName(SHEETS.areas));

  const recipients = recipientRows.filter(function(row) {
    const rawName = String(row[1] || '').toLocaleLowerCase('id');
    const area = String(row[2] || '') + ' RT ' + String(row[3] || '');
    const searchFields = rawName + ' ' + area + ' ' + String(row[4] || '').toLocaleLowerCase('id');
    return (!needle || searchFields.indexOf(needle) !== -1) && (!areaFilter || area === areaFilter);
  }).map(function(row) {
    return {
      name: maskName_(row[1]),
      dusun: String(row[2] || ''),
      rt: String(row[3] || ''),
      assistance: String(row[4] || ''),
      status: normalizeStatus_(row[5])
    };
  });

  const areas = areaRows.map(function(row) {
    const quota = Math.max(0, Number(row[2]) || 0);
    const received = Math.min(quota, Math.max(0, Number(row[3]) || 0));
    return {
      dusun: String(row[0] || ''),
      rt: String(row[1] || ''),
      quota: quota,
      received: received,
      remaining: Math.max(0, quota - received),
      percent: quota ? Math.round(received / quota * 100) : 0
    };
  });

  return {
    recipients: recipients,
    areas: areas,
    areaOptions: areas.map(function(area) { return area.dusun + ' RT ' + area.rt; })
  };
}

function createReport(payload) {
  if (!payload || typeof payload !== 'object') throw new Error('Isi laporan belum lengkap.');

  const type = cleanText_(payload.type, 12);
  if (type !== 'usul' && type !== 'sanggah') throw new Error('Jenis laporan tidak dikenal.');
  const name = cleanText_(payload.name, 100);
  const dusun = cleanText_(payload.dusun, 50);
  const rt = cleanText_(payload.rt, 5);
  const reason = cleanText_(payload.reason, 100);
  const note = cleanText_(payload.note, 500);
  const anonymous = payload.anonymous === true;
  const reporterName = anonymous ? '' : cleanText_(payload.reporterName, 100);
  if (!name || !dusun || !rt || !reason) throw new Error('Nama warga, dusun, RT, dan alasan perlu diisi.');

  const spreadsheet = getSpreadsheet_();
  const knownArea = readRows_(spreadsheet.getSheetByName(SHEETS.areas)).some(function(row) {
    return String(row[0] || '').trim() === dusun && String(row[1] || '').trim() === rt;
  });
  if (!knownArea) throw new Error('Dusun dan RT belum terdaftar. Pilih wilayah yang tersedia.');
  const reportSheet = spreadsheet.getSheetByName(SHEETS.reports);
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  let evidenceFile = null;
  try {
    const existingTickets = readRows_(reportSheet).map(function(row) {
      const match = String(row[0] || '').match(/^TM-(\d+)$/i);
      return match ? Number(match[1]) : 0;
    });
    const ticket = 'TM-' + String(Math.max(2040, ...existingTickets) + 1);
    const now = new Date();
    if (payload.photoDataUrl) evidenceFile = saveEvidence_(payload.photoDataUrl, ticket);
    try {
      reportSheet.appendRow([
        ticket, type, name, dusun, rt, reason, note, reporterName, anonymous,
        evidenceFile ? evidenceFile.getId() : '', 'Laporan Masuk', now, now
      ]);
    } catch (error) {
      if (evidenceFile) evidenceFile.setTrashed(true);
      throw error;
    }
    return { ticket: ticket, message: 'Laporan diterima. Simpan kode tiket untuk melihat prosesnya.' };
  } finally {
    lock.releaseLock();
  }
}

function getTicketStatus(ticketCode) {
  const ticket = cleanText_(ticketCode, 20).toUpperCase();
  if (!/^TM-\d{4,8}$/.test(ticket)) throw new Error('Periksa kembali kode tiket, contohnya TM-1024.');

  const spreadsheet = getSpreadsheet_();
  const rows = readRows_(spreadsheet.getSheetByName(SHEETS.reports));
  const row = rows.find(function(item) { return String(item[0] || '').toUpperCase() === ticket; });
  if (!row) return { found: false, ticket: ticket };

  const steps = ['Laporan Masuk', 'Dicek Petugas', 'Survei ke Rumah', 'Selesai'];
  const status = steps.indexOf(String(row[10] || ''));
  return {
    found: true,
    ticket: ticket,
    status: status < 0 ? steps[0] : steps[status],
    currentStep: status < 0 ? 0 : status
  };
}

function getSpreadsheet_() {
  const id = PropertiesService.getScriptProperties().getProperty('SPREADSHEET_ID');
  if (!id) throw new Error('Database belum disiapkan. Jalankan setupDatabase() di editor Apps Script terlebih dahulu.');
  const spreadsheet = SpreadsheetApp.openById(id);
  Object.keys(SHEETS).forEach(function(key) {
    if (!spreadsheet.getSheetByName(SHEETS[key])) {
      throw new Error('Sheet "' + SHEETS[key] + '" tidak ada. Jalankan setupDatabase() kembali.');
    }
  });
  return spreadsheet;
}

function readRows_(sheet) {
  if (!sheet || sheet.getLastRow() < 2) return [];
  return sheet.getRange(2, 1, sheet.getLastRow() - 1, sheet.getLastColumn()).getValues();
}

function cleanText_(value, maxLength) {
  if (typeof value !== 'string' && typeof value !== 'number') return '';
  const text = String(value).replace(/[\u0000-\u001f\u007f<>]/g, '').trim().slice(0, maxLength);
  return /^[=+\-@]/.test(text) ? "'" + text : text;
}

function maskName_(name) {
  const words = String(name || '').trim().split(/\s+/).filter(Boolean);
  if (!words.length) return 'Nama tidak tersedia';
  return words[0] + ' ' + (words.length > 1 ? words[1].charAt(0) : '') + '*****';
}

function normalizeStatus_(status) {
  const allowed = ['Sudah Cair', 'Sedang Diurus', 'Belum Cair'];
  return allowed.indexOf(String(status || '')) === -1 ? 'Belum Cair' : String(status);
}

function saveEvidence_(dataUrl, ticket) {
  if (typeof dataUrl !== 'string' || dataUrl.length > 2800000) {
    throw new Error('Ukuran foto terlalu besar. Pilih foto maksimal 2 MB.');
  }
  const match = dataUrl.match(/^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/);
  if (!match) throw new Error('Foto harus berupa JPG, PNG, atau WEBP.');

  const props = PropertiesService.getScriptProperties();
  const folderId = props.getProperty('EVIDENCE_FOLDER_ID');
  if (!folderId) throw new Error('Folder bukti belum siap. Jalankan setupDatabase() kembali.');
  const bytes = Utilities.base64Decode(match[2]);
  if (bytes.length > 2 * 1024 * 1024) throw new Error('Ukuran foto maksimal 2 MB.');
  const extension = match[1] === 'image/png' ? 'png' : (match[1] === 'image/webp' ? 'webp' : 'jpg');
  const blob = Utilities.newBlob(bytes, match[1], ticket + '.' + extension);
  return DriveApp.getFolderById(folderId).createFile(blob);
}
