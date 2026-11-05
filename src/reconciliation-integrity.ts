import type { Movement } from './types.js'

export const reconciliationItemDocId = (reconciliationId: number, movementId: number) =>
  `${reconciliationId}_${movementId}`

/** Movement conciliado en documento pero sin fila en reconciliation_items. */
export function findOrphanReconciledMovements(
  movements: Movement[],
  itemDocIds: Set<string>,
): Movement[] {
  return movements.filter((row) => {
    if (row.status !== 'CONCILIADO' || row.isAdjustment) return false
    const recId = row.reconciliationId ?? row.pairId
    if (recId === null || recId === undefined || !Number.isFinite(recId) || recId <= 0) return false
    return !itemDocIds.has(reconciliationItemDocId(recId, row.id))
  })
}
