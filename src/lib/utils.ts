import {
  endOfMonth,
  endOfYear,
  format,
  startOfMonth,
  startOfYear,
  endOfQuarter,
  startOfQuarter
} from 'date-fns'

import { z } from 'zod'
//checks value if its empty
export function isEmpty(value: unknown): boolean {
  if (value == null) return true

  if (typeof value === 'string') {
    return value.trim().length === 0
  }

  if (Array.isArray(value)) {
    return value.length === 0
  }

  if (value instanceof Set || value instanceof Map) {
    return value.size === 0
  }

  if (typeof value === 'object') {
    const prototype = Object.getPrototypeOf(value)

    // Only treat plain objects (including Object.create(null)) as objects
    // whose keys determine emptiness. Date, File, class instances, etc. are not empty.
    if (prototype === Object.prototype || prototype === null) {
      return Reflect.ownKeys(value).length === 0
    }
  }

  return false
}

export function getMonthName(monthNumber: number, options: { short?: boolean } = {}): string {
  if (!Number.isInteger(monthNumber) || monthNumber < 1 || monthNumber > 12) {
    throw new RangeError(`Invalid month number: ${monthNumber}. Expected 1..12.`)
  }

  // JS Date month is 0-indexed (0..11); day 15 avoids DST/midnight edge cases
  const date = new Date(2026, monthNumber - 1, 15)
  return format(date, options.short ? 'MMM' : 'MMMM')
}

const yearSchema = z
  .string()
  .trim()
  .regex(/^\d{4}$/, 'Year must be a 4-digit string (e.g. "2026")')
  .transform((val) => Number(val))
  .refine((year) => year >= 1900 && year <= 3000, {
    message: 'Year is outside the allowed range'
  })
const monthSchema = z
  .string()
  .trim()
  .regex(/^\d{2}$/, "Month must be a 2 digit number (e.g. '11' or '07')")
  .transform((val) => Number(val))
  .refine((month) => month >= 0 && month <= 12, {
    message: 'Month value must be from 01 - 12'
  })

export function buildDateRange(
  year?: string | null,
  month?: string | null,
  now: Date = new Date()
): { start: Date; end: Date } {
  const parsedYear = year ? yearSchema.safeParse(year) : null
  const parsedMonth = month ? monthSchema.safeParse(month) : null

  // If a month is provided with a valid year, filter to that specific month
  if (parsedYear?.success && parsedMonth?.success) {
    const anchor = new Date(parsedYear.data, parsedMonth.data - 1, 1)
    return {
      start: startOfMonth(anchor),
      end: endOfMonth(anchor)
    }
  }

  // If only a valid year is provided (and no month), filter the entire year
  if (parsedYear?.success && !month) {
    const yearAnchor = new Date(parsedYear.data, 0, 1)
    return {
      start: startOfYear(yearAnchor),
      end: endOfYear(yearAnchor)
    }
  }

  // Default: current month of the current date
  return {
    start: startOfMonth(now),
    end: endOfMonth(now)
  }
}

export const formatPeso = (value: number) =>
  new Intl.NumberFormat('en-PH', {
    style: 'currency',
    currency: 'PHP'
  }).format(value)

export function formatCompactPeso(
  value: number,
  options: { prefixPeso?: boolean; decimals?: number } = {}
): string {
  const { prefixPeso = true, decimals = 1 } = options
  const sign = value < 0 ? '-' : ''
  const abs = Math.abs(value)

  if (abs >= 1_000_000) {
    const millions = Number((abs / 1_000_000).toFixed(decimals))
    return `${sign}${prefixPeso ? '₱' : ''}${millions}M`
  }

  if (abs >= 1_000) {
    // Number(...) removes trailing .0 so 1000 -> "1K" and 1500 -> "1.5K"
    const thousands = Number((abs / 1_000).toFixed(decimals))
    return `${sign}${prefixPeso ? '₱' : ''}${thousands}K`
  }

  return `${sign}${prefixPeso ? '₱' : ''}${abs.toLocaleString('en-PH', {
    maximumFractionDigits: 2
  })}`
}

export type DateRangeMode = 'quarterly' | 'month'

export interface DateRangeParams {
  year: number
  mode?: DateRangeMode
  month?: number // 1 - 12
  quarter?: number // 1 - 4
}

export interface DateRange {
  start: Date
  end: Date
}

