import { Router } from 'express';
import {
  getProfile,
  updateProfile,
  getLikedSongs,
  getListeningHistory,
} from '../controllers/user.controller.js';

const router = Router();

router.get('/:userId/profile', getProfile);
router.patch('/:userId/profile', updateProfile);
router.get('/:userId/likes', getLikedSongs);
router.get('/:userId/history', getListeningHistory);

export default router;
