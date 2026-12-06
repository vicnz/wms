import { PageBreadcrumb } from '@/components/breadcrumb'
import Layout from '@/components/layouts/default'
import ProtectedRoute from '@/components/protected-route'
import { AppSidebar } from '@/components/sidebars/default'
import { Button } from '@/components/ui/button'
import { RefreshCcw, SheetIcon } from 'lucide-react'
import { useLoaderData, useNavigate } from 'react-router-dom'
import pb, { fetchOnce } from '@lib/db'
import { CollectionRecords } from '@lib/db.types'
import { getMonthsInQuarter } from '@lib/utils'
import { Empty, EmptyContent, EmptyTitle } from '@/components/ui/empty'
import { buildYearMonthsFilter, computeFilteredKpi, numberOrZero } from '@/components/reports/utils'
import { FilterComponent } from '@/components/reports/filter'
import { RenderReportViewer } from '@/components/reports/pdf-wrapper'
import { useAlertDialog } from '@/hooks/use-alert-dialog'
import { downloadJsonAsCsv } from '@lib/papaparse'
import { format } from 'date-fns'

type mode = 'quarterly' | 'monthly' | 'year'

export async function loader({ request }) {
  const url = new URL(request.url)
  const year = Number(url.searchParams.get('year')) ?? new Date(Date.now()).getFullYear()
  const mode = url.searchParams.get('mode') as mode | null
  const date = url.searchParams.get('date') ?? new Date(Date.now()).toISOString()
  //
  const month = Number(url.searchParams.get('month')) || undefined
  const quarter = Number(url.searchParams.get('quarter')) || undefined

  try {
    const client = pb.getInstance()
    const filter: string[] = []

    if (mode === 'monthly' && month !== null && month !== undefined) {
      filter.push(`month = '${month}'`)
    }
    if (mode === 'quarterly' && quarter !== null) {
      const quarterVal = getMonthsInQuarter(quarter || 1)
      const result = quarterVal.map((item) => `month = '${item}'`)
      filter.push(`(${result.join(' || ')})`)
    }

    const requests = [
      await fetchOnce(`bills_per_month:report`, () =>
        client.collection('bills_per_month').getFullList({
          filter: `year = '${year}' ${filter.length > 0 ? '&& ' + filter.join('&&') : ''}`,
          requestKey: `bills_per_month:report`,
          signal: request.signal
        })
      ),
      await fetchOnce(`concessioner_per_brgy:report`, () =>
        client.collection('concessioners_per_brgy').getFullList({
          requestKey: `concessioner_per_brgy:report`,
          signal: request.signal
        })
      ),
      await fetchOnce(`bills_monthly_range`, () =>
        client.collection('billing_kpi_monthly').getFullList({
          filter: `year = '${year}' ${filter.length > 0 ? '&& ' + filter.join('&&') : ''}`,
          requestKey: `bills_monthly_range`,
          signal: request.signal
        })
      ),
      await fetchOnce(`collected_receipts`, () =>
        client.collection('receipts').getFullList({
          filter: buildYearMonthsFilter(
            client,
            'created',
            year,
            (quarter ? getMonthsInQuarter(quarter) : [month]) ?? undefined
          ),
          requestKey: 'collected_receipts',
          signal: request.signal
        })
      )
    ]

    const values = await Promise.all(requests)

    const monthly = values[0] as unknown as Array<CollectionRecords['bills_per_month']>
    const accounts = values[1] as unknown as Array<CollectionRecords['concessioners_per_brgy']>
    const monthly_kpis = values[2] as any as unknown as Array<
      CollectionRecords['billing_kpi_monthly']
    >
    const receipts = values[3] as unknown as Array<CollectionRecords['receipts']>

    const total_accounts = accounts.reduce((sum, account) => sum + numberOrZero(account.total), 0)
    const total_current_year = monthly?.reduce(
      (data, item) => {
        data.balance += numberOrZero(item.remaining)
        data.accounted += numberOrZero(item.total_paid)
        return data
      },
      {
        balance: 0,
        accounted: 0
      }
    )

    let overall_kpi: any
    if (mode === 'monthly') {
      overall_kpi = computeFilteredKpi(monthly_kpis as any, 'month', `${year}-${month ?? 1}`)
    }
    if (mode === 'quarterly') {
      overall_kpi = computeFilteredKpi(monthly_kpis as any, 'quarter', `${year}-Q${quarter ?? 1}`)
    }
    if (mode === null) {
      overall_kpi = computeFilteredKpi(monthly_kpis as any, 'all')
    }

    return {
      meta: {
        year,
        month,
        mode,
        quarter,
        date
      },
      kpis: overall_kpi,
      monthly_bill: monthly,
      accounts: total_accounts,
      accounts_per: accounts,
      monthly_summary: total_current_year as { balance: number; accounted: number },
      receipts
    }
  } catch (error) {
    console.log(error)
    return undefined
  }
}

export type loaderData = Awaited<ReturnType<typeof loader>>

export default function Reports() {
  const navigate = useNavigate()
  const data = useLoaderData<typeof loader>()
  const { AlertDialogComponent, confirm } = useAlertDialog()

  async function exportRecords() {
    if (data?.receipts && data?.receipts.length > 0) {
      const confirmed = await confirm({
        title: 'Export',
        description: 'Export Payment records as CSV file?'
      })

      if (confirmed !== true) {
        return
      }

      const filtered = data.receipts?.map((item) => {
        return {
          id: item.id,
          period: format(new Date(item.created), 'yyyy-MM'),
          payor: item.payor ?? item.account,
          amount: item.subtotal ?? 0,
          method: item.method ?? 'N/A',
          bills: item.bills?.join(','),
          reference: item.transaction_ref ?? 'N/A',
          remarks: item.remarks ?? 'N/A'
        }
      })
      downloadJsonAsCsv(filtered, 'collection-records.csv')
    }
  }

  return (
    <>
      {AlertDialogComponent}
      <ProtectedRoute>
        <div className="h-screen w-screen grid place-items-center">
          <Layout
            Sidebar={<AppSidebar />}
            Header={
              <>
                <PageBreadcrumb
                  breadcrumb={[
                    { title: 'Dashboard', url: '/' },
                    { title: 'Reports', active: true }
                  ]}
                />
                <div className="flex-1"></div>
                <Button variant="outline" onClick={() => navigate(0)}>
                  <RefreshCcw />
                  <span>Reload</span>
                </Button>
                <Button
                  variant="outline"
                  onClick={() => exportRecords()}
                  disabled={!(data?.receipts && data?.receipts?.length > 0)}
                >
                  <SheetIcon />
                  <span>Export</span>
                </Button>
              </>
            }
          >
            <div className="px-6 py-4 space-y-2">
              <div className="grid grid-cols-1 md:grid-cols-[300px_1fr] gap-2">
                <div>
                  <FilterComponent data={data} />
                </div>
                <div className=" h-[calc(100svh-115px)]">
                  {!data ? (
                    <Empty className="border border-dashed">
                      <EmptyContent>
                        <EmptyTitle>No Data</EmptyTitle>
                      </EmptyContent>
                    </Empty>
                  ) : (
                    <RenderReportViewer
                      meta={{
                        type: data.meta.mode || 'year',
                        year: data.meta.year,
                        month: data.meta.month,
                        quarter: data.meta.quarter
                      }}

                      report={{
                        kpis: data.kpis,
                        accounts: data.accounts_per,
                        bills: data.monthly_bill,
                        receipts: data.receipts as any
                      }}
                    />
                  )}
                </div>
              </div>
            </div>
          </Layout>
        </div>
      </ProtectedRoute>
    </>
  )
}
