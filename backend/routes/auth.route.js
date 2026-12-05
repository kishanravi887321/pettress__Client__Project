import { Router } from 'express';
import {
  loginWithGoogle,
  logout,
  refreshSession,
} from '../controllers/auth.controller.js';

const router = Router();

router.post('/google', loginWithGoogle);
router.post('/refresh', refreshSession);
router.post('/logout', logout);

export default router;
