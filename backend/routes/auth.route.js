import { Router } from 'express';
import { loginUpdateByGoogle } from '../controllers/auth.controller.js';

const router = Router();

router.post('/google', loginUpdateByGoogle);

export default router;
