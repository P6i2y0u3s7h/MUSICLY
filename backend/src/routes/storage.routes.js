import { Router } from 'express';
import { getStorageBuckets } from '../controllers/storage.controller.js';

const router = Router();
router.get('/buckets', getStorageBuckets);

export default router;
