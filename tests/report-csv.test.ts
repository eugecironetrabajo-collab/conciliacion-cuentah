import assert from 'node:assert/strict'
import test from 'node:test'
import { movementsToReportCsv, REPORT_CSV_HEADERS } from '../src/report-csv.js'
import type { Movement } from '../src/types.js'

const baseMovement = (overrides: Partial<Movement> = {}): Movement => ({
  id: 1,
  origin: 'BANCO',
  status: 'PENDIENTE',
  date: '2025-01-15',
  processDate: '2025-01-16',
  receipt: 'RC1',
  sector: '41110100',
  orderNo: 'ORD1',
  ref1: 'REF1',
  ref2: 'REF2',
  debitCents: 10050,
  creditCents: 0,
  notes: 'Detalle banco',
  assignee: 'Ana',
  dealer: '1337',
  pairId: null,
  reconciliationId: null,
  isAdjustment: false,
  ...overrides,
})

test('report CSV headers include terminal and account columns', () => {
  assert.ok(REPORT_CSV_HEADERS.includes('Código terminal'))
  assert.ok(REPORT_CSV_HEADERS.includes('Terminal'))
  assert.ok(REPORT_CSV_HEADERS.includes('Cta. pers.'))
  assert.ok(REPORT_CSV_HEADERS.includes('Conciliación'))
})

test('movementsToReportCsv includes dealer, terminal label and sector for BANCO', () => {
  const csv = movementsToReportCsv([baseMovement()])
  assert.match(csv, /1337/)
  assert.match(csv, /1337 · Peugeot Pergamino/)
  assert.match(csv, /41110100/)
  assert.match(csv, /100\.50/)
  assert.match(csv, /Detalle banco/)
})

test('movementsToReportCsv includes libro account ending label', () => {
  const csv = movementsToReportCsv([
    baseMovement({
      origin: 'LIBRO',
      dealer: '1337',
      sector: '570001001001',
      notes: 'Apunte libro',
      receipt: '',
      orderNo: 'DOC1',
    }),
  ])
  assert.match(csv, /001001 · Peugeot Pergamino/)
  assert.match(csv, /570001001001/)
})

test('movementsToReportCsv includes reconciliation id when conciliado', () => {
  const csv = movementsToReportCsv([
    baseMovement({ status: 'CONCILIADO', reconciliationId: 56 }),
  ])
  const lines = csv.trim().split('\n')
  assert.equal(lines.length, 2)
  assert.match(lines[1]!, /;"56";/)
})
