const { getTicketStatus } = require('./_data');

module.exports = async function handler(req, res) {
  if (req.method !== 'GET') {
    res.status(405).json({ error: 'Metode tidak diizinkan.' });
    return;
  }
  try {
    const code = typeof req.query?.code === 'string' ? req.query.code : '';
    const result = getTicketStatus(code);
    res.status(200).json(result);
  } catch (error) {
    res.status(400).json({ error: error.message || 'Kode tiket tidak valid.' });
  }
};
