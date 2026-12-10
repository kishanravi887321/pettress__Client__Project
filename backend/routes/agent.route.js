import { Router } from 'express';
import {
  getAgents,
  getAgent,
  getAgentRecords,
  getAgentSummaries,
  postAgentRecord,
  postAgent,
  removeAgentRecord,
  putAgentRecord,
  putAgent,
  removeAgent,
} from '../controllers/agent.controller.js';
import { requireAccessToken } from '../middleware/requireAccessToken.js';

const router = Router();

router.use(requireAccessToken);
router.get('/summaries', getAgentSummaries);
router.get('/', getAgents);
router.get('/:agentId/summary', getAgent);
router.get('/:agentId/records', getAgentRecords);
router.post('/:agentId/records', postAgentRecord);
router.delete('/:agentId/records/:recordId', removeAgentRecord);
router.put('/:agentId/records/:recordId', putAgentRecord);
router.post('/', postAgent);
router.put('/:agentId', putAgent);
router.delete('/:agentId', removeAgent);

export default router;
