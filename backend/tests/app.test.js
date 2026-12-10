import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import app from '../app.js';
import { Agent } from '../models/agent.model.js';
import { Expense } from '../models/expense.model.js';
import { Sale } from '../models/sale.model.js';
import { generateTokenPair } from '../services/token.service.js';

let server;
let baseUrl;

before(async () => {
  server = app.listen(0);
  await new Promise((resolve, reject) => {
    server.once('listening', resolve);
    server.once('error', reject);
  });
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
  await new Promise((resolve, reject) => {
    server.close((error) => (error ? reject(error) : resolve()));
  });
});

test('health endpoint returns service status', async () => {
  const response = await fetch(`${baseUrl}/api/v1/health`, {
    headers: { origin: 'http://localhost:5173' },
  });
  const body = await response.json();

  assert.equal(response.status, 200);
  assert.equal(response.headers.get('access-control-allow-origin'), 'http://localhost:5173');
  assert.equal(response.headers.get('access-control-allow-credentials'), 'true');
  assert.equal(response.headers.get('x-powered-by'), null);
  assert.equal(body.data.status, 'ok');
  assert.equal(typeof body.data.timestamp, 'string');
  assert.equal(typeof body.data.uptime, 'number');
});

test('CORS rejects origins outside the configured allowlist', async () => {
  const response = await fetch(`${baseUrl}/api/v1/health`, {
    headers: { origin: 'https://untrusted.example' },
  });
  const body = await response.json();

  assert.equal(response.status, 403);
  assert.equal(body.error.message, 'Origin is not allowed by CORS.');
});

test('CORS preflight responses are cached by the browser', async () => {
  const response = await fetch(`${baseUrl}/api/v1/sales`, {
    method: 'OPTIONS',
    headers: {
      origin: 'http://localhost:5173',
      'access-control-request-method': 'GET',
      'access-control-request-headers': 'authorization',
    },
  });

  assert.equal(response.status, 204);
  assert.equal(response.headers.get('access-control-max-age'), '600');
});

test('unknown routes return a consistent not-found response', async () => {
  const response = await fetch(`${baseUrl}/api/v1/unknown`);
  const body = await response.json();

  assert.equal(response.status, 404);
  assert.match(body.error.message, /not found/i);
});

test('invalid JSON returns a client error response', async () => {
  const response = await fetch(`${baseUrl}/api/v1/health`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: '{invalid',
  });
  const body = await response.json();

  assert.equal(response.status, 400);
  assert.equal(body.error.message, 'Request body contains invalid JSON.');
});

test('Google sign-in rejects requests without a credential', async () => {
  const response = await fetch(`${baseUrl}/api/v1/auth/google`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({}),
  });
  const body = await response.json();

  assert.equal(response.status, 400);
  assert.equal(body.error.message, 'Google credential is required.');
});

test('agent data endpoints require a bearer access token', async () => {
  const response = await fetch(`${baseUrl}/api/v1/agents`);
  const body = await response.json();

  assert.equal(response.status, 401);
  assert.equal(body.error.message, 'A valid access token is required.');
});

test('agent list is scoped to the email in the verified access token', async () => {
  const originalFind = Agent.find;
  let query;
  Agent.find = (filter) => {
    query = filter;
    return {
      sort() {
        return this;
      },
      select() {
        return this;
      },
      async lean() {
        return [];
      },
    };
  };

  try {
    const tokenPair = await generateTokenPair({
      _id: 'test-user-id',
      email: 'account@example.com',
    });
    const response = await fetch(`${baseUrl}/api/v1/agents`, {
      headers: { authorization: `Bearer ${tokenPair.accessToken}` },
    });
    const body = await response.json();

    assert.equal(response.status, 200);
    assert.deepEqual(body.data.agents, []);
    assert.deepEqual(query, { ownerEmail: 'account@example.com' });
  } finally {
    Agent.find = originalFind;
  }
});

