'use client'

import { format } from 'date-fns'
import { Calendar as CalendarIcon } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { Calendar } from '@/components/ui/calendar'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'

type DatePickerProps = {
    selectedDate: Date | undefined
    onSelectedDate: (value: Date | undefined) => void
    disabled?: boolean
  }

export function DatePicker(props: DatePickerProps) {
  const {selectedDate: date, onSelectedDate: setDate, disabled} = props;

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          data-empty={!date}
          className="justify-start text-left font-normal data-[empty=true]:text-muted-foreground"
          disabled={disabled}
        >
          <CalendarIcon />
          {date ? format(date, 'PPP') : <span>Pick a date</span>}
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-auto p-0">
        <Calendar
          selected={date}
          onSelect={(val) => {
            setDate(val)
          }}
          mode="single"
          {...(props as any)}
        />
      </PopoverContent>
    </Popover>
  )
}
