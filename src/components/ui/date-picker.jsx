"use client"

import { useState } from "react"
import { format } from "date-fns"
import { faIR } from "date-fns/locale"
import { LuCalendarDays } from "react-icons/lu"

import { Button } from "@/components/ui/button"
import { Calendar } from "@/components/ui/calendar"
import { useDirection } from "@/components/providers/direction-provider"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import { cn } from "@/lib/utils"

export function DatePicker({
  value,
  defaultValue,
  onValueChange,
  placeholder = "Pick a date",
  disabled,
  className,
  dateFormat = "PPP",
  locale,
  ...props
}) {
  const { dir } = useDirection()
  const [open, setOpen] = useState(false)
  const [internalDate, setInternalDate] = useState(defaultValue)
  const selectedDate = value === undefined ? internalDate : value
  const activeLocale = locale ?? (dir === "rtl" ? faIR : undefined)

  function selectDate(date) {
    if (value === undefined) setInternalDate(date)
    onValueChange?.(date)
    if (date) setOpen(false)
  }

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant="outline"
          disabled={disabled}
          className={cn(
            "w-full justify-start gap-2 text-start font-normal",
            !selectedDate && "text-muted-foreground",
            className,
          )}
          {...props}
        >
          <LuCalendarDays aria-hidden="true" className="size-4 shrink-0" />
          {selectedDate
            ? format(
                selectedDate,
                dateFormat,
                activeLocale ? { locale: activeLocale } : undefined,
              )
            : placeholder}
        </Button>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-auto p-0">
        <Calendar
          mode="single"
          selected={selectedDate}
          onSelect={selectDate}
          locale={activeLocale}
        />
      </PopoverContent>
    </Popover>
  )
}
