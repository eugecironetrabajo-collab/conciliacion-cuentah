import assert from 'node:assert/strict'
import test from 'node:test'
import { reportListFilters, resolveReportStatus } from '../src/report-filters.js'

test('resolveReportStatus defaults to pendientes y conciliados', () => {
  assert.equal(resolveReportStatus(), 'PENDIENTE,CONCILIADO')
  assert.equal(resolveReportStatus(''), 'PENDIENTE,CONCILIADO')
})

test('resolveReportStatus adds ELIMINADO when incluirEliminados', () => {
  assert.equal(resolveReportStatus(undefined, true), 'PENDIENTE,CONCILIADO,ELIMINADO')
  assert.equal(resolveReportStatus('', '1'), 'PENDIENTE,CONCILIADO,ELIMINADO')
  assert.equal(resolveReportStatus('CONCILIADO', 'true'), 'CONCILIADO,ELIMINADO')
})

test('resolveReportStatus keeps ELIMINADO-only selection', () => {
  assert.equal(resolveReportStatus('ELIMINADO'), 'ELIMINADO')
  assert.equal(resolveReportStatus('ELIMINADO', true), 'ELIMINADO')
})

test('reportListFilters maps query params', () => {
  assert.deepEqual(reportListFilters({}), {
    status: 'PENDIENTE,CONCILIADO',
    origin: undefined,
    from: undefined,
    to: undefined,
  })
  assert.deepEqual(reportListFilters({
    estado: 'PENDIENTE',
    origen: 'BANCO',
    desde: '2025-01-01',
    hasta: '2025-01-31',
    incluirEliminados: '1',
  }), {
    status: 'PENDIENTE,ELIMINADO',
    origin: 'BANCO',
    from: '2025-01-01',
    to: '2025-01-31',
  })
})
