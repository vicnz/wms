import { CollectionRecords } from '@lib/db.types'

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
