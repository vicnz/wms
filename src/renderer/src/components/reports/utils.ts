import { CollectionRecords, TypedPocketBase } from '@lib/db.types'

export type ReportType = 'quarterly' | 'monthly' | 'year'

export function numberOrZero(value: unknown) {
  const number = Number(value)
  return Number.isFinite(number) ? number : 0
}

export function computeKpis(bills: Array<CollectionRecords['bills_per_month']>, accounts: number) {
  const totals = bills.reduce(
    (result, bill) => {
      result.collected += numberOrZero(bill.total_paid)
      result.outstanding += numberOrZero(bill.remaining)
      return result
    },
    { collected: 0, outstanding: 0 }
  )

  const billed = totals.collected + totals.outstanding

  return {
    accounts,
    billed,
    collected: totals.collected,
    outstanding: totals.outstanding,
    collectionRate: billed === 0 ? 0 : (totals.collected / billed) * 100,
    outstandingRate: billed === 0 ? 0 : (totals.outstanding / billed) * 100,
    averageCollectionPerAccount: accounts === 0 ? 0 : totals.collected / accounts
  }
}

export interface MonthlyBillingKpi {
  id: string
  year: string // "YYYY", e.g. "2026"
  month: string // "MM", e.g. "01".."12"
  total_bills: number
  total_billed: number
  total_collected: number
  outstanding_balance: number
  overdue_bills_count?: number
  collection_rate_pct: number
  billed_delta?: number | null
  collected_delta?: number | null
  collection_rate_delta_pts?: number | null
}

export interface ComputedKpiSummary {
  label: string
  totalBills: number
  totalBilled: number
  totalCollected: number
  outstandingBalance: number
  overdueBillsCount: number
  collectionRatePct: number
  billedDelta: number | null
  collectedDelta: number | null
  collectionRateDeltaPts: number | null
}

export type PeriodFilterMode = 'all' | 'quarter' | 'month'

export function formatYearMonth(year: string | number, month: string | number): string {
  return `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}`
}

export function getQuarterKey(year: string | number, month: string | number): string {
  const quarter = Math.floor((Number(month) - 1) / 3) + 1
  return `${String(year).padStart(4, '0')}-Q${quarter}`
}

export function compareYearMonth(
  a: Pick<MonthlyBillingKpi, 'year' | 'month'>,
  b: Pick<MonthlyBillingKpi, 'year' | 'month'>
): number {
  return formatYearMonth(a.year, a.month).localeCompare(formatYearMonth(b.year, b.month))
}
function round2(n: number): number {
  return Math.round(n * 100) / 100
}

export function aggregateRows(rows: MonthlyBillingKpi[], label: string): ComputedKpiSummary {
  const totalBills = rows.reduce((sum, r) => sum + Number(r.total_bills || 0), 0)
  const totalBilled = round2(rows.reduce((sum, r) => sum + Number(r.total_billed || 0), 0))
  const totalCollected = round2(rows.reduce((sum, r) => sum + Number(r.total_collected || 0), 0))
  const outstandingBalance = round2(
    rows.reduce((sum, r) => sum + Number(r.outstanding_balance || 0), 0)
  )
  const overdueBillsCount = rows.reduce((sum, r) => sum + Number(r.overdue_bills_count || 0), 0)
  const collectionRatePct = totalBilled > 0 ? round2((totalCollected * 100) / totalBilled) : 0

  return {
    label,
    totalBills,
    totalBilled,
    totalCollected,
    outstandingBalance,
    overdueBillsCount,
    collectionRatePct,
    billedDelta: null,
    collectedDelta: null,
    collectionRateDeltaPts: null
  }
}

function attachDelta(
  current: ComputedKpiSummary,
  previous: ComputedKpiSummary | null
): ComputedKpiSummary {
  if (!previous) return current

  return {
    ...current,
    billedDelta: round2(current.totalBilled - previous.totalBilled),
    collectedDelta: round2(current.totalCollected - previous.totalCollected),
    collectionRateDeltaPts: round2(current.collectionRatePct - previous.collectionRatePct)
  }
}

