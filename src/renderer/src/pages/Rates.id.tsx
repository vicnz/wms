import Layout from '@/components/layouts/default'
import ProtectedRoute from '@/components/protected-route'
import { AppSidebar } from '@/components/sidebars/default'
import { useLoaderData, useNavigate } from 'react-router-dom'
import pb from '@lib/db'
import { Button } from '@/components/ui/button'
import { SaveIcon, TrashIcon } from 'lucide-react'
import { PageBreadcrumb } from '@/components/breadcrumb'
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle
} from '@/components/ui/card'
import z from 'zod'
import { Controller, useFieldArray, useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Field, FieldLabel } from '@/components/ui/field'
import { useAlertDialog } from '@/hooks/use-alert-dialog'
import db from '@lib/db'
import { toast } from 'react-toastify'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
  InputGroupText
} from '@/components/ui/input-group'

export const loader = async ({ params }) => {
  const db = pb.getInstance()
  const id = params.id

  if (id === 'new') {
    return {
      data: undefined
    }
  }

  try {
    const result = await db.collection('rates').getOne(id, {})
    // return result.items
    let valuesCleaned: { value: number; cost: number }[] = []
    if (result.values) {
      valuesCleaned = (result.values as any)?.map((item) => ({ value: item[0], cost: item[1] }))
    }
    return {
      data: {
        ...result,
        values: valuesCleaned
      }
    }
  } catch (error) {
    console.log(error)
    //@ts-ignore
    return { data: undefined }
  }
}

const formSchema = z.object({
  type: z.string(),
  category: z.string().optional(),
  group: z.string().optional(),
  description: z.string().optional(),
  values: z
    .array(z.object({ value: z.coerce.number(), cost: z.coerce.number() }))
    .min(1)
    .superRefine((values, ctx) => {
      for (let i = 1; i < values.length; i++) {
        if (values[i].value < values[i - 1].value) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: [i, 'value'],
            message: `Value must be greater than or equal to the previous value (${values[i - 1].value})`
          })
          toast.warning('New value or cost must not be less than the previous entry', {
            position: 'bottom-center'
          })
        }
      }
    })
})

type IFormSchema = z.infer<typeof formSchema>

