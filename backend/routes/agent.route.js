import { Router } from 'express';
import {
  getAgents,
  postAgent,
  putAgent,
  removeAgent,
} from '../controllers/agent.controller.js';
import { requireAccessToken } from '../middleware/requireAccessToken.js';

const router = Router();

router.use(requireAccessToken);
router.get('/', getAgents);
router.post('/', postAgent);
router.put('/:agentId', putAgent);
router.delete('/:agentId', removeAgent);

export default router;
