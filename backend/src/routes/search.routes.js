import { Router } from 'express';
import { searchMusic } from '../controllers/search.controller.js';

const router = Router();
router.get('/', searchMusic);

export default router;
