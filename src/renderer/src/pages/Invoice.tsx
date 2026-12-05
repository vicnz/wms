import { PageBreadcrumb } from '@/components/breadcrumb'
import Layout from '@/components/layouts/default'
import ProtectedRoute from '@/components/protected-route'
import { AppSidebar } from '@/components/sidebars/default'
import { Button } from '@/components/ui/button'
import { ArrowUpRight, ListPlus, SaveIcon, TrashIcon } from 'lucide-react'
import { Link, redirect, useLoaderData, useNavigate } from 'react-router-dom'
import pb, { fetchOnce } from '@lib/db'
import z from 'zod'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Controller, useFieldArray, useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Item, ItemActions, ItemContent, ItemDescription, ItemTitle } from '@/components/ui/item'
import { DatePicker } from '@/components/ui/date-picker'
import { Field, FieldGroup, FieldLabel, FieldLegend } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { addDays } from 'date-fns'
import { useMemo } from 'react'
import { Separator } from '@/components/ui/separator'
import {
  Table,
  TableBody,
  TableCell,
  TableFooter,
  TableHead,
  TableHeader,
  TableRow
} from '@/components/ui/table'
import { convertToCurrency } from '@lib/formatters'
import { useAlertDialog } from '@/hooks/use-alert-dialog'
import { toast } from 'react-toastify'
import { CollectionRecords } from '@lib/db.types'
import { Logger } from '@lib/utils'

export const loader = async ({ params, request }) => {
  const { account, reading } = params
  
  try {
    const db = pb.getInstance()
    const account_details = await fetchOnce(`accounts/${account}?expand=user`, () =>
      db.collection('accounts').getOne(account, {
        expand: 'user',
        requestKey: `accounts/${account}?expand=user`,
        signal: request.signal
      })
    )

    const reading_details = await fetchOnce(`readings/${reading}`, () =>
      db.collection('readings').getOne(reading, {
        requestKey: `readings/${reading}`,
        signal: request.signal
      })
    )

    const rates = await fetchOnce(`rates?type=${account_details?.type || 'none'}`, () =>
      db.collection('rates').getFullList({
        filter: `type = '${account_details.type}'`,
        requestKey: `rates?type=${account_details?.type || 'none'}`,
        signal: request.signal
      })
    )

    return {
      data: {
        account,
        reading,
        rates,
        meter: account_details.meter,
        account_details,
        reading_details,
        consumption: rates.filter((item) => item.category === 'consumption'),
        other: rates.filter((item) => item.category !== 'consumption')
      }
    }
  } catch (error) {
    Logger.Error("Failed To Prepare Invoice", error instanceof Error ? error.message : error)
    redirect('/page-not-found')
    return {
      data: {
        account,
        reading
      }
    }
  }
}

const formSchema = z.object({
  account: z.string(),
  reading: z.string(),
  date: z.date(),
  due: z.date(),
  breakdown: z.array(z.object().loose().optional()),
  base_charge: z.coerce.number(),
  consumption_charge: z.coerce.number(),
  tax: z
    .array(
      z.object({
        name: z.string(),
        value: z.coerce.number()
      })
    )
    .optional()
})

type IFormSchema = z.infer<typeof formSchema>

