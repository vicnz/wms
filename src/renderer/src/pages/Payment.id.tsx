import { PageBreadcrumb } from '@/components/breadcrumb'
import Layout from '@/components/layouts/default'
import ProtectedRoute from '@/components/protected-route'
import { AppSidebar } from '@/components/sidebars/default'
import { Button } from '@/components/ui/button'
import { PieChartIcon, ReceiptIcon, SaveIcon, UserIcon } from 'lucide-react'
import { useLoaderData, useNavigate, Link } from 'react-router-dom'
import pb, { fetchOnce } from '@lib/db'
import { Controller, useForm } from 'react-hook-form'
import z from 'zod'
import { zodResolver } from '@hookform/resolvers/zod'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { useAlertDialog } from '@/hooks/use-alert-dialog'
import { Table, TableBody, TableCell, TableFooter, TableRow } from '@/components/ui/table'
import { convertToCurrency } from '@lib/formatters'
import { format } from 'date-fns'
import { Field, FieldLabel } from '@/components/ui/field'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select'
import { DatePicker } from '@/components/ui/date-picker'
import { Textarea } from '@/components/ui/textarea'
import { Input } from '@/components/ui/input'
import { toast } from 'react-toastify'
import { CollectionRecords } from '@lib/db.types'
import { Logger } from '@lib/utils'

export const loader = async ({ params, request }) => {
  const db = pb.getInstance()
  const id = params.id
  const bill = params.bill

  try {
    const bill_details = await fetchOnce(`bills/${bill || 'none'}`, () =>
      db.collection('bills').getOne(bill, {
        requestKey: `bills/${bill || 'none'}`,
        signal: request.signal
      })
    )
    if (!bill_details) {
      return {
        bill: undefined,
        payment: undefined,
        account: undefined
      }
    }
    const account = await fetchOnce(`accounts/${bill_details?.account || 'none'}?expand=user`, () =>
      db.collection('accounts').getOne(bill_details.account, {
        expand: 'user',
        requestKey: `accounts/${bill_details?.account || 'none'}?expand=user`,
        signal: request.signal
      })
    )

    if (id === 'new') {
      return {
        bill: bill_details,
        account: account,
        payment: undefined
      }
    }

    const payment_details = await fetchOnce(`payments/${id || 'none'}`, () =>
      db.collection('payments').getOne(id, {
        requestKey: `payments/${id || 'none'}`,
        signal: request.signal
      })
    )

    return {
      bill: bill_details,
      payment: payment_details,
      account: account
    }
  } catch (error) {
    Logger.Error('Failed to fetch payment details', error instanceof Error ? error.message : error)
    return {
      bill: undefined,
      payment: undefined,
      account: undefined
    }
  }
}

const formSchema = z.object({
  records: z.array(z.object().loose()).optional(),
  date: z.date(),
  method: z.string(),
  amount: z.coerce.number(),
  remarks: z.string().optional(),
  transaction: z.string().optional()
})

type IFormSchema = z.infer<typeof formSchema>

