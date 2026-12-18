const { getPublicData } = require('./_data');

module.exports = async function handler(req, res) {
  if (req.method !== 'GET') {
    res.status(405).json({ error: 'Metode tidak diizinkan.' });
    return;
  }
  try {
    const search = typeof req.query?.search === 'string' ? req.query.search : '';
    const area = typeof req.query?.area === 'string' ? req.query.area : '';
    const data = getPublicData({ search, area });
    res.status(200).json(data);
  } catch (error) {
    res.status(400).json({ error: error.message || 'Gagal memuat data.' });
  }
};