test('agent records are assigned an ID by the server when created', async () => {
  const originalFindOne = Agent.findOne;
  const agentId = '0123456789abcdef01234567';
  const storedAgent = {
    name: 'Agent',
    phone: '+91 98765 43210',
    records: [],
    async save() {},
  };
  Agent.findOne = async () => storedAgent;

  try {
    const tokenPair = await generateTokenPair({
      _id: 'test-user-id',
      email: 'account@example.com',
    });
    const response = await fetch(`${baseUrl}/api/v1/agents/${agentId}/records`, {
      method: 'POST',
      headers: {
        authorization: `Bearer ${tokenPair.accessToken}`,
        'content-type': 'application/json',
      },
      body: JSON.stringify({
        bookingDate: '2026-12-10',
        pnr: '5555',
        from: 'Mumbai Central',
        to: 'Ahmedabad Junction',
        passengerCount: 1,
        quota: 'General (Opening)',
        farePrice: 0,
        totalAmount: 0,
        paymentReceived: 0,
        paymentMethod: 'UPI',
      }),
    });
    const body = await response.json();

    assert.equal(response.status, 201);
    assert.match(body.data.record.id, /^[a-f\d]{24}$/);
    assert.equal(body.data.record.remainingDues, 0);
    assert.equal(storedAgent.records.length, 1);
  } finally {
    Agent.findOne = originalFindOne;
  }
});

test('booking deletion is scoped to the owning agent and removes the matching embedded record', async () => {
  const originalAgentUpdate = Agent.findOneAndUpdate;
  const agentId = '0123456789abcdef01234567';
  let filter;
  let update;
  Agent.findOneAndUpdate = (nextFilter, nextUpdate) => {
    filter = nextFilter;
    update = nextUpdate;
    return {
      select() {
        return this;
      },
      async lean() {
        return { _id: agentId };
      },
    };
  };

  try {
    const tokenPair = await generateTokenPair({
      _id: 'test-user-id',
      email: 'account@example.com',
    });
    const response = await fetch(
      `${baseUrl}/api/v1/agents/${agentId}/records/booking-record-1`,
      {
        method: 'DELETE',
        headers: { authorization: `Bearer ${tokenPair.accessToken}` },
      },
    );

    assert.equal(response.status, 204);
    assert.deepEqual(filter, {
      _id: agentId,
      ownerEmail: 'account@example.com',
      'records.id': 'booking-record-1',
    });
    assert.deepEqual(update, { $pull: { records: { id: 'booking-record-1' } } });
  } finally {
    Agent.findOneAndUpdate = originalAgentUpdate;
  }
});

test('agent deletion permanently removes the owned agent and embedded bookings', async () => {
  const originalAgentDelete = Agent.deleteOne;
  const agentId = '0123456789abcdef01234567';
  let filter;
  Agent.deleteOne = async (nextFilter) => {
    filter = nextFilter;
    return { deletedCount: 1 };
  };

  try {
    const tokenPair = await generateTokenPair({
      _id: 'test-user-id',
      email: 'account@example.com',
    });
    const response = await fetch(`${baseUrl}/api/v1/agents/${agentId}`, {
      method: 'DELETE',
      headers: { authorization: `Bearer ${tokenPair.accessToken}` },
    });

    assert.equal(response.status, 204);
    assert.deepEqual(filter, {
      _id: agentId,
      ownerEmail: 'account@example.com',
    });
  } finally {
    Agent.deleteOne = originalAgentDelete;
  }
});

test('agent updates calculate journey dues, profit, and payment status on the server', async () => {
  const originalAgentUpdate = Agent.findOneAndUpdate;
  let agentUpdate;
  const agentId = '0123456789abcdef01234567';
  Agent.findOneAndUpdate = (filter, update) => {
    agentUpdate = { filter, update };
    return {
      select() {
        return this;
      },
      async lean() {
        return {
          _id: agentId,
          name: 'Agent',
          phone: '+91 98765 43210',
          records: update.$set.records,
        };
      },
    };
  };

  try {
    const tokenPair = await generateTokenPair({
      _id: 'test-user-id',
      email: 'account@example.com',
    });
    const response = await fetch(`${baseUrl}/api/v1/agents/${agentId}`, {
      method: 'PUT',
      headers: {
        authorization: `Bearer ${tokenPair.accessToken}`,
        'content-type': 'application/json',
      },
      body: JSON.stringify({
        name: 'Agent',
        phone: '+91 98765 43210',
        records: [{
          id: 'record-1',
          journeyDate: '2026-12-18',
          pnr: 'PNR-101',
          from: 'Mumbai Central',
          to: 'Ahmedabad Junction',
          passengerCount: 1,
          quota: 'General (Opening)',
          farePrice: 2000.25,
          totalAmount: 3000.55,
          paymentReceived: 1000.2,
          remainingDues: 1,
          profit: 999,
          paymentMethod: 'UPI',
          paymentStatus: 'paid',
        }],
      }),
    });
    const body = await response.json();

    assert.equal(response.status, 200);
    assert.deepEqual(agentUpdate.filter, {
      _id: agentId,
      ownerEmail: 'account@example.com',
    });
    assert.equal(agentUpdate.update.$set.records[0].remainingDues, 2000.35);
    assert.equal(agentUpdate.update.$set.records[0].profit, 1000.3);
    assert.equal(agentUpdate.update.$set.records[0].paymentStatus, 'remaining');
    assert.equal(body.data.agent.records[0].remainingDues, 2000.35);
    assert.equal(body.data.agent.records[0].profit, 1000.3);
    assert.equal(body.data.agent.records[0].paymentStatus, 'remaining');
  } finally {
    Agent.findOneAndUpdate = originalAgentUpdate;
  }
});

