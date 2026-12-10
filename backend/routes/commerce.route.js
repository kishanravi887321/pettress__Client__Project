import { Router } from 'express';
import {
  getExpenses,
  getExpensesSummary,
  getSales,
  getSalesSummary,
  postExpense,
  postSale,
  removeExpense,
  removeSale,
  putExpense,
  putSale,
} from '../controllers/commerce.controller.js';
import { requireAccessToken } from '../middleware/requireAccessToken.js';

const router = Router();

router.get('/sales/summary', requireAccessToken, getSalesSummary);
router.get('/sales', requireAccessToken, getSales);
router.post('/sales', requireAccessToken, postSale);
router.put('/sales/:recordId', requireAccessToken, putSale);
router.delete('/sales/:recordId', requireAccessToken, removeSale);
router.get('/expenses/summary', requireAccessToken, getExpensesSummary);
router.get('/expenses', requireAccessToken, getExpenses);
router.post('/expenses', requireAccessToken, postExpense);
router.put('/expenses/:recordId', requireAccessToken, putExpense);
router.delete('/expenses/:recordId', requireAccessToken, removeExpense);

export default router;
