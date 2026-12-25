import { Router } from 'express';
import { getArtists, getArtistById } from '../controllers/catalog.controller.js';

const router = Router();
router.get('/', getArtists);
router.get('/:id', getArtistById);

export default router;
