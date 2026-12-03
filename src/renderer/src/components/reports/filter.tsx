import { loaderData } from '@/pages/Reports'
import { Controller, useForm } from 'react-hook-form'
import { useSearchParams } from 'react-router-dom'
import z from 'zod'
import { ReportType } from './utils'
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '../ui/card'
import { Button } from '../ui/button'
import { RefreshCcwDot } from 'lucide-react'
import { Field, FieldLabel } from '../ui/field'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../ui/select'
import { ToggleGroup, ToggleGroupItem } from '../ui/toggle-group'
import { zodResolver } from '@hookform/resolvers/zod'

const formSchema = z.object({
  year: z.coerce.number(),
  mode: z.string().optional(),
  month: z.coerce.number().min(1).max(12).optional(),
  quarter: z.coerce.number().min(1).max(4).optional()
})

export type FilterSchema = z.infer<typeof formSchema>

export function FilterComponent(props: { data: loaderData }) {
  const currentYear = new Date(Date.now()).getFullYear()
  const { data } = props
  const [_, setSearch] = useSearchParams()

  const form = useForm<z.infer<typeof formSchema>>({
    //@ts-ignore
    resolver: zodResolver(formSchema),
    defaultValues: {
      year: data?.meta?.year ?? currentYear,
      mode: data?.meta?.mode as string,
      month: data?.meta?.month ?? 1,
      quarter: data?.meta?.quarter ?? 1
    }
  })

  function onRegenerate(
    values: Omit<z.infer<typeof formSchema>, 'mode'> & {
      mode: ReportType
    }
  ) {
    setSearch((prev) => {
      const next = new URLSearchParams(prev)
      next.set('year', String(values.year))

      if (values.mode === 'monthly' || values.mode === 'quarterly') {
        next.set('mode', values.mode)
      } else {
        next.delete('mode')
      }

      if (values.mode === 'monthly' && values.month !== undefined) {
        next.set('month', String(values.month))
      } else {
        next.delete('month')
      }

      if (values.mode === 'quarterly' && values.quarter !== undefined) {
        next.set('quarter', String(values.quarter))
      } else {
        next.delete('quarter')
      }

      const date = new Date(Date.now()).toDateString()
      next.set('date', date)

      return next
    })
  }

  const w_mode = form.watch('mode')

  return (
    <Card>
      <CardHeader>
        <CardTitle>Generate Report</CardTitle>
        <CardDescription className="text-xs text-muted-foreground">
          Select Report Filter
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="space-y-2">
          <Controller
            control={form.control}
            name="year"
            render={({ field, fieldState }) => (
              <Field data-invalid={fieldState.invalid}>
                <FieldLabel>Select Year</FieldLabel>
                <Select
                  {...field}
                  value={field.value as any}
                  onValueChange={(val) => {
                    field.onChange(val)
                  }}
                >
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="Select Which Year To Generate" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value={currentYear as any}>{currentYear}</SelectItem>
                    {Array.from({ length: 5 }).map((_, idx) => {
                      const value = currentYear - (idx + 1)
                      return (
                        <SelectItem value={value as any} key={idx}>
                          {value}
                        </SelectItem>
                      )
                    })}
                  </SelectContent>
                </Select>
              </Field>
            )}
          />
          <Controller
            control={form.control}
            name="mode"
            render={({ field, fieldState }) => (
              <Field data-invalid={fieldState.invalid}>
                <FieldLabel>Date Range Mode</FieldLabel>
                <ToggleGroup
                  type="single"
                  variant={'outline'}
                  onValueChange={(e) => field.onChange(e)}
                  value={field.value}
                  defaultValue="year"
                  className="*:data-[slot=toggle-group-item]:px-4! @[767px]/card:flex"
                  size="sm"
                >
                  <ToggleGroupItem value={'quarterly'} className="text-xs">
                    Quarterly
                  </ToggleGroupItem>
                  <ToggleGroupItem value={'monthly'} className="text-xs">
                    Monthly
                  </ToggleGroupItem>
                  <ToggleGroupItem value={'year'} className="text-xs">
                    Entire Year
                  </ToggleGroupItem>
                </ToggleGroup>
              </Field>
            )}
          />
          {w_mode == 'quarterly' && (
            <Controller
              control={form.control}
              name="quarter"
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                  <FieldLabel>Quarter</FieldLabel>
                  <ToggleGroup
                    type="single"
                    variant={'outline'}
                    onValueChange={(e) => field.onChange(e)}
                    value={field.value as any}
                    defaultValue="1"
                    className="*:data-[slot=toggle-group-item]:px-4! @[767px]/card:flex w-full"
                    size="sm"
                  >
                    <ToggleGroupItem value={'1'} className="text-xs">
                      1st
                    </ToggleGroupItem>
                    <ToggleGroupItem value={'2'} className="text-xs">
                      2nd
                    </ToggleGroupItem>
                    <ToggleGroupItem value={'3'} className="text-xs">
                      3rd
                    </ToggleGroupItem>
                    <ToggleGroupItem value={'4'} className="text-xs">
                      4th
                    </ToggleGroupItem>
                  </ToggleGroup>
                </Field>
              )}
            />
          )}
          {w_mode == 'monthly' && (
            <Controller
              control={form.control}
              name="month"
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                  <FieldLabel>Month</FieldLabel>
                  <Select
                    {...field}
                    value={field.value as any}
                    onValueChange={(e) => field.onChange(e)}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select Month" />
                    </SelectTrigger>
                    <SelectContent>
                      {[
                        'January',
                        'February',
                        'March',
                        'April',
                        'May',
                        'June',
                        'July',
                        'August',
                        'September',
                        'October',
                        'November',
                        'December'
                      ].map((item, idx) => (
                        <SelectItem value={(idx + 1).toString()} key={item}>
                          {item}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </Field>
              )}
            />
          )}
        </div>
      </CardContent>
      <CardFooter className="">
        <Button className="w-full" onClick={() => form.handleSubmit(onRegenerate as any)()}>
          <RefreshCcwDot /> Regenerate
        </Button>
      </CardFooter>
    </Card>
  )
}
