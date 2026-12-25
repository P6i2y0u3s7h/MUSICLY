import { Router } from 'express';
import { getAudiusTrending, searchAudiusTracks } from '../services/audius.service.js';

const router = Router();

router.get('/trending', async (req, res, next) => {
  try {
    const tracks = await getAudiusTrending(Number(req.query.limit) || 10);
    return res.status(200).json({ provider: 'audius', tracks });
  } catch (err) {
    return next(err);
  }
});

router.get('/search', async (req, res, next) => {
  try {
    const q = (req.query.q || '').trim();
    if (!q) return res.status(400).json({ error: 'Query q is required.' });
    const tracks = await searchAudiusTracks(q, Number(req.query.limit) || 10);
    return res.status(200).json({ provider: 'audius', tracks });
  } catch (err) {
    return next(err);
  }
});

export default router;
