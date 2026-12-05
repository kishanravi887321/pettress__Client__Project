import {
  createAgent,
  deleteAgent,
  listAgents,
  updateAgent,
} from '../services/agent.service.js';

export async function getAgents(req, res) {
  const agents = await listAgents(req.auth.email);
  res.status(200).json({ data: { agents } });
}

export async function postAgent(req, res) {
  const agent = await createAgent(req.auth.email, req.body);
  res.status(201).json({ data: { agent } });
}

export async function putAgent(req, res) {
  const agent = await updateAgent(req.auth.email, req.params.agentId, req.body);
  res.status(200).json({ data: { agent } });
}

export async function removeAgent(req, res) {
  await deleteAgent(req.auth.email, req.params.agentId);
  res.status(204).end();
}
