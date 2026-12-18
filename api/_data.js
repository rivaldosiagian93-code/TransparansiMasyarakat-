const DEMO_RECIPIENTS = [
  { rawName: 'Budi Santoso', dusun: 'Krajan', rt: '02', assistance: 'PKH', status: 'Sudah Cair' },
  { rawName: 'Siti Aminah', dusun: 'Krajan', rt: '02', assistance: 'BPNT', status: 'Sudah Cair' },
  { rawName: 'Dedi Pratama', dusun: 'Krajan', rt: '02', assistance: 'BLT Desa', status: 'Sedang Diurus' },
  { rawName: 'Rina Wulandari', dusun: 'Krajan', rt: '03', assistance: 'KIP-Kuliah', status: 'Sudah Cair' },
  { rawName: 'Agus Setiawan', dusun: 'Krajan', rt: '03', assistance: 'PKH', status: 'Belum Cair' },
  { rawName: 'Maya Lestari', dusun: 'Mulyo', rt: '01', assistance: 'BPNT', status: 'Sudah Cair' }
];

const DEMO_AREAS = [
  { dusun: 'Krajan', rt: '02', quota: 50, received: 45 },
  { dusun: 'Krajan', rt: '03', quota: 40, received: 32 },
  { dusun: 'Mulyo', rt: '01', quota: 35, received: 29 }
];

const globalReports = globalThis.__tmReports || new Map([
  ['TM-1024', { ticket: 'TM-1024', type: 'sanggah', status: 'Survei ke Rumah', currentStep: 2 }],
  ['TM-1025', { ticket: 'TM-1025', type: 'usul', status: 'Dicek Petugas', currentStep: 1 }]
]);
globalThis.__tmReports = globalReports;

function cleanText(value, maxLength) {
  if (typeof value !== 'string' && typeof value !== 'number') return '';
  return String(value).replace(/[\u0000-\u001f\u007f<>]/g, '').trim().slice(0, maxLength);
}

function maskName(name) {
  const words = String(name || '').trim().split(/\s+/).filter(Boolean);
  if (!words.length) return 'Nama tidak tersedia';
  return words[0] + ' ' + (words.length > 1 ? words[1].charAt(0) : '') + '*****';
}

function normalizeStatus(status) {
  const allowed = ['Sudah Cair', 'Sedang Diurus', 'Belum Cair'];
  return allowed.includes(String(status || '')) ? String(status) : 'Belum Cair';
}

function getPublicData({ search = '', area = '' } = {}) {
  const needle = cleanText(search, 80).toLocaleLowerCase('id');
  const areaFilter = cleanText(area, 50);

  const recipients = DEMO_RECIPIENTS.filter((row) => {
    const areaLabel = `${row.dusun} RT ${row.rt}`;
    const fields = `${row.rawName} ${areaLabel} ${row.assistance} ${row.status}`.toLocaleLowerCase('id');
    return (!needle || fields.includes(needle)) && (!areaFilter || areaLabel === areaFilter);
  }).map((row) => ({
    name: maskName(row.rawName),
    dusun: row.dusun,
    rt: row.rt,
    assistance: row.assistance,
    status: normalizeStatus(row.status)
  }));

  const areas = DEMO_AREAS.map((item) => {
    const quota = Math.max(0, Number(item.quota) || 0);
    const received = Math.min(quota, Math.max(0, Number(item.received) || 0));
    return {
      dusun: item.dusun,
      rt: item.rt,
      quota,
      received,
      remaining: Math.max(0, quota - received),
      percent: quota ? Math.round((received / quota) * 100) : 0
    };
  });

  return {
    recipients,
    areas,
    areaOptions: areas.map((item) => `${item.dusun} RT ${item.rt}`),
    source: 'vercel-demo'
  };
}

function createReport(payload) {
  if (!payload || typeof payload !== 'object') {
    throw new Error('Isi laporan belum lengkap.');
  }
  const type = cleanText(payload.type, 12);
  if (type !== 'usul' && type !== 'sanggah') {
    throw new Error('Jenis laporan tidak dikenal.');
  }
  const name = cleanText(payload.name, 100);
  const dusun = cleanText(payload.dusun, 50);
  const rt = cleanText(payload.rt, 5);
  const reason = cleanText(payload.reason, 100);
  if (!name || !dusun || !rt || !reason) {
    throw new Error('Nama warga, dusun, RT, dan alasan perlu diisi.');
  }
  const knownArea = DEMO_AREAS.some((item) => item.dusun === dusun && item.rt === rt);
  if (!knownArea) {
    throw new Error('Dusun dan RT belum terdaftar. Pilih wilayah yang tersedia.');
  }

  let maxNumber = 2040;
  for (const key of globalReports.keys()) {
    const match = key.match(/^TM-(\d+)$/i);
    if (match) maxNumber = Math.max(maxNumber, Number(match[1]));
  }
  const ticket = `TM-${maxNumber + 1}`;
  globalReports.set(ticket, {
    ticket,
    type,
    status: 'Laporan Masuk',
    currentStep: 0
  });

  return {
    ticket,
    message: 'Laporan diterima. Simpan kode tiket untuk melihat prosesnya.'
  };
}

function getTicketStatus(ticketCode) {
  const ticket = cleanText(ticketCode, 20).toUpperCase();
  if (!/^TM-\d{4,8}$/.test(ticket)) {
    throw new Error('Periksa kembali kode tiket, contohnya TM-1024.');
  }
  const found = globalReports.get(ticket);
  if (!found) {
    return { found: false, ticket };
  }
  return {
    found: true,
    ticket: found.ticket,
    status: found.status,
    currentStep: found.currentStep
  };
}

module.exports = {
  getPublicData,
  createReport,
  getTicketStatus
};
