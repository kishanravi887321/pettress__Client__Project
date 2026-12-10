import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Agent } from '../models/agent.model.js';
import { Sale } from '../models/sale.model.js';
import {
  createAgent,
  listAgents,
} from '../services/agent.service.js';
import {
  createCommerceRecord,
  listCommerceRecords,
} from '../services/commerce.service.js';
import { MemoryCache, appCache } from '../utils/memoryCache.js';

test('MemoryCache logs CACHE MISS, CACHE HIT with latency, and invalidation', async () => {
  const logs = [];
  const cache = new MemoryCache({
    maxEntries: 5,
    ttlMs: 60_000,
    log: true,
    logger: (msg) => logs.push(msg),
  });

  let dbCalls = 0;
  const first = await cache.getOrSet('agents:u@example.com:list', async () => {
    dbCalls += 1;
    return [{ id: '1', name: 'Aarav' }];
  });
  const second = await cache.getOrSet('agents:u@example.com:list', async () => {
    dbCalls += 1;
    return [{ id: '1', name: 'Aarav' }];
  });

  assert.equal(dbCalls, 1);
  assert.deepEqual(first, second);
  assert.match(logs[0], /^\[CACHE MISS\] agents:u@example\.com:list \| latency=\d+\.\d{3}ms/);
  assert.match(logs[1], /^\[CACHE HIT\] agents:u@example\.com:list \| latency=\d+\.\d{3}ms/);

  // Returned clones must not mutate cached copy
  first[0].name = 'Mutated';
  const third = await cache.getOrSet('agents:u@example.com:list', async () => []);
  assert.equal(third[0].name, 'Aarav');

  const cleared = cache.invalidatePrefix('agents:u@example.com:');
  assert.equal(cleared, 1);
  assert.match(logs[3], /^\[CACHE INVALIDATE\] agents:u@example\.com:\* \| cleared=1/);
});

test('MemoryCache coalesces concurrent requests and evicts LRU entries', async () => {
  const cache = new MemoryCache({ maxEntries: 2, ttlMs: 60_000, log: false });
  let loaderRuns = 0;

  const [a, b] = await Promise.all([
    cache.getOrSet('k1', async () => {
      loaderRuns += 1;
      await new Promise((r) => setTimeout(r, 10));
      return { ok: true };
    }),
    cache.getOrSet('k1', async () => {
      loaderRuns += 1;
      return { ok: true };
    }),
  ]);

  assert.equal(loaderRuns, 1);
  assert.deepEqual(a, { ok: true });
  assert.deepEqual(b, { ok: true });

  await cache.getOrSet('k2', async () => ({ v: 2 }));
  // Touch k1 so k2 becomes least-recently-used
  await cache.getOrSet('k1', async () => ({ ok: false }));
  await cache.getOrSet('k3', async () => ({ v: 3 }));

  assert.equal(cache.get('k2'), undefined);
  assert.deepEqual(cache.get('k1'), { ok: true });
  assert.deepEqual(cache.get('k3'), { v: 3 });
});

test('MemoryCache expires entries after TTL', async () => {
  const cache = new MemoryCache({ maxEntries: 5, ttlMs: 15, log: false });
  let runs = 0;

  await cache.getOrSet('ttl-key', async () => {
    runs += 1;
    return 'v1';
  });
  await new Promise((r) => setTimeout(r, 30));
  const value = await cache.getOrSet('ttl-key', async () => {
    runs += 1;
    return 'v2';
  });

  assert.equal(runs, 2);
  assert.equal(value, 'v2');
});

test('agent and commerce services serve from RAM cache and invalidate on write', async () => {
  appCache.clear();
  const owner = 'cache-test@example.com';
  const originalAgentFind = Agent.find;
  const originalAgentSave = Agent.prototype.save;
  const originalSaleFind = Sale.find;
  const originalSaleSave = Sale.prototype.save;

  let agentDbReads = 0;
  let saleDbReads = 0;

  Agent.find = () => ({
    sort() {
      return this;
    },
    select() {
      return this;
    },
    async lean() {
      agentDbReads += 1;
      return [];
    },
  });
  Agent.prototype.save = async function saveMock() {
    return this;
  };

  Sale.find = () => ({
    sort() {
      return this;
    },
    select() {
      return this;
    },
    async lean() {
      saleDbReads += 1;
      return [];
    },
  });
  Sale.prototype.save = async function saveSaleMock() {
    return this;
  };

  try {
    await listAgents(owner);
    await listAgents(owner);
    assert.equal(agentDbReads, 1);

    await createAgent(owner, { name: 'Rohan', phone: '+91 98765 43210' });
    await listAgents(owner);
    assert.equal(agentDbReads, 2);

    await listCommerceRecords('sale', owner);
    await listCommerceRecords('sale', owner);
    assert.equal(saleDbReads, 1);

    await createCommerceRecord('sale', owner, {
      category: 'software',
      customerName: 'Priya',
      customerPhone: '+91 98765 43211',
      date: '2026-12-10',
      actualAmount: 500,
      costAmount: 400,
      paidAmount: 400,
      name: 'License',
    });
    await listCommerceRecords('sale', owner);
    assert.equal(saleDbReads, 2);
  } finally {
    Agent.find = originalAgentFind;
    Agent.prototype.save = originalAgentSave;
    Sale.find = originalSaleFind;
    Sale.prototype.save = originalSaleSave;
    appCache.clear();
  }
});