test('agent updates reject fare or payment amounts above the total', async () => {
  const originalAgentUpdate = Agent.findOneAndUpdate;
  let databaseUpdateCalled = false;
  Agent.findOneAndUpdate = () => {
    databaseUpdateCalled = true;
    throw new Error('Unexpected database update.');
  };

  try {
    const tokenPair = await generateTokenPair({
      _id: 'test-user-id',
      email: 'account@example.com',
    });
    const record = {
      id: 'record-1',
      journeyDate: '2026-12-18',
      pnr: 'PNR-101',
      from: 'Mumbai Central',
      to: 'Ahmedabad Junction',
      passengerCount: 1,
      quota: 'General (Opening)',
      farePrice: 80,
      totalAmount: 100,
      paymentReceived: 70,
      remainingDues: 30,
      profit: 20,
      paymentMethod: 'UPI',
      paymentStatus: 'remaining',
    };
    const headers = {
      authorization: `Bearer ${tokenPair.accessToken}`,
      'content-type': 'application/json',
    };
    const requests = [
      { ...record, farePrice: 101 },
      { ...record, paymentReceived: 101 },
    ];

    for (const invalidRecord of requests) {
      const response = await fetch(
        `${baseUrl}/api/v1/agents/0123456789abcdef01234567`,
        {
          method: 'PUT',
          headers,
          body: JSON.stringify({
            name: 'Agent',
            phone: '+91 98765 43210',
            records: [invalidRecord],
          }),
        },
      );
      assert.equal(response.status, 400);
    }

    assert.equal(databaseUpdateCalled, false);
  } finally {
    Agent.findOneAndUpdate = originalAgentUpdate;
  }
});

test('sales and expense endpoints require access tokens', async () => {
  for (const path of ['/api/v1/sales', '/api/v1/expenses']) {
    const response = await fetch(`${baseUrl}${path}`);
    const body = await response.json();

    assert.equal(response.status, 401);
    assert.equal(body.error.message, 'A valid access token is required.');
  }
});

test('sales and expenses are listed only for the verified token email', async () => {
  const originalSaleFind = Sale.find;
  const originalExpenseFind = Expense.find;
  let saleQuery;
  let expenseQuery;
  const emptyQuery = () => ({
    sort() {
      return this;
    },
    select() {
      return this;
    },
    async lean() {
      return [];
    },
  });
  Sale.find = (filter) => {
    saleQuery = filter;
    return emptyQuery();
  };
  Expense.find = (filter) => {
    expenseQuery = filter;
    return emptyQuery();
  };

  try {
    const tokenPair = await generateTokenPair({
      _id: 'test-user-id',
      email: 'account@example.com',
    });
    const headers = { authorization: `Bearer ${tokenPair.accessToken}` };
    const [salesResponse, expensesResponse] = await Promise.all([
      fetch(`${baseUrl}/api/v1/sales`, { headers }),
      fetch(`${baseUrl}/api/v1/expenses`, { headers }),
    ]);

    assert.equal(salesResponse.status, 200);
    assert.equal(expensesResponse.status, 200);
    assert.deepEqual((await salesResponse.json()).data.sales, []);
    assert.deepEqual((await expensesResponse.json()).data.expenses, []);
    assert.deepEqual(saleQuery, { ownerEmail: 'account@example.com' });
    assert.deepEqual(expenseQuery, { ownerEmail: 'account@example.com' });
  } finally {
    Sale.find = originalSaleFind;
    Expense.find = originalExpenseFind;
  }
});

