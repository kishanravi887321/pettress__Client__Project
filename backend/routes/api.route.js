import { Router } from 'express';
import agentRoute from './agent.route.js';
import authRoute from './auth.route.js';
import commerceRoute from './commerce.route.js';
import healthRoute from './health.route.js';

const router = Router();

router.use('/agents', agentRoute);
router.use('/auth', authRoute);
router.use('/', commerceRoute);
router.use('/health', healthRoute);

export default router;