export default function RatesItem() {
  const { data } = useLoaderData<typeof loader>()
  const navigate = useNavigate()
  const { AlertDialogComponent, confirm } = useAlertDialog()

  const form = useForm<IFormSchema>({
    //@ts-ignore
    resolver: zodResolver(formSchema),
    defaultValues: {
      category: data?.category,
      type: data?.type,
      values: data?.values || [],
      description: data?.description,
      group: data?.group
    }
  })

  const fieldValues = useFieldArray({
    control: form.control,
    name: 'values'
  })

  async function onSave(values: IFormSchema) {
    const confirmed = await confirm({
      title: !data ? 'Add Rate' : 'Update Rate',
      description: !data ? 'Creating a new rate guide' : 'Updating rate values and description',
      actionText: !data ? 'Add' : 'Update'
    })

    if (confirmed === true) {
      const client = db.getInstance()
      try {
        if (!data) {
          await client.collection('rates').create({
            type: values.type,
            category: values.category,
            group: values.group,
            description: values?.description?.trim(),
            values: values.values?.map((item) => [item.value, item.cost])
          })
        } else {
          await client.collection('rates').update(data.id, {
            type: values.type,
            category: values.category,
            group: values.group,
            description: values?.description?.trim(),
            values: values.values?.map((item) => [item.value, item.cost])
          })
        }
        navigate(-1)
      } catch (error) {
        console.log(error)
        toast('Server Error', {
          type: 'error',
          position: 'top-center'
        })
        return
      }
    }
  }

  async function onDelete() {
    if (data?.id) {
      const confirmed = await confirm({
        title: 'Delete Rate',
        description: 'Are your sure you want to delete this rate?',
        isDestructive: true
      })

      if (confirmed !== true) {
        return
      }

      try {
        const client = db.getInstance()
        await client.collection('rates').delete(data?.id)
        navigate(-1)
      } catch (error) {
        console.log(error)

        toast('Server Error', {
          type: 'error',
          position: 'top-center'
        })
        return
      }
    }
    return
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
                    { title: 'Rates', url: '/rates' },
                    { title: data?.id.toUpperCase() || 'Register', active: true }
                  ]}
                />

                <div className="flex-1"></div>
                <Button
                  variant={'default'}
                  className="rounded-lg"
                  onClick={() => form.handleSubmit(onSave as any)()}
                >
                  <SaveIcon />
                  <span>Save</span>
                </Button>
                <Button variant={'outline'} className="rounded-lg" onClick={() => navigate(-1)}>
                  <SaveIcon />
                  <span>Cancel</span>
                </Button>
              </>
            }
          >
            <div className="px-6 py-4 space-y-2">
              <div className="grid grid-cols-1 gap-2 md:grid-cols-[1fr_minmax(400px,auto)]">
                <div className="flex flex-col flex-1">
                  <Card className="sticky top-[1rem]">
                    <CardHeader>
                      <CardTitle>Water Rate Charge</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-3">
                      <Controller
                        control={form.control}
                        name="category"
                        render={({ field, fieldState }) => (
                          <Field data-invalid={fieldState.invalid}>
                            <FieldLabel>Category</FieldLabel>
                            <Select {...field} onValueChange={(val) => field.onChange(val)}>
                              <SelectTrigger>
                                <SelectValue placeholder="Select Category" />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value={'consumption'}>Consumption Rate</SelectItem>
                                <SelectItem value={'tax'}>Tax</SelectItem>
                              </SelectContent>
                            </Select>
                          </Field>
                        )}
                      />
                      <Controller
                        control={form.control}
                        name="type"
                        render={({ field, fieldState }) => (
                          <Field data-invalid={fieldState.invalid}>
                            <FieldLabel>Type</FieldLabel>
                            <Select {...field} onValueChange={(val) => field.onChange(val)}>
                              <SelectTrigger>
                                <SelectValue placeholder="Select Type" />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value={'residential'}>Residential</SelectItem>
                                <SelectItem value={'commercial'}>Commercial</SelectItem>
                                <SelectItem value={'institutional'}>Institutional</SelectItem>
                                <SelectItem value={'others'}>Others</SelectItem>
                              </SelectContent>
                            </Select>
                          </Field>
                        )}
                      />
                      <Controller
                        control={form.control}
                        name="group"
                        render={({ field, fieldState }) => (
                          <Field data-invalid={fieldState.invalid}>
                            <FieldLabel>Group</FieldLabel>
                            <Select {...field} onValueChange={(val) => field.onChange(val)}>
                              <SelectTrigger>
                                <SelectValue placeholder="Select Group" />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value={'charges'}>Charges</SelectItem>
                                <SelectItem value={'others'}>Others</SelectItem>
                              </SelectContent>
                            </Select>
                          </Field>
                        )}
                      />
                      <Controller
                        control={form.control}
                        name="description"
                        render={({ field, fieldState }) => (
                          <Field data-invalid={fieldState.invalid}>
                            <FieldLabel>Description</FieldLabel>
                            <Textarea {...field} />
                          </Field>
                        )}
                      />
                    </CardContent>
                    {data && (
                      <CardFooter>
                        <Button className="w-full" variant="destructive" onClick={() => onDelete()}>
                          Delete Rate
                        </Button>
                      </CardFooter>
                    )}
                  </Card>
                </div>
                <div className="flex flex-col gap-2">
                  <Card>
                    <CardHeader>
                      <CardTitle>Rate Values</CardTitle>
                      <CardDescription>
                        Rate values are the quantity/measurement compared against the consumption
                        amount in cost
                      </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-2">
                      {fieldValues.fields?.map((_, idx) => (
                        <div className="flex gap-2 items-center">
                          <Controller
                            control={form.control}
                            name={`values.${idx}.value`}
                            render={({ field, fieldState }) => (
                              <Field data-invalid={fieldState.invalid}>
                                <InputGroup>
                                  <InputGroupAddon>
                                    <InputGroupText className="text-primary">Rate</InputGroupText>
                                  </InputGroupAddon>
                                  <InputGroupInput {...field} type="number" />
                                </InputGroup>
                              </Field>
                            )}
                          />
                          <Controller
                            control={form.control}
                            name={`values.${idx}.cost`}
                            render={({ field, fieldState }) => (
                              <Field data-invalid={fieldState.invalid}>
                                <InputGroup>
                                  <InputGroupAddon>
                                    <InputGroupText className="text-primary">Cost</InputGroupText>
                                  </InputGroupAddon>
                                  <InputGroupInput {...field} type="number" />
                                </InputGroup>
                              </Field>
                            )}
                          />
                          <Button
                            variant={'ghost'}
                            size="icon-sm"
                            onClick={() => fieldValues.remove(idx)}
                          >
                            <TrashIcon />
                          </Button>
                        </div>
                      ))}
                    </CardContent>
                    <CardFooter>
                      <Button
                        className="w-full"
                        variant={'outline'}
                        onClick={() => {
                          fieldValues.append({
                            cost: 0,
                            value: 0
                          })
                        }}
                      >
                        Add Consumption Value
                      </Button>
                    </CardFooter>
                  </Card>
                </div>
              </div>
            </div>
          </Layout>
        </div>
      </ProtectedRoute>
    </>
  )
}