export function getDateRange({ year, mode, month, quarter }: DateRangeParams): DateRange {
  if (mode === 'quarterly') {
    if (!quarter || quarter < 1 || quarter > 4) {
      throw new Error("`quarter` must be between 1 and 4 when mode is 'quarterly'.")
    }
    // Q1 -> month index 0 (Jan), Q2 -> 3 (Apr), Q3 -> 6 (Jul), Q4 -> 9 (Oct)
    const quarterAnchor = new Date(year, (quarter - 1) * 3, 1)
    return {
      start: startOfQuarter(quarterAnchor),
      end: endOfQuarter(quarterAnchor)
    }
  }

  if (mode === 'month') {
    if (!month || month < 1 || month > 12) {
      throw new Error("`month` must be between 1 and 12 when mode is 'month'.")
    }
    const monthAnchor = new Date(year, month - 1, 1)
    return {
      start: startOfMonth(monthAnchor),
      end: endOfMonth(monthAnchor)
    }
  }

  const yearAnchor = new Date(year, 0, 1)
  return {
    start: startOfYear(yearAnchor),
    end: endOfYear(yearAnchor)
  }
}

export function getMonthsInQuarter(quarter) {
  if (quarter < 1 || quarter > 4) {
    throw new RangeError('Quarter must be between 1 and 4')
  }
  const startMonth = (quarter - 1) * 3 + 1
  return [startMonth, startMonth + 1, startMonth + 2]
}

const styles = {
  info: 'background: #1e3a8a; color: #eff6ff; font-weight: bold; padding: 2px 6px; border-radius: 3px;',
  warn: 'background: #fef3c7; color: #92400e; border: 1px solid #f59e0b; font-weight: bold; padding: 2px 6px; border-radius: 3px;',
  error:
    'background: #fee2e2; color: #991b1b; border: 1px solid #ef4444; font-weight: bold; padding: 2px 6px; border-radius: 3px;',
  success:
    'background: #dcfce7; color: #166534; border: 1px solid #22c55e; font-weight: bold; padding: 2px 6px; border-radius: 3px;',
  reset: 'background: transparent; color: inherit; font-weight: normal; padding: 0;'
}

function createLogMethod(label, badgeStyle, nativeFn = console.log) {
  return (message, ...rest) => {
    nativeFn(`%c[${label}]:%c ${message}`, badgeStyle, styles.reset, ...rest)
  }
}

export const Logger = {
  Info: createLogMethod('INFO', styles.info),
  Warn: createLogMethod('WARN', styles.warn, console.warn),
  Error: createLogMethod('ERROR', styles.error, console.error),
  Success: createLogMethod('OK', styles.success)
}

export interface CompactNumberOptions {
  /** Maximum decimal places when abbreviated (default: 1, e.g. 1500 -> "1.5K") */
  decimals?: number
  /** Strip trailing ".0" so 1000 -> "1K" instead of "1.0K" (default: true) */
  trimTrailingZero?: boolean
  /** Threshold below which numbers stay unshortened (default: 1000) */
  threshold?: number
}

export function formatCompactNumber(value: number, options: CompactNumberOptions = {}): string {
  const { decimals = 1, trimTrailingZero = true, threshold = 1000 } = options

  if (!Number.isFinite(value)) return '0'

  const sign = value < 0 ? '-' : ''
  const abs = Math.abs(value)

  if (abs < threshold) {
    return `${sign}${abs.toLocaleString('en-US', { maximumFractionDigits: decimals })}`
  }

  const tiers = [
    { unit: 'T', size: 1e12 },
    { unit: 'B', size: 1e9 },
    { unit: 'M', size: 1e6 },
    { unit: 'K', size: 1e3 }
  ]

  const tier = tiers.find((t) => abs >= t.size) ?? tiers[tiers.length - 1]
  const scaled = abs / tier.size

  // Handle boundary rollover like 999.96 -> 1000.0 -> "1K" at next tier
  const factor = 10 ** decimals
  let rounded = Math.round(scaled * factor) / factor

  if (rounded >= 1000 && tier.unit !== 'T') {
    const nextIdx = tiers.indexOf(tier) - 1
    if (nextIdx >= 0) {
      const nextTier = tiers[nextIdx]
      return `${sign}1${nextTier.unit}`
    }
  }

  let formatted = rounded.toFixed(decimals)
  if (trimTrailingZero && decimals > 0) {
    formatted = formatted.replace(/\.?0+$/, '')
  }

  return `${sign}${formatted}${tier.unit}`
}

export function formatBytes(bytes: number, decimals = 1): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B'

  const k = 1024
  const units = ['B', 'KB', 'MB', 'GB', 'TB', 'PB']
  const i = Math.min(Math.floor(Math.log(bytes) / Math.log(k)), units.length - 1)
  const value = bytes / Math.pow(k, i)

  return `${Number(value.toFixed(decimals))} ${units[i]}`
}