test('commerce endpoints reject client-provided owner email', async () => {
  const tokenPair = await generateTokenPair({
    _id: 'test-user-id',
    email: 'account@example.com',
  });
  const response = await fetch(`${baseUrl}/api/v1/sales`, {
    method: 'POST',
    headers: {
      authorization: `Bearer ${tokenPair.accessToken}`,
      'content-type': 'application/json',
    },
    body: JSON.stringify({
      category: 'software',
      customerName: 'Customer',
      customerPhone: '+91 98765 43210',
      date: '2026-12-06',
      totalAmount: 100,
      paidAmount: 100,
      name: 'License',
      dues: 0,
      ownerEmail: 'someone-else@example.com',
    }),
  });
  const body = await response.json();

  assert.equal(response.status, 400);
  assert.equal(body.error.message, 'Record data contains an unsupported field.');
});

test('commerce creates records with owner email from the verified token', async () => {
  const originalSaleSave = Sale.prototype.save;
  const originalExpenseSave = Expense.prototype.save;
  let savedSaleEmail;
  let savedExpenseEmail;
  Sale.prototype.save = async function saveSale() {
    savedSaleEmail = this.ownerEmail;
    return this;
  };
  Expense.prototype.save = async function saveExpense() {
    savedExpenseEmail = this.ownerEmail;
    return this;
  };

  try {
    const tokenPair = await generateTokenPair({
      _id: 'test-user-id',
      email: 'account@example.com',
    });
    const headers = {
      authorization: `Bearer ${tokenPair.accessToken}`,
      'content-type': 'application/json',
    };
    const [saleResponse, expenseResponse] = await Promise.all([
      fetch(`${baseUrl}/api/v1/sales`, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          category: 'software',
          customerName: 'Customer',
          customerPhone: '+91 98765 43210',
          date: '2026-12-06',
          totalAmount: 100,
          paidAmount: 70,
          name: 'License',
          dues: 30,
        }),
      }),
      fetch(`${baseUrl}/api/v1/expenses`, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          category: 'vps',
          date: '2026-12-06',
          totalAmount: 100,
          paidAmount: 70,
          series: 'Server',
          status: 'remaining',
        }),
      }),
    ]);

    assert.equal(saleResponse.status, 201);
    assert.equal(expenseResponse.status, 201);
    assert.equal(typeof (await saleResponse.json()).data.sale.id, 'string');
    assert.equal(typeof (await expenseResponse.json()).data.expense.id, 'string');
    assert.equal(savedSaleEmail, 'account@example.com');
    assert.equal(savedExpenseEmail, 'account@example.com');
  } finally {
    Sale.prototype.save = originalSaleSave;
    Expense.prototype.save = originalExpenseSave;
  }
});

