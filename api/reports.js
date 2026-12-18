const { createReport } = require('./_data');

module.exports = async function handler(req, res) {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Metode tidak diizinkan.' });
    return;
  }
  try {
    let payload = req.body;
    if (typeof payload === 'string') {
      payload = JSON.parse(payload || '{}');
    }
    const result = createReport(payload);
    res.status(201).json(result);
  } catch (error) {
    res.status(400).json({ error: error.message || 'Gagal mengirim laporan.' });
  }
};
