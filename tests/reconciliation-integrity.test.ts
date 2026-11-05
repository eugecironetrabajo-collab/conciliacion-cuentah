import assert from 'node:assert/strict'
import Database from 'better-sqlite3'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import {
  findOrphanReconciledMovements,
  reconciliationItemDocId,
} from '../src/reconciliation-integrity.js'
import type { Movement } from '../src/types.js'

const movement = (overrides: Partial<Movement> & Pick<Movement, 'id'>): Movement => ({
  origin: 'BANCO',
  status: 'CONCILIADO',
  date: '2026-10-15',
  processDate: '2026-11-05',
  receipt: 'DA',
  sector: '41110100',
  orderNo: '1',
  ref1: '',
  ref2: '',
  debitCents: 32212983,
  creditCents: 0,
  notes: 'test',
  assignee: '',
  dealer: '1337',
  pairId: 56,
  reconciliationId: 56,
  isAdjustment: false,
  ...overrides,
})

test('findOrphanReconciledMovements detects missing reconciliation_items link', () => {
  const items = new Set([reconciliationItemDocId(56, 999)])
  const orphans = findOrphanReconciledMovements([movement({ id: 904 }), movement({ id: 999 })], items)
  assert.deepEqual(orphans.map((row) => row.id), [904])
})

test('repairOrphanReconciledMovements clears stale reconciliation fields', async () => {
  process.env.DB_PATH = join(mkdtempSync(join(tmpdir(), 'cuenta-h-')), 'conciliacion.db')
  const db = await import('../src/db.js')
  db.insertMovements([
    { origin: 'BANCO', date: '2026-07-31', debitCents: 32212983, notes: 'banco', dealer: '1337' },
    { origin: 'LIBRO', date: '2026-10-20', creditCents: 32212983, notes: 'libro', sector: '211112002001', dealer: '2001' },
  ])
  const pending = db.listMovements({ status: 'PENDIENTE' })
  const bank = pending.find((row) => row.origin === 'BANCO')
  const book = pending.find((row) => row.origin === 'LIBRO')
  if (!bank || !book) throw new Error('fixture movements missing')
  db.confirmReconciliation([bank.id, book.id], undefined, 'MANUAL')
  const sqlite = new Database(process.env.DB_PATH!)
  sqlite.prepare('DELETE FROM reconciliation_items WHERE movement_id = ?').run(bank.id)
  sqlite.close()
  assert.equal(db.listOrphanReconciledMovements().length, 1)
  const result = db.repairOrphanReconciledMovements()
  assert.equal(result.repaired, 1)
  const row = db.listMovements({}).find((m) => m.id === bank.id)
  assert.equal(row?.status, 'PENDIENTE')
  assert.equal(row?.reconciliationId, null)
})