export default function GenerateInvoice() {
  const { data } = useLoaderData<typeof loader>()
  const navigate = useNavigate()
  const { AlertDialogComponent, confirm } = useAlertDialog()

  const defaultValues = useMemo(() => {
    if (data?.reading_details && data.rates) {
      const rateMap = data.rates[0].values
      //compute the consumption value here
      const readingValue = data?.reading_details.value
      const cost = getCost(readingValue || 0, rateMap)
      return cost || 0
    }
    return 0
  }, [data.reading_details, data.rates])

  const form = useForm<IFormSchema>({
    //@ts-expect-error
    resolver: zodResolver(formSchema),
    defaultValues: {
      account: data?.account,
      reading: data?.reading,
      tax: [],
      base_charge: 0,
      consumption_charge: defaultValues,
      date: new Date(Date.now()),
      due: addDays(new Date(Date.now()), 15),
      breakdown: [
        {
          name: 'Consumption',
          value: defaultValues
        }
      ]
    }
  })

  const fieldArray = useFieldArray({
    control: form.control,
    name: 'tax'
  })

  const w_tax = form.watch('tax')
  const w_base = form.watch('base_charge')
  const w_consumption = form.watch('consumption_charge')

  const subTotal =
    Number(w_base ?? 0) +
    Number(w_consumption ?? 0) +
    (w_tax ?? []).reduce((sum, tax) => sum + Number(tax.value ?? 0), 0)

  async function onSave(values: IFormSchema) {
    const confirmed = await confirm({
      title: 'Create Bill',
      description: `Create a bill for the reading #${data?.reading?.toUpperCase()} record`
    })

    if (!confirmed) {
      return
    }
    try {
      const client = pb.getInstance()
      await client.collection('bills').create({
        account: data.account,
        reading: data.reading,
        date: values.date,
        due: values.due,
        base_charge: values.base_charge,
        consumption_charge: values.consumption_charge,
        breakdown: [...values.breakdown, ...(values?.tax as any)],
        tax: (w_tax ?? []).reduce((sum, tax) => sum + Number(tax.value ?? 0), 0) || 0
      })
      navigate(-1)
    } catch (error) {
      toast.error('Server Error Occured', {
        position: 'top-center'
      })
    }
  }

  const owner: CollectionRecords['consessioners'] =
    (data.account_details as any)?.expand?.user || null

  return (
    <ProtectedRoute>
      {AlertDialogComponent}
      <div className="h-screen w-screen grid place-items-center">
        <Layout
          Sidebar={<AppSidebar />}
          Header={
            <>
              <PageBreadcrumb
                breadcrumb={[
                  { title: 'Dashboard', url: '/' },
                  { title: 'Billings', url: '/billings' },
                  { title: 'Bill', active: true }
                ]}
              />
              <div className="flex-1"></div>
              <Button variant="outline" onClick={() => form.handleSubmit(onSave as any)()}>
                <SaveIcon />
                <span>Save</span>
              </Button>
              <Button variant={'outline'} onClick={() => navigate(`/reading/${data.reading}`)}>
                <span>Cancel</span>
              </Button>
            </>
          }
        >
          <div className="px-6 py-4 space-y-2">
            <div className="grid grid-cols-1 gap-2 md:grid-cols-[400px_1fr]">
              <div className="flex flex-col gap-2">
                <Card>
                  <CardHeader>
                    <CardTitle>Generate Bill</CardTitle>
                    <CardDescription>
                      Bill details for the reading #{data.reading?.toUpperCase()}
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <Item>
                      <ItemContent>
                        <ItemTitle className="text-lg font-bold uppercase">
                          {owner?.name || data.meter}
                        </ItemTitle>
                        <ItemDescription className="uppercase text-xs" title="Account Number">
                          {data?.account}
                        </ItemDescription>
                      </ItemContent>
                      <ItemActions>
                        <Button asChild variant={'link'} size="xs">
                          <Link to={`/account/${data.account}`}>
                            <span>Account</span>
                            <ArrowUpRight />
                          </Link>
                        </Button>
                      </ItemActions>
                    </Item>
                  </CardContent>
                </Card>
                <Card>
                  <CardHeader>
                    <CardTitle>Outline</CardTitle>
                    <CardDescription>Outline the cost and </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Type</TableHead>
                          <TableHead className="text-right">Cost</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        <TableRow>
                          <TableCell>Base Price</TableCell>
                          <TableCell className="text-right">
                            {convertToCurrency(w_base || 0, 'en', 'PHP')}
                          </TableCell>
                        </TableRow>
                        <TableRow>
                          <TableCell>Consumption</TableCell>
                          <TableCell className="text-right">
                            {convertToCurrency(w_consumption || 0, 'en', 'PHP')}
                          </TableCell>
                        </TableRow>
                        {w_tax?.map((item, idx) => (
                          <TableRow key={idx}>
                            <TableCell>{item.name}</TableCell>
                            <TableCell className="text-right">
                              {convertToCurrency(item.value || 0, 'en', 'PHP')}
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                      <TableFooter>
                        <TableRow>
                          <TableCell>Total</TableCell>
                          <TableCell className="text-right">
                            {convertToCurrency(subTotal || 0, 'en', 'PHP')}
                          </TableCell>
                        </TableRow>
                      </TableFooter>
                    </Table>
                  </CardContent>
                </Card>
              </div>
              <div className="flex flex-col gap-2">
                <Card>
                  <CardHeader>
                    <CardTitle>Invoice Details</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-2">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                        <Controller
                          control={form.control}
                          name="date"
                          render={({ field, fieldState }) => (
                            <Field data-invalid={fieldState.invalid}>
                              <FieldLabel>Invoice Date</FieldLabel>
                              <DatePicker
                                disabled={field.disabled}
                                onSelectedDate={(date) => field.onChange(date)}
                                selectedDate={field.value}
                              />
                            </Field>
                          )}
                        />
                        <Controller
                          control={form.control}
                          name="due"
                          render={({ field, fieldState }) => (
                            <Field data-invalid={fieldState.invalid}>
                              <FieldLabel>Due Date</FieldLabel>
                              <DatePicker
                                onSelectedDate={(date) => {
                                  field.onChange(date)
                                }}
                                selectedDate={field.value}
                                disabled={field.disabled}
                              />
                            </Field>
                          )}
                        />
                        <Controller
                          control={form.control}
                          name="base_charge"
                          render={({ field, fieldState }) => (
                            <Field data-invalid={fieldState.invalid}>
                              <FieldLabel>Base Charge</FieldLabel>
                              <Input {...field} type="number" defaultValue={0} />
                            </Field>
                          )}
                        />
                        <Controller
                          control={form.control}
                          name="consumption_charge"
                          render={({ field, fieldState }) => (
                            <Field data-invalid={fieldState.invalid}>
                              <FieldLabel>Consumption Charge</FieldLabel>
                              <Input {...field} type="number" />
                            </Field>
                          )}
                        />
                      </div>
                      <Separator />
                      <FieldGroup>
                        <FieldLegend>Other Tax & Expenses</FieldLegend>
                        <div className="space-y-2">
                          {fieldArray.fields.map((_, idx) => (
                            <div className="flex gap-2 items-center" key={idx}>
                              <Controller
                                control={form.control}
                                name={`tax.${idx}.name`}
                                render={({ field, fieldState }) => (
                                  <Field data-invalid={fieldState.invalid}>
                                    <Input {...field} placeholder="Enter Name of Tax" />
                                  </Field>
                                )}
                              />
                              <Controller
                                control={form.control}
                                name={`tax.${idx}.value`}
                                render={({ field, fieldState }) => (
                                  <Field data-invalid={fieldState.invalid}>
                                    <Input
                                      {...field}
                                      placeholder="Enter Cost of tax"
                                      type="number"
                                    />
                                  </Field>
                                )}
                              />
                              <Button
                                variant={'ghost'}
                                size="sm"
                                onClick={() => fieldArray.remove(idx)}
                              >
                                <TrashIcon />
                              </Button>
                            </div>
                          ))}
                        </div>
                        <Button
                          variant={'outline'}
                          onClick={() =>
                            fieldArray.append({
                              name: 'Tax',
                              value: 0
                            })
                          }
                        >
                          <ListPlus />
                          Add Tax
                        </Button>
                      </FieldGroup>
                    </div>
                  </CardContent>
                </Card>
              </div>
            </div>
          </div>
        </Layout>
      </div>
    </ProtectedRoute>
  )
}

function getCost(value, tiersList = [[]]) {
  if (value <= 0) {
    return null // or throw an error / return default cost
  }

  // Sort ascending by threshold so tiers are evaluated in order
  const sortedTiers = [...tiersList].sort((a, b) => a[0] - b[0])

  // Finds the first bracket where `value` fits up to `maxValue`
  const match = sortedTiers.find(([maxValue]) => value <= maxValue)

  // Return the cost (second element), or fallback if value exceeds all tiers
  return match ? match[1] : sortedTiers[sortedTiers.length - 1][1]
}
