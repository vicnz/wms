import { PageBreadcrumb } from '@/components/breadcrumb'
import Layout from '@/components/layouts/default'
import ProtectedRoute from '@/components/protected-route'
import { AppSidebar } from '@/components/sidebars/default'
import { Button } from '@/components/ui/button'
import { ArrowUpRight, SaveIcon } from 'lucide-react'
import { Link, redirect, useLoaderData, useNavigate } from 'react-router-dom'
import pb from '@lib/db'
import z from 'zod'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Controller, useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Item, ItemActions, ItemContent, ItemDescription, ItemTitle } from '@/components/ui/item'
import { DatePicker } from '@/components/ui/date-picker'
import { Field, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { CollectionRecords } from '@lib/db.types'
import { addDays } from 'date-fns'

export const loader = async ({ params }) => {
  const db = pb.getInstance()
  // const url = new URL(request.url)
  const { account, reading } = params

  try {
    const { expand, ...account_details } = await db.collection('accounts').getOne(account, {
      requestKey: null
    })
    const _expand = expand as { meter?: CollectionRecords['meters'] | null | undefined }

    if (!_expand?.meter) {
      throw Error('No Meter Data')
    }

    const rates = await db.collection('rates').getFullList({
      filter: `type = '${account_details.type}'`,
      requestKey: null
    })

    return {
      data: {
        account,
        reading,
        rates: rates,
        payload: account_details,
        meter: account_details.meter,
        consumption: rates.filter((item) => item.category === 'consumption'),
        other: rates.filter((item) => item.category !== 'consumption')
      }
    }
  } catch (error) {
    console.log(error)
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

  const form = useForm<IFormSchema>({
    //@ts-expect-error
    resolver: zodResolver(formSchema),
    defaultValues: {
      account: data?.account,
      reading: data?.reading,
      tax: [],
      base_charge: 0,
      consumption_charge: 0,
      date: new Date(Date.now()),
      due: addDays(new Date(Date.now()), 15)
    }
  })

  return (
    <ProtectedRoute>
      <div className="h-screen w-screen grid place-items-center">
        <Layout
          Sidebar={<AppSidebar />}
          Header={
            <>
              <PageBreadcrumb
                breadcrumb={[
                  { title: 'Dashboard', url: '/' },
                  { title: 'Billings', url: '/billings' },
                  { title: 'Invoice', active: true }
                ]}
              />
              <div className="flex-1"></div>
              <Button variant="outline" disabled>
                <SaveIcon />
                <span>Save</span>
              </Button>
              <Button variant={'outline'} onClick={() => navigate(-1)}>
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
                    <CardTitle>Create Invoice</CardTitle>
                    <CardDescription>Invoices are precalculated</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <Item>
                      <ItemContent>
                        <ItemTitle className="text-xl font-bold uppercase">
                          #{data?.meter || data.reading}
                        </ItemTitle>
                        <ItemDescription className="uppercase">{data?.account}</ItemDescription>
                      </ItemContent>
                      <ItemActions>
                        <Button asChild variant={'link'}>
                          <Link to={`/account/${data.account}`}>
                            <span>Account</span>
                            <ArrowUpRight />
                          </Link>
                        </Button>
                      </ItemActions>
                    </Item>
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
                        <Field>
                          <FieldLabel>Base Charge</FieldLabel>
                          <Input type="number" defaultValue={0} />
                        </Field>
                        <Field>
                          <FieldLabel>Consumption Charge</FieldLabel>
                          <Input type="number" />
                        </Field>
                      </div>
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
