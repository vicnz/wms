import Layout from '@/components/layouts/default'
import ProtectedRoute from '@/components/protected-route'
import { AppSidebar } from '@/components/sidebars/default'
import { Button } from '@/components/ui/button'
import { RefreshCcw, SaveIcon } from 'lucide-react'
import pb from '@lib/db'
import z from 'zod'
import { useLoaderData, useNavigate, useSearchParams } from 'react-router-dom'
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
import { Bar, BarChart, LabelList, Pie, PieChart } from 'recharts'
import { CartesianGrid, XAxis } from 'recharts'
import { useMemo, useRef, useState } from 'react'
import { formatCompactPeso, getMonthName } from '@lib/utils'
import { ToggleGroupItem, ToggleGroup } from '@/components/ui/toggle-group'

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

  const parsedYear = year ? yearSchema.safeParse(year).data : new Date(Date.now()).getFullYear()

  try {
    const client = pb.getInstance()

    const requests = [
      await client.collection('bills_per_month').getFullList({
        filter: `year = '${parsedYear}'`,
        requestKey: null
      }),
      await client.collection('bills_per_year').getList(1, 5, {
        requestKey: null
      }),
      await client.collection('concessioners_per_brgy').getFullList({
        requestKey: null
      })
    ]

    const values = await Promise.all(requests)

    const monthly = values[0] as unknown as Array<CollectionRecords['bills_per_month']>
    const annually = (values[1] as any).items
    const accounts = values[2] as unknown as Array<CollectionRecords['concessioners_per_brgy']>

    const total_accounts = accounts?.reduce((data, item) => {
      data += item.total as unknown as number
      return data
    }, 0)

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
      current_year: parsedYear,
      monthly_bill: monthly,
      yearly_bill: annually,
      accounts: total_accounts,
      accounts_per: accounts,
      monthly_summary: total_current_year as { balance: number; accounted: number },
      total_summary: total_all_years as { balance: number; accounted: number }
    }
  } catch (error) {
    return {
      current_year: parsedYear,
      monthly_bill: [],
      yearly_bill: [],
      accounts: 0,
      accounts_per: [],
      monthly_summary: { balance: 0, accounted: 0 },
      total_summary: { balance: 0, accounted: 0 }
    }
  }
}

export default function HomePage() {
  const data = useLoaderData<typeof loader>()
  const navigate = useNavigate()

  return (
    <ProtectedRoute>
      <div className="h-screen w-screen grid place-items-center">
        <Layout
          Sidebar={<AppSidebar />}
          Header={
            <>
              <div className="text-lg font-bold">Summary</div>
              <div className="flex-1"></div>
              <Button variant="outline" onClick={() => navigate(0)}>
                <RefreshCcw />
                <span>Reload</span>
              </Button>
            </>
          }
        >
          <div className="px-6 py-4 space-y-2">
            <div className="grid grid-cols-1 gap-2 md:grid-cols-2">
              <div className="flex flex-col gap-2">
                <RenderMonthlyBills
                  payload={data?.monthly_bill || []}
                  year={data.current_year as number}
                />
                <RenderAccounts payload={data?.accounts_per} total={data.accounts} />
              </div>
              <div className="flex flex-col gap-2">
                <RenderYearlyBills payload={data?.yearly_bill || []} />
                <Card className="@container/card">
                  <CardHeader>
                    <CardDescription>Total Collection</CardDescription>
                    <CardTitle className="text-2xl font-semibold tabular-nums @[250px]/card:text-3xl">
                      {formatCompactPeso(data.monthly_summary.accounted)}
                    </CardTitle>
                  </CardHeader>
                  <CardFooter className="flex-col items-start gap-1.5 text-sm">
                    <div className="line-clamp-1 flex gap-2 font-medium">
                      Balance for the year
                      <span className="font-bold">{data.current_year}</span>{' '}
                      {formatCompactPeso(data.monthly_summary.balance)}
                    </div>
                    <div className="text-muted-foreground text-xs">
                      Fee collection for current Year
                    </div>
                  </CardFooter>
                </Card>
              </div>
            </div>
            <div className="h-5"></div>
          </div>
        </Layout>
      </div>
    </ProtectedRoute>
  )
}

