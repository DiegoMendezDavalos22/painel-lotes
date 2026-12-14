import assert from 'node:assert/strict';
import test from 'node:test';
import { parseCsv, simulateImport } from './model.js';

test('reads quoted CSV and flags invalid units and duplicate references', () => {
  const input = parseCsv('remessas.csv', 'reference,destination,units\nA,"Campinas, SP",2\na,Paulínia,3\nB,Sumaré,2.5');
  const result = simulateImport(input, 1);
  assert.equal(result.rows[0].destination, 'Campinas, SP');
  assert.deepEqual(result.rows.map(row => row.errorCode), [null, 'DUPLICATE_REFERENCE', 'INVALID_UNITS']);
  assert.equal(result.batch.rejected, 2);
});

test('rejects malformed CSV and missing columns', () => {
  assert.throws(() => parseCsv('bad.csv', 'reference,destination,units\nA,"Campinas,2'));
  assert.throws(() => parseCsv('bad.csv', 'reference,destination,units\nA,Campinas'));
});
