import { PageBreadcrumb } from '@/components/breadcrumb'
import { BillColumns } from '@/components/columns/bills_outline'
import { DataTableWithSelect } from '@/components/datatable'
import Layout from '@/components/layouts/default'
import ProtectedRoute from '@/components/protected-route'
import { AppSidebar } from '@/components/sidebars/default'
import { Button } from '@/components/ui/button'
import { Card, CardAction, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { DatePicker } from '@/components/ui/date-picker'
import { Field, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { InputGroup, InputGroupAddon, InputGroupInput } from '@/components/ui/input-group'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { useAlertDialog } from '@/hooks/use-alert-dialog'
import { zodResolver } from '@hookform/resolvers/zod'
import db, { fetchOnce } from '@lib/db'
import { CollectionRecords } from '@lib/db.types'
import { Logger } from '@lib/utils'
import { ArrowUpRight, SaveIcon, UserIcon } from 'lucide-react'
import { useTransition } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { useLoaderData, useNavigate } from 'react-router-dom'
import z from 'zod'

export async function loader({ params, request }) {
  const { account } = params
  try {
    const client = db.getInstance()
    let account_data:
      | (CollectionRecords['accounts'] & {
          expand?: { user: CollectionRecords['consessioners'] | null }
        })
      | undefined
    let bill_list: Array<CollectionRecords['bills_unsettled']> | undefined
    if (account) {
      account_data = await fetchOnce(`account_data/${account || 'n/a'}:payment`, () =>
        client.collection('accounts').getOne(account, {
          expand: 'user',
          requestKey: `account_data/${account || 'n/a'}:payment`,
          signal: request.signal
        })
      )
      const bill_request = await fetchOnce(`bills_per_account:${account || 'n/a'}`, () =>
        client.collection('bills_unsettled').getFullList({
          filter: `account = '${account}'`,
          sort: '-updated',
          requestKey: `bills_per_account:${account || 'n/a'}`,
          signal: request.signal
        })
      )
      bill_list = bill_request
    }

    return {
      account: account_data,
      bills: bill_list
    }
  } catch (error) {
    Logger.Error('Failed to fetch payment details', error instanceof Error ? error?.message : error)
    return undefined
  }
}

const formSchema = z.object({
  date: z.date(),
  payor: z.string().optional(),
  method: z.string(),
  transaction_ref: z.string().optional(),
  remarks: z.string().optional(),
  bills: z.array(z.string()).min(1)
})

export default function PaymentMultiple() {
  const [pending, startTransition] = useTransition()
  const { AlertDialogComponent, confirm } = useAlertDialog()
  const data = useLoaderData<typeof loader>()
  const navigate = useNavigate()

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      payor: data?.account?.expand?.user?.name ?? data?.account?.account_no,
      bills: [],
      date: new Date(Date.now())
    },
    disabled: pending
  })

  async function onSave(values: z.infer<typeof formSchema>) {
    const confirmed = await confirm({
      title: 'Confirm Payment',
      description: 'Proceed in confirming this payment transaction'
    })

    if (!confirmed) {
      return
    }

    startTransition(async () => {
      try {
        const client = db.getInstance()
        const selected_bills = data?.bills?.filter((item) => values.bills.includes(item.id))

        const batch = client.createBatch()

        let total_amount = 0
        selected_bills?.forEach(async (item) => {
          total_amount = total_amount + (item.amount ?? 0)
          batch.collection('payments').create({
            bill: item.id,
            date: values.date,
            amount: item.amount,
            method: values.method,
            transaction_ref: values.transaction_ref,
            remarks: values.remarks
          })
        })

        const result = await fetchOnce(`batch:update`, () =>
          batch.send({
            requestKey: 'batch:update'
          })
        )

        const payments = result.map((item) => item.body.id)

        await client.collection('receipts').create({
          payor: values.payor,
          subtotal: total_amount,
          method: values.method,
          remarks: values.remarks,
          transaction_ref: values.transaction_ref,
          account: data?.account?.id,
          payments: payments,
          bills: values.bills
        })

        navigate(-1)
      } catch (error) {
        if (error instanceof Error) {
          Logger.Error('Failed to save data')
        } else {
          console.log(error)
        }
      }
    })
  }

  return (
    <>
      <ProtectedRoute>
        <div className="h-screen w-screen grid place-items-center">
          <Layout
            Sidebar={<AppSidebar />}
            Header={
              <>
                <PageBreadcrumb
                  breadcrumb={[
                    { title: 'Dashboard', url: '/' },
                    { title: 'Payment', url: '/payments' },
                    { title: 'Multiple', active: true }
                  ]}
                />
                <div className="flex-1"></div>
                <Button onClick={() => form.handleSubmit(onSave as any)()} disabled={pending}>
                  <SaveIcon />
                  Save
                </Button>
                <Button variant={'outline'} onClick={() => navigate(-1)} disabled={pending}>
                  Cancel
                </Button>
              </>
            }
          >
            <div className="px-6 py-4 space-y-2">
              <div className="grid grid-cols-1 md:grid-cols-[400px_1fr] gap-2">
                <div className="flex flex-col gap-2">
                  <Card>
                    <CardHeader>
                      <CardTitle>Account Details</CardTitle>
                      <CardAction>
                        <Button
                          size="xs"
                          variant={'link'}
                          onClick={() => navigate(`/accounts?ref=${data?.account?.id}`)}
                          disabled={pending}
                        >
                          View
                          <ArrowUpRight />
                        </Button>
                      </CardAction>
                    </CardHeader>
                    <CardContent>
                      <div className="text-lg font-semibold">
                        {data?.account?.expand?.user?.name}
                      </div>
                      <div className="text-muted-foreground uppercase">{data?.account?.id}</div>
                    </CardContent>
                  </Card>
                  <Card>
                    <CardContent className="space-y-2">
                      <Controller
                        control={form.control}
                        name="payor"
                        render={({ field, fieldState }) => (
                          <Field data-invalid={fieldState.invalid}>
                            <FieldLabel>
                              Payer <span className={'text-red-600'}>*</span>
                            </FieldLabel>
                            <InputGroup>
                              <InputGroupAddon>
                                <UserIcon />
                              </InputGroupAddon>
                              <InputGroupInput {...field} />
                            </InputGroup>
                          </Field>
                        )}
                      />
                      <Controller
                        control={form.control}
                        name="method"
                        render={({ field, fieldState }) => (
                          <Field data-invalid={fieldState.invalid}>
                            <FieldLabel>
                              Method <span className={'text-red-600'}>*</span>
                            </FieldLabel>
                            <Select {...field} onValueChange={(e) => field.onChange(e)}>
                              <SelectTrigger>
                                <SelectValue placeholder="Method of Payment" />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value={'over-the-counter'}>Over-The-Counter</SelectItem>
                                <SelectItem value={'e-wallet'}>
                                  E-Wallet, GCash, PayMaya, etc.
                                </SelectItem>
                                <SelectItem value={'bank-transfer'}>Bank Transfer</SelectItem>
                                <SelectItem value={'credit-card'}>Credit Card</SelectItem>
                                <SelectItem value={'cheque'}>Cheque</SelectItem>
                                <SelectItem value={'others'}>Others</SelectItem>
                              </SelectContent>
                            </Select>
                          </Field>
                        )}
                      />
                      <Controller
                        control={form.control}
                        name="date"
                        render={({ field, fieldState }) => (
                          <Field data-invalid={fieldState.invalid}>
                            <FieldLabel>
                              Date
                              <span className={'text-red-600'}>*</span>
                            </FieldLabel>
                            <DatePicker
                              onSelectedDate={(e) => field.onChange(e)}
                              selectedDate={field.value}
                              disabled={field.disabled}
                            />
                          </Field>
                        )}
                      />
                      <Controller
                        control={form.control}
                        name="transaction_ref"
                        render={({ field, fieldState }) => (
                          <Field data-invalid={fieldState.invalid}>
                            <FieldLabel>Transaction ID</FieldLabel>
                            <Input {...field} />
                          </Field>
                        )}
                      />
                      <Controller
                        control={form.control}
                        name="remarks"
                        render={({ field, fieldState }) => (
                          <Field data-invalid={fieldState.invalid}>
                            <FieldLabel>Remarks</FieldLabel>
                            <Textarea {...field} maxLength={255} />
                          </Field>
                        )}
                      />
                    </CardContent>
                  </Card>
                </div>
                <div className="flex flex-col gap-2">
                  <Controller
                    control={form.control}
                    name="bills"
                    render={({ fieldState }) => (
                      <DataTableWithSelect
                        isValid={fieldState.invalid}
                        columns={BillColumns as any}
                        data={data?.bills as any}
                        onSelect={(keys) => {
                          form.setValue('bills', keys)
                        }}
                      />
                    )}
                  />
                </div>
              </div>
            </div>
          </Layout>
        </div>
      </ProtectedRoute>
      {AlertDialogComponent}
    </>
  )
}