test('commerce updates records using both record ID and verified owner email', async () => {
  const originalSaleUpdate = Sale.findOneAndUpdate;
  const originalExpenseUpdate = Expense.findOneAndUpdate;
  let saleFilter;
  let expenseFilter;
  let saleUpdate;
  let expenseUpdate;
  const makeQuery = (result) => ({
    select() {
      return this;
    },
    async lean() {
      return result;
    },
  });
  Sale.findOneAndUpdate = (filter, update) => {
    saleFilter = filter;
    saleUpdate = update;
    return makeQuery({
      _id: '0123456789abcdef01234567',
      category: 'software',
      customerName: 'Customer',
      customerPhone: '+91 98765 43210',
      date: '2026-12-06',
      totalAmount: 125,
      paidAmount: 100,
      name: 'Updated license',
      dues: 25,
    });
  };
  Expense.findOneAndUpdate = (filter, update) => {
    expenseFilter = filter;
    expenseUpdate = update;
    return makeQuery({
      _id: 'abcdef0123456789abcdef01',
      category: 'vps',
      date: '2026-12-06',
      totalAmount: 250,
      paidAmount: 125,
      series: 'Updated server',
      status: 'remaining',
    });
  };

  try {
    const tokenPair = await generateTokenPair({
      _id: 'test-user-id',
      email: 'account@example.com',
    });
    const headers = {
      authorization: `Bearer ${tokenPair.accessToken}`,
      'content-type': 'application/json',
    };
    const [saleResponse, expenseResponse] = await Promise.all([
      fetch(`${baseUrl}/api/v1/sales/0123456789abcdef01234567`, {
        method: 'PUT',
        headers,
        body: JSON.stringify({
          category: 'software',
          customerName: 'Customer',
          customerPhone: '+91 98765 43210',
          date: '2026-12-06',
          totalAmount: 125,
          paidAmount: 100,
          name: 'Updated license',
          dues: 25,
        }),
      }),
      fetch(`${baseUrl}/api/v1/expenses/abcdef0123456789abcdef01`, {
        method: 'PUT',
        headers,
        body: JSON.stringify({
          category: 'vps',
          date: '2026-12-06',
          totalAmount: 250,
          paidAmount: 125,
          series: 'Updated server',
          status: 'remaining',
        }),
      }),
    ]);

    assert.equal(saleResponse.status, 200);
    assert.equal(expenseResponse.status, 200);
    assert.equal((await saleResponse.json()).data.sale.name, 'Updated license');
    assert.equal((await expenseResponse.json()).data.expense.series, 'Updated server');
    assert.deepEqual(saleFilter, {
      _id: '0123456789abcdef01234567',
      ownerEmail: 'account@example.com',
    });
    assert.deepEqual(expenseFilter, {
      _id: 'abcdef0123456789abcdef01',
      ownerEmail: 'account@example.com',
    });
    assert.deepEqual(saleUpdate.$unset, { series: 1, status: 1 });
    assert.deepEqual(expenseUpdate.$unset, { name: 1, dues: 1 });
    assert.equal('series' in saleUpdate.$set, false);
    assert.equal('status' in saleUpdate.$set, false);
    assert.equal('name' in expenseUpdate.$set, false);
    assert.equal('dues' in expenseUpdate.$set, false);
  } finally {
    Sale.findOneAndUpdate = originalSaleUpdate;
    Expense.findOneAndUpdate = originalExpenseUpdate;
  }
});

test('commerce deletion removes sales and expenses only for the verified owner', async () => {
  const originalSaleDelete = Sale.deleteOne;
  const originalExpenseDelete = Expense.deleteOne;
  const saleId = '0123456789abcdef01234567';
  const expenseId = 'abcdef0123456789abcdef01';
  let saleFilter;
  let expenseFilter;
  Sale.deleteOne = async (filter) => {
    saleFilter = filter;
    return { deletedCount: 1 };
  };
  Expense.deleteOne = async (filter) => {
    expenseFilter = filter;
    return { deletedCount: 1 };
  };

  try {
    const tokenPair = await generateTokenPair({
      _id: 'test-user-id',
      email: 'account@example.com',
    });
    const headers = { authorization: `Bearer ${tokenPair.accessToken}` };
    const [saleResponse, expenseResponse] = await Promise.all([
      fetch(`${baseUrl}/api/v1/sales/${saleId}`, {
        method: 'DELETE',
        headers,
      }),
      fetch(`${baseUrl}/api/v1/expenses/${expenseId}`, {
        method: 'DELETE',
        headers,
      }),
    ]);

    assert.equal(saleResponse.status, 204);
    assert.equal(expenseResponse.status, 204);
    assert.deepEqual(saleFilter, {
      _id: saleId,
      ownerEmail: 'account@example.com',
    });
    assert.deepEqual(expenseFilter, {
      _id: expenseId,
      ownerEmail: 'account@example.com',
    });
  } finally {
    Sale.deleteOne = originalSaleDelete;
    Expense.deleteOne = originalExpenseDelete;
  }
});

test('refresh endpoint requires the HttpOnly refresh cookie', async () => {
  const response = await fetch(`${baseUrl}/api/v1/auth/refresh`, {
    method: 'POST',
    headers: { origin: 'http://localhost:5173' },
  });
  const body = await response.json();

  assert.equal(response.status, 401);
  assert.equal(body.error.message, 'Refresh token is required.');
});

test('logout clears the refresh cookie when no session exists', async () => {
  const response = await fetch(`${baseUrl}/api/v1/auth/logout`, {
    method: 'POST',
    headers: { origin: 'http://localhost:5173' },
  });

  assert.equal(response.status, 204);
  assert.match(response.headers.get('set-cookie'), /HttpOnly/i);
  assert.match(response.headers.get('set-cookie'), /Path=\/api\/v1\/auth/i);
});
