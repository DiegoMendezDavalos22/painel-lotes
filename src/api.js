import { simulateImport } from './model.js';

export const live = import.meta.env.DEV && import.meta.env.VITE_USE_API === 'true';
const demos = [
  simulateImport({
    source: 'remessas-campinas.csv',
    rows: [
      { reference: 'REM-101', destination: 'Campinas', units: 12 },
      { reference: 'REM-102', destination: 'Hortolândia', units: 4 },
      { reference: 'rem-101', destination: 'Paulínia', units: 2 },
      { reference: 'REM-103', destination: 'Campinas', units: 0 },
      { reference: 'REM-104', destination: 'Sumaré', units: 8 },
      { reference: 'REM-105', destination: 'Paulínia', units: 6 },
    ],
  }, 2, '2026-12-14T11:30:00Z'),
  simulateImport({
    source: 'remessas-hortolandia.csv',
    rows: [
      { reference: 'REM-099', destination: 'Hortolândia', units: 18 },
      { reference: 'REM-100', destination: 'Sumaré', units: 7 },
    ],
  }, 1, '2026-12-13T15:00:00Z'),
];
const imported = new Map();

async function request(path, options) {
  const response = await fetch(`/api/batches${path}`, options);
  if (!response.ok) {
    const body = await response.json().catch(() => null);
    throw new Error(body?.detail || `A API respondeu com código ${response.status}.`);
  }
  return response.json();
}

export async function listBatches(before) {
  const params = new URLSearchParams({ limit: '8' });
  if (before !== undefined) params.set('before', before);
  if (live) return request(`?${params}`);
  const items = demos.map(item => item.batch).filter(batch => before === undefined || batch.id < before);
  const page = items.slice(0, 8);
  return { items: page, nextBefore: items.length > page.length ? page.at(-1).id : null };
}

export async function getBatch(id) {
  if (live) return request(`/${id}`);
  return demos.find(item => item.batch.id === id);
}

export async function createBatch(input, key) {
  if (live) {
    return request('', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Idempotency-Key': key },
      body: JSON.stringify(input),
    });
  }
  if (imported.has(key)) return imported.get(key);
  const detail = simulateImport(input, demos[0].batch.id + 1);
  demos.unshift(detail);
  imported.set(key, detail);
  return detail;
}
