import { movementLabel } from './terminals.js'
import type { Movement } from './types.js'

export const REPORT_CSV_HEADERS = [
  'Fecha',
  'Origen',
  'Estado',
  'Código terminal',
  'Terminal',
  'Cta. pers.',
  'Comprobante',
  'Orden',
  'Ref. 1',
  'Ref. 2',
  'Débito',
  'Crédito',
  'Observaciones',
  'Conciliación',
  'Responsable',
] as const

const csvCell = (value: unknown) => `"${String(value ?? '').replaceAll('"', '""')}"`

const reportRow = (row: Movement) => [
  row.date,
  row.origin,
  row.status,
  row.dealer,
  movementLabel(row.origin, row.dealer, row.sector),
  row.sector,
  row.receipt,
  row.orderNo,
  row.ref1,
  row.ref2,
  (row.debitCents / 100).toFixed(2),
  (row.creditCents / 100).toFixed(2),
  row.notes,
  row.reconciliationId ?? '',
  row.assignee,
].map(csvCell).join(';')

export function movementsToReportCsv(rows: Movement[]) {
  const body = rows.map(reportRow).join('\n')
  return `\uFEFF${REPORT_CSV_HEADERS.join(';')}\n${body}`
}
