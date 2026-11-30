import Layout from '@/components/layouts/default'
import ProtectedRoute from '@/components/protected-route'
import { AppSidebar } from '@/components/sidebars/default'
import { Button } from '@/components/ui/button'
import { RefreshCcw, SaveIcon } from 'lucide-react'
import pb from '@lib/db'
import z from 'zod'
import { useLoaderData, useSearchParams } from 'react-router-dom'
import { CollectionRecords } from '@lib/db.types'
import { toPng } from 'html-to-image'
import {
  ChartConfig,
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent
} from '@/components/ui/chart'
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle
} from '@/components/ui/card'
import { Bar, BarChart, LabelList } from 'recharts'
import { CartesianGrid, XAxis } from 'recharts'
import { useMemo, useRef } from 'react'
import { formatCompactPeso, getMonthName } from '@lib/utils'

const yearSchema = z
  .string()
  .trim()
  .regex(/^\d{4}$/, 'Year must be a 4-digit string (e.g. "2026")')
  .transform((val) => Number(val))
  .refine((year) => year >= 1900 && year <= 3000, {
    message: 'Year is outside the allowed range'
  })

export async function loader({ request }) {
  const url = new URL(request.url)
  const year = url.searchParams.get('year')

  const parsedYear = year ? yearSchema.safeParse(year) : new Date(Date.now()).getFullYear()

  try {
    const client = pb.getInstance()

    const requests = [
      await client.collection('bills_per_month').getFullList({
        filter: `year = '${parsedYear}'`,
        requestKey: null
      }),
      await client.collection('bills_per_year').getList(1, 5, {
        requestKey: null
      })
    ]

    const values = await Promise.all(requests)

    const monthly = values[0] as unknown as Array<CollectionRecords['bills_per_month']>
    const annually = (values[1] as any).items
    console.log(monthly, annually)

    const total_current_year = monthly?.reduce(
      (data, item) => {
        data.balance += item.remaining as number
        data.accounted += item.total_paid as number
        return data
      },
      {
        balance: 0,
        accounted: 0
      }
    )
    const total_all_years = annually?.reduce(
      (data, item) => {
        data.balance += item.remaining as number
        data.accounted += item.total_paid as number
        return data
      },
      {
        balance: 0,
        accounted: 0
      }
    )

    return {
      monthly_bill: monthly,
      yearly_bill: annually,
      monthly_summary: total_current_year,
      total_summary: total_all_years
    }
  } catch (error) {
    console.log(error)
    return {
      monthly_bill: [],
      yearly_bill: [],
      monthly_summary: 0,
      total_summary: 0
    }
  }
}

export default function HomePage() {
  const data = useLoaderData<typeof loader>()

  console.log(data.yearly_bill)
  return (
    <ProtectedRoute>
      <div className="h-screen w-screen grid place-items-center">
        <Layout
          Sidebar={<AppSidebar />}
          Header={
            <>
              <div className="text-lg font-bold">Summary</div>
              <div className="flex-1"></div>
              <Button variant="outline">
                <RefreshCcw />
                <span>Reload</span>
              </Button>
            </>
          }
        >
          <div className="px-6 py-4 space-y-2">
            <div className="grid grid-cols-1 gap-2 md:grid-cols-2">
              <div className="flex flex-col gap-2">
                <RenderMonthlyBills payload={data?.monthly_bill || []} />
              </div>
              <div className="flex flex-col gap-2">
                <RenderYearlyBills payload={data?.yearly_bill || []} />
              </div>
            </div>
          </div>
        </Layout>
      </div>
    </ProtectedRoute>
  )
}

