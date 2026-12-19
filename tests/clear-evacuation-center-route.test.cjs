const { test } = require('node:test');
const assert = require('node:assert/strict');
const express = require('express');
const { householdStore } = require('./helpers/householdStore.cjs');
const store = householdStore();

require.cache[require.resolve('../dist/config/firebaseAdmin')] = { exports: { db: store.db } };
require.cache[require.resolve('../dist/middleware/auth')] = {
  exports: {
    requireAuth(req, _res, next) {
      req.user = { uid: req.get('X-Test-User') || 'admin', role: 'LGU_ADMIN', barangayId: null };
      next();
    },
    requireOfficial(_req, _res, next) { next(); },
  },
};
const { recordAttendance } = require('../dist/services/evacuationAttendance');
const { readCenterOccupancies } = require('../dist/services/evacuationOccupancy');
const { cachedFirestoreRead } = require('../dist/services/firestoreReadCache');
const app = express();
app.use(express.json());
app.use('/evacuation-centers', require('../dist/routes/evacuationCenters').default);

test('clear HTTP flow enforces profile permissions and confirmation, refreshes cached occupancy and audit data, and preserves history', async () => {
  store.records.set('users/admin', { role: 'LGU_ADMIN', name: 'Administrator' });
  store.records.set('users/foreign-bo', { role: 'BARANGAY_OFFICIAL', barangayId: 'borol_1st' });
  store.records.set('barangays/borol_1st', { name: 'Borol 1st' });
  for (const id of ['center', 'other']) store.records.set('evacuationCenters/' + id, {
    name: id, barangayId: 'wawa', occupied: 0, currentOccupancy: 0, occupancyCount: 0, capacity: 100, status: 'OPEN',
  });
  await recordAttendance(store.db, 'admin', 'center', { id: 'arrival', householdId: 'H-DELACRUZ', memberIds: ['manual-maria', 'manual-ana'] });
  await recordAttendance(store.db, 'admin', 'other', { id: 'elsewhere', householdId: 'H-DELACRUZ', memberIds: ['head'] });
  const otherBefore = JSON.stringify(store.records.get('evacuationRecords/elsewhere'));
  const householdBefore = JSON.stringify(store.household);
  const audits = () => [...store.records.values()].filter(row => row.action === 'evacuation_center_clear').length;
  const cachedAudits = () => cachedFirestoreRead('auditLogs:clear-route-test', async () => audits(), 60_000);
  assert.equal((await readCenterOccupancies(store.db)).find(row => row.id === 'center').confirmed, 2);
  assert.equal(await cachedAudits(), 0);
  const server = await new Promise(resolve => { const running = app.listen(0, '127.0.0.1', () => resolve(running)); });
  const url = 'http://127.0.0.1:' + server.address().port + '/evacuation-centers/center';
  try {
    for (const uid of ['maria', 'foreign-bo']) {
      assert.equal((await fetch(url + '/attendance/clear', { headers: { 'X-Test-User': uid } })).status, 403);
    }
    const response = await fetch(url + '/attendance/clear');
    assert.equal(response.status, 200);
    assert.equal(response.headers.get('cache-control'), 'no-store');
    const { data: preview } = await response.json();
    assert.equal(preview.householdCount, 1);
    assert.equal(preview.memberCount, 2);
    const post = confirmation => fetch(url + '/attendance/clear', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ confirmation }),
    });
    assert.equal((await post()).status, 400);
    const success = await post(preview.confirmation);
    assert.equal(success.status, 200);
    assert.deepEqual((await success.json()).data, { status: 'checked_out', checkedOutCount: 2, householdCount: 1 });
    const refreshed = await readCenterOccupancies(store.db);
    assert.equal(refreshed.find(row => row.id === 'center').confirmed, 0);
    assert.equal(refreshed.find(row => row.id === 'other').confirmed, 1);
    assert.equal(await cachedAudits(), 1);
    const { data: summary } = await (await fetch(url + '/occupants?summary=1')).json();
    assert.equal(summary.occupancy.confirmed, 0);
    assert.equal(summary.records.length, 0);
    assert.equal(summary.checkoutHistory.length, 2);
    assert.equal(store.records.get('evacuationCenters/center').status, 'OPEN');
    assert.equal(JSON.stringify(store.household), householdBefore);
    assert.equal(JSON.stringify(store.records.get('evacuationRecords/elsewhere')), otherBefore);
    assert.equal((await (await post(preview.confirmation)).json()).data.status, 'already_processed');
    assert.equal(audits(), 1);
  } finally {
    await new Promise(resolve => server.close(resolve));
  }
});
