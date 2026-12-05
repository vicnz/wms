import { useMemo } from 'react'
import { formatCompactPeso, getMonthName } from '@lib/utils'
import { CollectionRecords } from '@lib/db.types'
import { PDFViewer } from '@react-pdf/renderer'
import { DocumentContent, ReportData } from './document'
import { GroupedBarItem } from './bar-chart'
import { ReportType } from './utils'
import { format } from 'date-fns'

interface RenderReportViewerProps {
  meta: {
    year: number
    type: ReportType
    month?: number
    quarter?: number
  }
  report: {
    kpis?: Record<string, any>
    bills?: Array<CollectionRecords['bills_per_month']>
    accounts?: Array<CollectionRecords['concessioners_per_brgy']>
  }
}

export function RenderReportViewer(props: RenderReportViewerProps) {
  const { report, meta } = props

  const reportData = useMemo(() => {
    let title = 'General Report'

    if (meta.type === 'monthly') {
      const monthName = getMonthName(meta?.month || new Date(Date.now()).getMonth() + 1)
      title = `${monthName} - ${title}`
    }
    if (meta.type === 'quarterly') {
      title = `Q${meta.quarter ?? 1} - ${title}`
    }
    if (meta.type !== 'year') {
      title = `Y${meta.year} ${title}`
    }

    const account_pie_chart_data = !report.accounts
      ? undefined
      : report.accounts.map((item, idx) => ({
          color: baseColors[idx],
          label: item.district,
          value: item.total
        }))

    const billsBarChartData: GroupedBarItem[] = [
      { category: 'Balance', data: [] },
      { category: 'Collected', data: [] }
    ]
    let billsTableStructure: {
      head: Array<string>,
      body: Array<Array<string>>
    } = {
      body: [],
      head: []
    };

    if (report.bills) {
      billsTableStructure.head = ['year', 'month', 'balance', 'collected']
      let _rows: string[] = [];
      report.bills.forEach((item) => {
        _rows = [
          item?.year?.toString() as string,
          getMonthName(item.month as number, {short: true}),
          `PHP ${formatCompactPeso((item.remaining as unknown as number) ?? '0', { prefixPeso: false })}`,
          `PHP ${formatCompactPeso((item.total_paid as unknown as number) ?? '0', { prefixPeso: false })}`
        ]
        billsBarChartData[0].data.push({
          color: baseColors[2],
          label: getMonthName(item.month ?? 1),
          value: Number(item.remaining ?? 0)
        })
        billsBarChartData[1].data.push({
          color: baseColors[0],
          label: getMonthName(item.month ?? 1),
          value: Number(item.total_paid ?? 0)
        })
        billsTableStructure.body.push(_rows);
      })
    }

    return {
      title,
      date: format(new Date(Date.now()), 'MMM dd, yyyy'),
      sections: [
        {
          title: 'Bills Overview',
          description:
            'Breaks down collected payments across consumer segments (such as residential, commercial, and institutional accounts) to identify top revenue contributors and areas requiring collection follow-up.',
          chart: {
            type: 'bar',
            data: billsBarChartData,
            caption: 'Generated Calculation'
          }
        },
        {
          title: 'Accounts',
          description:
            'Displays the number and percentage share of registered water accounts across barangays, zones, or service areas to highlight coverage density and high-demand districts.',
          chart: {
            type: 'pie',
            data: account_pie_chart_data,
            caption:
              'Geographic distribution of active water consumer accounts across service areas'
          }
        },
        {
          title: 'Records',
          description:
            'Displays the number and percentage share of registered water accounts across barangays, zones, or service areas to highlight coverage density and high-demand districts.',
          table: billsTableStructure
        }
      ],
      kpis: [
        {
          label: 'Collected',
          value: `PHP ${report?.kpis?.collected}`,
          delta: (report?.kpis?.collectionRate?.toFixed(2))! + '%',
          isUp: true
        },
        {
          label: 'Outstanding',
          value: `PHP ${report?.kpis?.outstanding || 0}`,
          delta: (report?.kpis?.outstandingRate?.toFixed(2))! + '%',
          isUp: true
        },
        {
          label: 'Account Collection',
          value: `${report?.kpis?.accounts || 0}`,
          delta: (report?.kpis?.averageCollectionPerAccount?.toFixed(2))! + '%',
          isUp: true
        }
      ],
      subtitle: 'Generate by system',
      description:
        'This report summarizes water billing activity across active accounts, covering consumption volume, billed charges, collected payments, outstanding balances, and overdue trends for the reporting period to support revenue tracking and collection follow-ups.'
    } as ReportData
  }, [report])

  return (
    <PDFViewer className="h-full w-full rounded-lg">
      <DocumentContent data={reportData} />
    </PDFViewer>
  )
}

const baseColors = [
  '#EF4444', // Red
  '#F97316', // Orange
  '#F59E0B', // Amber
  '#EAB308', // Yellow
  '#84CC16', // Lime
  '#22C55E', // Green
  '#10B981', // Emerald
  '#14B8A6', // Teal
  '#06B6D4', // Cyan
  '#0EA5E9', // Sky
  '#3B82F6', // Blue
  '#6366F1', // Indigo
  '#8B5CF6', // Violet
  '#A855F7', // Purple
  '#D946EF', // Fuchsia
  '#EC4899', // Pink
  '#F43F5E', // Rose
  '#64748B', // Slate
  '#6B7280', // Gray
  '#737373', // Neutral
  '#78716C' // Stone
]
