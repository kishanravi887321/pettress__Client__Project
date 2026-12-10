import {
  createAgent,
  createAgentRecord,
  deleteAgent,
  deleteAgentRecord,
  getAgentSummary,
  listAgentRecords,
  listAgents,
  listAgentSummaries,
  updateAgentRecord,
  updateAgent,
} from '../services/agent.service.js';

export async function getAgents(req, res) {
  const agents = await listAgents(req.auth.email);
  res.status(200).json({ data: { agents } });
}

export async function getAgentSummaries(req, res) {
  const agents = await listAgentSummaries(req.auth.email);
  res.status(200).json({ data: { agents } });
}

export async function getAgent(req, res) {
  const agent = await getAgentSummary(req.auth.email, req.params.agentId);
  res.status(200).json({ data: { agent } });
}

export async function getAgentRecords(req, res) {
  const result = await listAgentRecords(
    req.auth.email,
    req.params.agentId,
    { page: req.query.page, quota: req.query.quota },
  );
  res.status(200).json({ data: result });
}

export async function postAgent(req, res) {
  const agent = await createAgent(req.auth.email, req.body);
  res.status(201).json({ data: { agent } });
}

export async function postAgentRecord(req, res) {
  const record = await createAgentRecord(
    req.auth.email,
    req.params.agentId,
    req.body,
  );
  res.status(201).json({ data: { record } });
}

export async function putAgentRecord(req, res) {
  const record = await updateAgentRecord(
    req.auth.email,
    req.params.agentId,
    req.params.recordId,
    req.body,
  );
  res.status(200).json({ data: { record } });
}

export async function removeAgentRecord(req, res) {
  await deleteAgentRecord(
    req.auth.email,
    req.params.agentId,
    req.params.recordId,
  );
  res.status(204).end();
}

export async function putAgent(req, res) {
  const agent = await updateAgent(req.auth.email, req.params.agentId, req.body);
  res.status(200).json({ data: { agent } });
}

export async function removeAgent(req, res) {
  await deleteAgent(req.auth.email, req.params.agentId);
  res.status(204).end();
}
