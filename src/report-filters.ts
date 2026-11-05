import type { MovementListFilters } from './movement-filters.js'

const str = (value: unknown) => (typeof value === 'string' ? value : undefined)

const truthyFlag = (value: unknown) =>
  value === true || value === '1' || value === 'true' || value === 'on'

const ACTIVE_DEFAULT = 'PENDIENTE,CONCILIADO'

const normalizeEstado = (estado?: string) => {
  const raw = estado?.trim()
  return raw ? raw : undefined
}

/** Report export status filter: active movements by default; optional ELIMINADO. */
export function resolveReportStatus(estado?: string, incluirEliminados?: unknown) {
  const includeDeleted = truthyFlag(incluirEliminados)
  const normalized = normalizeEstado(estado)

  if (normalized === 'ELIMINADO') return 'ELIMINADO'

  let status = normalized ?? ACTIVE_DEFAULT
  if (includeDeleted && !status.split(',').map((s) => s.trim()).includes('ELIMINADO')) {
    status = `${status},ELIMINADO`
  }
  return status
}

export type ReportListFilters = Pick<MovementListFilters, 'status' | 'origin' | 'from' | 'to'>

export function reportListFilters(query: Record<string, unknown>): ReportListFilters {
  return {
    status: resolveReportStatus(str(query.estado), query.incluirEliminados),
    origin: str(query.origen),
    from: str(query.desde),
    to: str(query.hasta),
  }
}
