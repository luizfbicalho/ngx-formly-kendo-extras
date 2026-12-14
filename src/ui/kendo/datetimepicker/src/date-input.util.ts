export interface DateInputParts {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  second: number;
  millisecond: number;
}

const DATE_ONLY_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;

export function assertValidTimeZone(timeZone: string, fieldKey?: string | number | (string | number)[]): void {
  try {
    new Intl.DateTimeFormat('en-US', { timeZone });
  } catch {
    const field = fieldKey != null ? ` on field "${fieldKey}"` : '';
    throw new Error(
      `[ngx-formly-kendo-extras] Invalid timezone "${timeZone}"${field}. Use an IANA name, e.g. "America/Sao_Paulo".`,
    );
  }
}

export function getZonedParts(instant: Date, timeZone: string): DateInputParts {
  const formatter = new Intl.DateTimeFormat('en-US', {
    timeZone,
    hourCycle: 'h23',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    fractionalSecondDigits: 3,
  });
  const parts = formatter.formatToParts(instant).reduce<Record<string, string>>((acc, part) => {
    acc[part.type] = part.value;
    return acc;
  }, {});
  const hour = parts['hour'] === '24' ? 0 : Number(parts['hour']);
  const fraction = (parts['fractionalSecond'] ?? '0').padEnd(3, '0').slice(0, 3);

  return {
    year: Number(parts['year']),
    month: Number(parts['month']),
    day: Number(parts['day']),
    hour,
    minute: Number(parts['minute']),
    second: Number(parts['second']),
    millisecond: Number(fraction),
  };
}

export function getZoneOffsetMinutes(timeZone: string, date: Date): number {
  const parts = getZonedParts(date, timeZone);
  const asUtc = Date.UTC(
    parts.year,
    parts.month - 1,
    parts.day,
    parts.hour,
    parts.minute,
    parts.second,
    parts.millisecond,
  );

  return (asUtc - date.getTime()) / 60000;
}

export function wallClockToUtc(parts: DateInputParts, timeZone: string): Date {
  const target = Date.UTC(
    parts.year,
    parts.month - 1,
    parts.day,
    parts.hour,
    parts.minute,
    parts.second,
    parts.millisecond,
  );
  let guess = target;

  for (let i = 0; i < 3; i++) {
    const offset = getZoneOffsetMinutes(timeZone, new Date(guess));
    const next = target - offset * 60000;
    if (next === guess) {
      break;
    }
    guess = next;
  }

  return new Date(guess);
}

export function toViewDate(instant: Date, timeZone: string): Date {
  const parts = getZonedParts(instant, timeZone);

  return new Date(parts.year, parts.month - 1, parts.day, parts.hour, parts.minute, parts.second, parts.millisecond);
}

export function coerceToDate(value: unknown): Date | null {
  if (value == null || value === '') {
    return null;
  }

  if (value instanceof Date) {
    return Number.isNaN(value.getTime()) ? null : new Date(value.getTime());
  }

  if (typeof value === 'number') {
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? null : date;
  }

  if (typeof value !== 'string') {
    return null;
  }

  const dateOnly = DATE_ONLY_PATTERN.exec(value);
  if (dateOnly) {
    return new Date(Number(dateOnly[1]), Number(dateOnly[2]) - 1, Number(dateOnly[3]));
  }

  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

export function normalizeDateOnly(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

export function toDisplayDate(value: unknown, timeZone: string | undefined, dateOnly: boolean): Date | null {
  if (timeZone != null) {
    assertValidTimeZone(timeZone);
  }

  if (typeof value === 'string') {
    const dateOnlyMatch = DATE_ONLY_PATTERN.exec(value);
    if (dateOnlyMatch) {
      return new Date(Number(dateOnlyMatch[1]), Number(dateOnlyMatch[2]) - 1, Number(dateOnlyMatch[3]));
    }
  }

  const date = coerceToDate(value);
  if (!date) {
    return null;
  }

  let view = timeZone != null ? toViewDate(date, timeZone) : new Date(date.getTime());
  if (dateOnly) {
    view = normalizeDateOnly(view);
  }

  return view;
}