export default function PaymentDetails() {
  const { bill, payment, account } = useLoaderData<typeof loader>()
  const total = (bill?.base_charge ?? 0) + (bill?.consumption_charge ?? 0) + (bill?.tax ?? 0)
  const payor_account = account as unknown as Omit<typeof account, 'expand'> & {
    expand?: { user: CollectionRecords['consessioners'] | null }
  }

  const form = useForm<IFormSchema>({
    //@ts-ignore
    resolver: zodResolver(formSchema),
    defaultValues: {
      method: payment?.method,
      amount: payment?.amount ?? total,
      date: new Date(Date.now())
    }
  })

  const navigate = useNavigate()
  const { AlertDialogComponent, confirm } = useAlertDialog()

  async function onSave(values: IFormSchema) {
    const confirmed = await confirm({
      title: 'Confirm Payment',
      description: `Confirm the payment for the bill number ${bill?.id?.toUpperCase()}`
    })

    if (!confirmed) {
      return
    }

    try {
      const client = pb.getInstance()
      const result = await client.collection('payments').create({
        bill: bill?.id!,
        date: values.date,
        amount: values.amount,
        remarks: values?.remarks?.trim(),
        method: values?.method,
        transaction_ref: values?.transaction?.trim()
      })
      await client.collection('receipts').create({
        payor: (account?.expand as any)?.user?.name || account?.account_no,
        subtotal: values.amount,
        account: account?.id,
        payments: [result.id],
        bills: [result.bill],
        method: result.method,
        transaction_ref: result.transaction_ref,
        remarks: result.remarks
      })
      navigate('/billings')
    } catch (error) {
      console.log(error)
      toast.error('Server Error', {
        position: 'top-center'
      })
    }
  }

  console.log(bill?.reading)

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
                  { title: 'Payments', url: '/payments' },
                  { title: 'Pay', active: true }
                ]}
              />
              <div className="flex-1"></div>
              <Button onClick={() => form.handleSubmit(onSave as any)()}>
                <SaveIcon />
                <span>Save</span>
              </Button>
              <Button variant={'outline'} onClick={() => navigate('/billings')}>
                <span>Cancel</span>
              </Button>
            </>
          }
        >
          <div className="px-6 py-4 space-y-2">
            <div className="grid grid-cols-1 md:grid-cols-[450px_1fr] gap-2">
              <div className="flex flex-col gap-2">
                <Card className="sticky top-[1rem]">
                  <CardHeader>
                    <CardTitle>Bill</CardTitle>
                    <CardDescription>Specify the account/meter number</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <Table>
                      <TableBody>
                        <TableRow>
                          <TableCell>Account</TableCell>
                          <TableCell className="text-right uppercase font-semibold">
                            <Button
                              size="sm"
                              variant="link"
                              className="uppercase font-semibold"
                              asChild
                            >
                              <Link to={`/accounts?ref=${bill?.account}`}>
                                <UserIcon />
                                {payor_account?.expand?.user?.name ?? bill?.account}
                              </Link>
                            </Button>
                          </TableCell>
                        </TableRow>
                        <TableRow>
                          <TableCell>Bill</TableCell>
                          <TableCell className="text-right ">
                            <Button
                              size="sm"
                              variant="link"
                              className="uppercase font-semibold"
                              asChild
                            >
                              <Link to={`/billings?ref=${bill?.id}`}>
                                <ReceiptIcon />
                                {bill?.id}
                              </Link>
                            </Button>
                          </TableCell>
                        </TableRow>
                        <TableRow>
                          <TableCell>Reading</TableCell>
                          <TableCell className="text-right ">
                            <Button
                              size="sm"
                              variant="link"
                              className="uppercase font-semibold"
                              asChild
                            >
                              <Link to={`/readings?ref=${bill?.reading!}`}>
                                <PieChartIcon />
                                {bill?.reading}
                              </Link>
                            </Button>
                          </TableCell>
                        </TableRow>
                        <TableRow>
                          <TableCell>Amount</TableCell>
                          <TableCell className="text-right text-lg font-semibold">
                            {convertToCurrency(total, 'en', 'PHP')}
                          </TableCell>
                        </TableRow>
                        <TableRow>
                          <TableCell>Due</TableCell>
                          <TableCell className="text-right">
                            {format(new Date(bill?.due!), 'MMMM dd, yyyy')}
                          </TableCell>
                        </TableRow>
                      </TableBody>
                    </Table>
                  </CardContent>
                </Card>
              </div>
              <div className="flex flex-col gap-2">
                <Card>
                  <CardHeader>
                    <CardTitle>Breakdown</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <Table>
                      <TableBody>
                        <TableRow>
                          <TableCell>Base Cost</TableCell>
                          <TableCell className="text-right">
                            {convertToCurrency(bill?.base_charge ?? 0, 'en', 'PHP')}
                          </TableCell>
                        </TableRow>

                        {(bill?.breakdown as unknown as Array<Record<string, any>>)?.map(
                          (item, idx) => (
                            <TableRow key={idx}>
                              <TableCell>{item.name}</TableCell>
                              <TableCell className="text-right">
                                {convertToCurrency(item.value ?? 0, 'en', 'PHP')}
                              </TableCell>
                            </TableRow>
                          )
                        )}
                      </TableBody>
                      <TableFooter>
                        <TableRow>
                          <TableCell>Amount</TableCell>
                          <TableCell className="text-right text-lg font-semibold">
                            {convertToCurrency(total, 'en', 'PHP')}
                          </TableCell>
                        </TableRow>
                      </TableFooter>
                    </Table>
                  </CardContent>
                </Card>
                <Card>
                  <CardContent className="space-y-2">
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
                      name="transaction"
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
            </div>
          </div>
        </Layout>
      </div>
    </ProtectedRoute>
  )
}
