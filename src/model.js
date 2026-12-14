import Papa from 'papaparse';

export const labels = {
  REFERENCE_REQUIRED: 'Referência ausente',
  DESTINATION_REQUIRED: 'Destino ausente',
  INVALID_UNITS: 'Quantidade inválida',
  DUPLICATE_REFERENCE: 'Referência duplicada',
};

function readUnits(value) {
  const units = Number(value);
  return /^[+-]?\d+$/.test(value.trim()) && units >= -2147483648 && units <= 2147483647 ? units : null;
}

export function parseCsv(source, text) {
  const { data, errors } = Papa.parse(text, { skipEmptyLines: 'greedy' });
  const [header, ...records] = data;
  if (errors.length || !header || header.map(cell => cell.trim()).join(',') !== 'reference,destination,units') {
    throw new Error('Use um CSV com o cabeçalho reference,destination,units.');
  }
  if (!records.length || records.length > 250) throw new Error('O CSV deve ter entre 1 e 250 registros.');
  if (source.length > 120) throw new Error('O nome do arquivo pode ter até 120 caracteres.');

  const rows = records.map(([reference, destination, units], index) => {
    if (records[index].length !== 3 || reference.length > 60 || destination.length > 100) {
      throw new Error(`Registro ${index + 1}: confira as três colunas e os limites de referência (60) e destino (100).`);
    }
    return { reference, destination, units: readUnits(units) };
  });
  return { source, rows };
}

export function simulateImport(input, id, createdAt = new Date().toISOString()) {
  const acceptedReferences = new Set();
  const rows = input.rows.map((record, index) => {
    const reference = record.reference?.trim() || null;
    const destination = record.destination?.trim() || null;
    const key = reference?.toUpperCase();
    let errorCode = null;
    if (!reference) errorCode = 'REFERENCE_REQUIRED';
    else if (!destination) errorCode = 'DESTINATION_REQUIRED';
    else if (record.units === null || record.units < 1) errorCode = 'INVALID_UNITS';
    else if (acceptedReferences.has(key)) errorCode = 'DUPLICATE_REFERENCE';
    else acceptedReferences.add(key);
    return { line: index + 1, reference, destination, units: record.units, errorCode };
  });
  const total = rows.length;
  const accepted = acceptedReferences.size;
  return { batch: { id, source: input.source, createdAt, total, accepted, rejected: total - accepted }, rows };
}