function RenderMonthlyBills(props: { payload: Array<CollectionRecords['bills_per_month']> }) {
  const [search, _] = useSearchParams()
  const exportRef = useRef<any>(null)
  const chartData = useMemo(() => {
    return (
      props.payload?.map((item) => ({
        month: getMonthName(item.month!),
        settled: item.total_paid,
        unsettled: item.remaining
      })) || []
    )
  }, [props.payload])

  const chartConfig = {
    settled: {
      label: 'Collected',
      color: 'var(--chart-1)'
    },
    unsettled: {
      label: 'Balance',
      color: 'var(--chart-2)'
    }
  } satisfies ChartConfig

  const handleSaveImage = async () => {
    if (!exportRef.current) return

    try {
      // backgroundColor prevents transparent PNGs from looking blank in dark/light viewers
      const dataUrl = await toPng(exportRef.current, {
        cacheBust: true,
        pixelRatio: 2, // crisp output for sharing
        backgroundColor: '#ffffff'
      })

      const link = document.createElement('a')
      link.download = `water-billing-report-${Date.now()}.png`
      link.href = dataUrl
      link.click()
    } catch (err) {
      console.error('Failed to export image:', err)
    }
  }

  return (
    <Card ref={exportRef}>
      <CardHeader>
        <CardTitle>Monthly</CardTitle>
        <CardDescription className="text-xs">Bills</CardDescription>
        <CardAction>
          <Button variant="outline" size="icon-sm" onClick={() => handleSaveImage()}>
            <SaveIcon />
          </Button>
        </CardAction>
      </CardHeader>
      <CardContent>
        <ChartContainer config={chartConfig}>
          <BarChart accessibilityLayer data={chartData}>
            <CartesianGrid vertical={false} />
            <XAxis
              dataKey="month"
              tickLine={false}
              tickMargin={10}
              axisLine={false}
              tickFormatter={(value) => value.slice(0, 3)}
            />
            <ChartTooltip
              cursor={false}
              content={
                <ChartTooltipContent
                  formatter={(value, name, item) => (
                    <div className="flex w-full items-center justify-between gap-4">
                      <div className="flex items-center gap-2">
                        <span
                          className="h-2.5 w-2.5 shrink-0 rounded-[2px]"
                          style={{ backgroundColor: item.color }}
                        />
                        <span className="text-muted-foreground">
                          {chartConfig[name as keyof typeof chartConfig]?.label ?? name}
                        </span>
                      </div>
                      <span className="font-mono font-medium tabular-nums text-foreground">
                        {formatCompactPeso(Number(value))}
                      </span>
                    </div>
                  )}
                  indicator="dashed"
                />
              }
            />
            <Bar dataKey="settled" fill="var(--color-settled)" radius={4}>
              <LabelList
                position="top"
                offset={12}
                className="fill-foreground"
                fontSize={12}
                formatter={(val) => formatCompactPeso(Number(val ?? 0))}
              />
            </Bar>
            <Bar dataKey="unsettled" fill="var(--color-unsettled)" radius={4}>
              <LabelList
                position="top"
                offset={12}
                className="fill-foreground"
                fontSize={12}
                formatter={(val) => formatCompactPeso(Number(val ?? 0))}
              />
            </Bar>
          </BarChart>
        </ChartContainer>
      </CardContent>
      <CardFooter>
        <div className="flex w-full items-start gap-2 text-sm">
          Monthly Collection computation for year{' '}
          {search.get('year') ?? new Date(Date.now()).getFullYear()}
        </div>
      </CardFooter>
    </Card>
  )
}
function RenderYearlyBills(props: { payload: Array<CollectionRecords['bills_per_year']> }) {
  const exportRef = useRef<any>(null)
  const chartData = useMemo(() => {
    return (
      props.payload?.map((item) => ({
        year: item.year,
        settled: item.total_paid,
        unsettled: item.remaining
      })) || []
    )
  }, [props.payload])

  const chartConfig = {
    settled: {
      label: 'Collected',
      color: 'var(--chart-1)'
    },
    unsettled: {
      label: 'Balance',
      color: 'var(--chart-2)'
    }
  } satisfies ChartConfig

  const handleSaveImage = async () => {
    if (!exportRef.current) return

    try {
      // backgroundColor prevents transparent PNGs from looking blank in dark/light viewers
      const dataUrl = await toPng(exportRef.current, {
        cacheBust: true,
        pixelRatio: 2, // crisp output for sharing
        backgroundColor: '#ffffff'
      })

      const link = document.createElement('a')
      link.download = `water-billing-report-${Date.now()}.png`
      link.href = dataUrl
      link.click()
    } catch (err) {
      console.error('Failed to export image:', err)
    }
  }

  return (
    <Card ref={exportRef}>
      <CardHeader>
        <CardTitle>Annually</CardTitle>
        <CardDescription>Bills</CardDescription>
        <CardAction>
          <Button onClick={() => handleSaveImage()} variant="outline" size="icon-sm">
            <SaveIcon />
          </Button>
        </CardAction>
      </CardHeader>
      <CardContent>
        <ChartContainer config={chartConfig}>
          <BarChart accessibilityLayer data={chartData}>
            <CartesianGrid vertical={false} />
            <XAxis dataKey="year" tickLine={false} tickMargin={10} axisLine={false} />
            <ChartTooltip
              cursor={false}
              content={
                <ChartTooltipContent
                  formatter={(value, name, item) => (
                    <div className="flex w-full items-center justify-between gap-4">
                      <div className="flex items-center gap-2">
                        <span
                          className="h-2.5 w-2.5 shrink-0 rounded-[2px]"
                          style={{ backgroundColor: item.color }}
                        />
                        <span className="text-muted-foreground">
                          {chartConfig[name as keyof typeof chartConfig]?.label ?? name}
                        </span>
                      </div>
                      <span className="font-mono font-medium tabular-nums text-foreground">
                        {formatCompactPeso(Number(value))}
                      </span>
                    </div>
                  )}
                  indicator="dashed"
                />
              }
            />
            <Bar dataKey="settled" fill="var(--color-settled)" radius={4}>
              <LabelList
                position="top"
                offset={12}
                className="fill-foreground"
                fontSize={12}
                formatter={(val) => formatCompactPeso(Number(val ?? 0))}
              />
            </Bar>
            <Bar dataKey="unsettled" fill="var(--color-unsettled)" radius={4}>
              <LabelList
                position="top"
                offset={12}
                className="fill-foreground"
                fontSize={12}
                formatter={(val) => formatCompactPeso(Number(val ?? 0))}
              />
            </Bar>
          </BarChart>
        </ChartContainer>
      </CardContent>
      <CardFooter>
        <div className="flex w-full items-start gap-2 text-sm">
          Yearly Collected Bills for 5 years
        </div>
      </CardFooter>
    </Card>
  )
}