/**
 * Filters and aggregates KPIs by:
 * - mode: "all" -> overall summary across all rows
 * - mode: "month" -> selectedValue as "YYYY-MM" (e.g. "2026-11") vs previous month
 * - mode: "quarter" -> selectedValue as "YYYY-Q#" (e.g. "2026-Q4") vs previous quarter
 */
export function computeFilteredKpi(
  monthlyRows: MonthlyBillingKpi[],
  mode: PeriodFilterMode,
  selectedValue?: string
): ComputedKpiSummary {
  const sortedAsc = [...monthlyRows].sort(compareYearMonth)

  if (mode === 'all' || !selectedValue) {
    return aggregateRows(sortedAsc, 'All Periods')
  }

  if (mode === 'month') {
    const idx = sortedAsc.findIndex((r) => formatYearMonth(r.year, r.month) === selectedValue)
    if (idx === -1) return aggregateRows([], selectedValue)

    const current = aggregateRows([sortedAsc[idx]], selectedValue)
    const prevRow = idx > 0 ? sortedAsc[idx - 1] : null
    const prev = prevRow
      ? aggregateRows([prevRow], formatYearMonth(prevRow.year, prevRow.month))
      : null

    return attachDelta(current, prev)
  }

  // mode === "quarter" (e.g. "2026-Q4")
  const quarters = Array.from(new Set(sortedAsc.map((r) => getQuarterKey(r.year, r.month))))
  const qIdx = quarters.indexOf(selectedValue)
  if (qIdx === -1) return aggregateRows([], selectedValue)

  const currentRows = sortedAsc.filter((r) => getQuarterKey(r.year, r.month) === selectedValue)
  const current = aggregateRows(currentRows, selectedValue)

  const prevQuarter = qIdx > 0 ? quarters[qIdx - 1] : null
  const prevRows = prevQuarter
    ? sortedAsc.filter((r) => getQuarterKey(r.year, r.month) === prevQuarter)
    : []
  const prev = prevQuarter ? aggregateRows(prevRows, prevQuarter) : null

  return attachDelta(current, prev)
}

interface MonthBounds {
  start: string
  end: string
}

function getMonthBounds(year: number | string, month: number | string): MonthBounds {
  const yearNum = Number(year)
  const monthNum = Number(month)

  const yyyy = String(yearNum)
  const mm = String(monthNum).padStart(2, '0')
  const start = `${yyyy}-${mm}-01 00:00:00.000Z`

  const lastDayDate = new Date(Date.UTC(yearNum, monthNum, 0))
  const dd = String(lastDayDate.getUTCDate()).padStart(2, '0')
  const end = `${yyyy}-${mm}-${dd} 23:59:59.999Z`

  return { start, end }
}

export function buildYearMonthsFilter(
  pb: TypedPocketBase,
  fieldName: string,
  year: number | string,
  months?: Array<number | string | null | undefined>
): string {
  const yyyy = String(Number(year))
  const validMonths = Array.isArray(months)
    ? months.filter((m): m is number | string => m !== undefined && m !== null && m !== '')
    : []

  // No months provided -> whole year
  if (validMonths.length === 0) {
    return pb.filter(`${fieldName} >= {:start} && ${fieldName} <= {:end}`, {
      start: `${yyyy}-01-01 00:00:00.000Z`,
      end: `${yyyy}-12-31 23:59:59.999Z`
    })
  }

  // Deduplicate and sort so the filter expression is clean and predictable
  const uniqueMonths = [...new Set(validMonths.map(Number))].sort((a, b) => a - b)

  const clauses: string[] = []
  const params: Record<string, string> = {}

  uniqueMonths.forEach((month, idx) => {
    const startKey = `start_${idx}`
    const endKey = `end_${idx}`
    const { start, end } = getMonthBounds(year, month)

    clauses.push(`(${fieldName} >= {:${startKey}} && ${fieldName} <= {:${endKey}})`)
    params[startKey] = start
    params[endKey] = end
  })

  return pb.filter(`(${clauses.join(' || ')})`, params)
}
