import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Expense } from '../models/expense.model.js';
import { Sale } from '../models/sale.model.js';

const account = { ownerEmail: '  KISHAN@EXAMPLE.COM ' };
const commonExpense = {
  category: 'software',
  totalAmount: 1200,
  paidAmount: 500,
  date: '2026-12-06',
};
const commonSale = {
  ...commonExpense,
  customerName: '  Test Customer ',
  customerPhone: '+91 98765 43210',
};

test('validates software expenses and indexed account ownership', async () => {
  const expense = new Expense({
    ...account,
    ...commonExpense,
    name: 'Monthly software license',
    dues: 700,
  });

  await expense.validate();

  assert.equal(expense.ownerEmail, 'kishan@example.com');
  assert.equal(expense.name, 'Monthly software license');
  assert.equal(Expense.schema.path('ownerEmail').options.index, true);
  assert.equal(Expense.collection.collectionName, 'expenses');
});

test('validates infrastructure expenses with series and status', async () => {
  await new Expense({
    ...account,
    ...commonExpense,
    category: 'vps',
    series: 'Singapore VPS',
    status: 'remaining',
  }).validate();
});

test('validates software sales with customer, dues, and indexed ownership', async () => {
  const sale = new Sale({
    ...account,
    ...commonSale,
    name: 'Train booking software',
    dues: 700,
  });

  await sale.validate();

  assert.equal(sale.ownerEmail, 'kishan@example.com');
  assert.equal(sale.customerName, 'Test Customer');
  assert.equal(Sale.schema.path('ownerEmail').options.index, true);
  assert.equal(Sale.collection.collectionName, 'sales');
});

test('validates infrastructure sales with series and status', async () => {
  await new Sale({
    ...account,
    ...commonSale,
    category: 'ip',
    series: 'IPv4 block',
    status: 'paid',
  }).validate();
});

test('rejects category-specific fields that do not match the category', async () => {
  const expense = new Expense({
    ...account,
    ...commonExpense,
    category: 'vps',
    name: 'Not allowed for VPS',
    series: 'Singapore VPS',
    status: 'paid',
  });
  const sale = new Sale({
    ...account,
    ...commonSale,
    category: 'software',
    name: 'Software license',
    dues: 700,
    status: 'paid',
  });

  await assert.rejects(expense.validate(), (error) => {
    assert.ok(error.errors.name);
    return true;
  });
  await assert.rejects(sale.validate(), (error) => {
    assert.ok(error.errors.series);
    return true;
  });
});
