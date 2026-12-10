import {
  createCommerceRecord,
  deleteCommerceRecord,
  getCommerceSummary,
  listCommerceRecords,
  updateCommerceRecord,
} from '../services/commerce.service.js';

export async function getSalesSummary(req, res) {
  const summary = await getCommerceSummary('sale', req.auth.email, req.query);
  res.status(200).json({ data: { summary } });
}

export async function getSales(req, res) {
  const sales = await listCommerceRecords('sale', req.auth.email);
  res.status(200).json({ data: { sales } });
}

export async function postSale(req, res) {
  const sale = await createCommerceRecord('sale', req.auth.email, req.body);
  res.status(201).json({ data: { sale } });
}

export async function putSale(req, res) {
  const sale = await updateCommerceRecord(
    'sale',
    req.auth.email,
    req.params.recordId,
    req.body,
  );
  res.status(200).json({ data: { sale } });
}

export async function removeSale(req, res) {
  await deleteCommerceRecord('sale', req.auth.email, req.params.recordId);
  res.status(204).end();
}

export async function getExpensesSummary(req, res) {
  const summary = await getCommerceSummary('expense', req.auth.email, req.query);
  res.status(200).json({ data: { summary } });
}

export async function getExpenses(req, res) {
  const expenses = await listCommerceRecords('expense', req.auth.email);
  res.status(200).json({ data: { expenses } });
}

export async function postExpense(req, res) {
  const expense = await createCommerceRecord('expense', req.auth.email, req.body);
  res.status(201).json({ data: { expense } });
}

export async function putExpense(req, res) {
  const expense = await updateCommerceRecord(
    'expense',
    req.auth.email,
    req.params.recordId,
    req.body,
  );
  res.status(200).json({ data: { expense } });
}

export async function removeExpense(req, res) {
  await deleteCommerceRecord('expense', req.auth.email, req.params.recordId);
  res.status(204).end();
}
