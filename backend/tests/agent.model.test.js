import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Agent } from '../models/agent.model.js';

const journeyRecord = {
  id: 'record-1',
  journeyDate: '2026-12-18',
  pnr: 'DEMO-PNR-101',
  from: 'Mumbai Central',
  to: 'Ahmedabad Junction',
  passengerCount: 2,
  quota: 'Tatkal',
  farePrice: 1800,
  totalAmount: 2200,
  paymentReceived: 1000,
  remainingDues: 1200,
  profit: 400,
  paymentMethod: 'UPI',
  paymentStatus: 'remaining',
};

test('validates agent contacts and embedded journey records', async () => {
  const agent = new Agent({
    ownerEmail: '  KISHAN@EXAMPLE.COM ',
    name: '  Aarav Sharma  ',
    phone: ' +91 00000 10001 ',
    records: [journeyRecord],
  });

  await agent.validate();

  assert.equal(agent.ownerEmail, 'kishan@example.com');
  assert.equal(agent.name, 'Aarav Sharma');
  assert.equal(agent.phone, '+91 00000 10001');
  assert.equal(agent.records[0].id, 'record-1');
  assert.equal(agent.records[0]._id, undefined);
});

test('defaults agent journey records to an empty list', async () => {
  const agent = new Agent({
    ownerEmail: 'user@example.com',
    name: 'Meera Iyer',
    phone: '+91 00000 10002',
  });

  await agent.validate();

  assert.deepEqual(agent.records, []);
});

test('rejects invalid journey values and unknown fields', async () => {
  const agent = new Agent({
    ownerEmail: 'user@example.com',
    name: 'Aarav Sharma',
    phone: '+91 00000 10001',
    records: [{
      ...journeyRecord,
      passengerCount: 0,
      quota: 'Unknown',
      paymentStatus: 'advance',
    }],
  });

  await assert.rejects(agent.validate(), (error) => {
    assert.ok(error.errors['records.0.passengerCount']);
    assert.ok(error.errors['records.0.quota']);
    assert.ok(error.errors['records.0.paymentStatus']);
    return true;
  });

  assert.throws(
    () => new Agent({
      ownerEmail: 'user@example.com',
      name: 'Aarav Sharma',
      phone: '+91 00000 10001',
      unexpected: true,
    }),
    /unexpected/,
  );
});

test('requires an indexed owner email', async () => {
  const agent = new Agent({ name: 'Aarav Sharma', phone: '+91 00000 10001' });

  await assert.rejects(agent.validate(), (error) => {
    assert.ok(error.errors.ownerEmail);
    return true;
  });
  assert.equal(Agent.schema.path('ownerEmail').options.index, true);
});