function RenderMonthlyBills(props: {
  payload: Array<CollectionRecords['bills_per_month']>
  year: number
}) {
  const [_, setSearchParams] = useSearchParams()
  const [currentYear, setCurrentYear] = useState(props.year)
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

  const handleChangeYear = (value: string) => {
    setSearchParams((prev) => {
      prev.set('year', value)
      setCurrentYear(Number(value))
      return prev
    })
  }

  const currentYearRange = new Date(Date.now()).getFullYear()

  return (
    <Card ref={exportRef}>
      <CardHeader>
        <CardTitle>Monthly</CardTitle>
        <CardDescription className="text-xs">Bills</CardDescription>
        <CardAction className="flex items-center gap-1">
          <Button variant="outline" size="icon-sm" onClick={() => handleSaveImage()}>
            <SaveIcon />
          </Button>
          <ToggleGroup
            type="single"
            variant={'outline'}
            defaultValue={props.year.toString()}
            onValueChange={handleChangeYear}
            // variant="outline"
            value={currentYear?.toString()}
            className="*:data-[slot=toggle-group-item]:px-4! @[767px]/card:flex"
            size="sm"
          >
            {[currentYearRange - 2, currentYearRange - 1, currentYearRange].map((item) => (
              <ToggleGroupItem value={item.toString()} key={item.toString()} className="text-xs">
                {item}
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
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
          Monthly Collection computation for year {props.year}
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
function RenderAccounts(props: {
  payload: Array<CollectionRecords['concessioners_per_brgy']>
  total: number
}) {
  const exportRef = useRef<any>(null)
  const chartSetup = useMemo(() => {
    const config = props.payload?.map((item, idx) => {
      return {
        label: (item.district as any)?.replace(/\s+/g, '_'),
        properties: {
          label: item.district,
          color: `var(--chart-${idx + 1})`
        }
      }
    })

    const result = config?.reduce((acc, item) => {
      acc[`${item.label}`] = item.properties
      return acc
    }, {})

    return {
      config: result as ChartConfig,
      data:
        props.payload?.map((item) => ({
          brgy: item.district,
          accounts: item.total,
          fill: `var(--color-${(item.district as any)?.replaceAll(' ', '_')})`
        })) || []
    }
  }, [props.payload])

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

  console.log(chartSetup.data)
  return (
    <Card ref={exportRef}>
      <CardHeader>
        <CardTitle>Accounts</CardTitle>
        <CardDescription>Concessioners with active accounts</CardDescription>
        <CardAction>
          <Button onClick={() => handleSaveImage()} variant="outline" size="icon-sm">
            <SaveIcon />
          </Button>
        </CardAction>
      </CardHeader>
      <CardContent>
        <ChartContainer
          config={chartSetup.config}
          className="mx-auto aspect-square max-h-[250px] [&_.recharts-text]:fill-background"
        >
          <PieChart>
            <ChartTooltip content={<ChartTooltipContent nameKey="brgy" hideLabel />} />
            <Pie data={chartSetup.data} dataKey="accounts" nameKey={'brgy'}>
              <LabelList
                dataKey="brgy"
                className="fill-background"
                stroke="none"
                fontSize={12}
                //@ts-ignore
                // formatter={(value) => chartSetup.config[value as keyof typeof chartSetup.config]?.label}
              />
            </Pie>
          </PieChart>
        </ChartContainer>
      </CardContent>
      <CardFooter>
        <div className="flex w-full items-start gap-2 text-sm">
          Total Accounts Registered {props.total}
        </div>
      </CardFooter>
    </Card>
  )
}
