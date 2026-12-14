import {
  assertValidTimeZone,
  coerceToDate,
  getZoneOffsetMinutes,
  normalizeDateOnly,
  toDisplayDate,
  toViewDate,
  wallClockToUtc,
} from './date-input.util';

const parts = (year: number, month: number, day: number, hour = 0, minute = 0) => ({
  year,
  month,
  day,
  hour,
  minute,
  second: 0,
  millisecond: 0,
});

describe('date-input.util', () => {
  it('returns 0 offset for UTC', () => {
    expect(getZoneOffsetMinutes('UTC', new Date('2026-07-01T12:00:00Z'))).toBe(0);
  });

  it('returns -180 for America/Sao_Paulo', () => {
    expect(getZoneOffsetMinutes('America/Sao_Paulo', new Date('2026-07-01T12:00:00Z'))).toBe(-180);
  });

  it('converts a São Paulo wall clock to UTC', () => {
    expect(wallClockToUtc(parts(2026, 12, 14, 14, 30), 'America/Sao_Paulo').toISOString()).toBe(
      '2026-12-14T17:30:00.000Z',
    );
  });

  it('converts a Tokyo wall clock to UTC', () => {
    expect(wallClockToUtc(parts(2026, 12, 14, 14, 30), 'Asia/Tokyo').toISOString()).toBe('2026-12-14T05:30:00.000Z');
  });

  it('converts date-only midnight in São Paulo to UTC', () => {
    expect(wallClockToUtc(parts(2026, 12, 14), 'America/Sao_Paulo').toISOString()).toBe('2026-12-14T03:00:00.000Z');
  });

  it('renders a UTC instant as the zone wall clock', () => {
    const view = toViewDate(new Date('2026-12-14T17:30:00.000Z'), 'America/Sao_Paulo');
    expect([view.getFullYear(), view.getMonth() + 1, view.getDate(), view.getHours(), view.getMinutes()]).toEqual([
      2026, 12, 14, 14, 30,
    ]);
  });

  it('handles the DST spring-forward gap', () => {
    const view = toViewDate(wallClockToUtc(parts(2026, 3, 8, 2, 30), 'America/New_York'), 'America/New_York');
    expect([view.getHours(), view.getMinutes()]).toEqual([3, 30]);
  });

  it('picks one of the two DST overlap instants', () => {
    const iso = wallClockToUtc(parts(2026, 11, 1, 1, 30), 'America/New_York').toISOString();
    expect(['2026-11-01T05:30:00.000Z', '2026-11-01T06:30:00.000Z']).toContain(iso);
  });

  it('parses date-only strings as local midnight', () => {
    const value = coerceToDate('2026-12-14');
    expect([value.getFullYear(), value.getMonth() + 1, value.getDate(), value.getHours()]).toEqual([2026, 12, 14, 0]);
  });

  it('returns null for invalid input', () => {
    expect(coerceToDate('not-a-date')).toBeNull();
    expect(coerceToDate('')).toBeNull();
    expect(coerceToDate(undefined)).toBeNull();
  });

  it('normalizes to local midnight', () => {
    expect(normalizeDateOnly(new Date(2026, 11, 14, 15, 30)).getHours()).toBe(0);
  });

  it('converts to display date with timezone and date-only', () => {
    const view = toDisplayDate('2026-12-14T17:30:00.000Z', 'America/Sao_Paulo', true);
    expect([view.getFullYear(), view.getMonth() + 1, view.getDate(), view.getHours()]).toEqual([2026, 12, 14, 0]);
  });

  it('treats date-only strings as midnight in the configured zone', () => {
    const dateOnly = toDisplayDate('2026-12-14', 'America/New_York', true);
    expect([dateOnly.getFullYear(), dateOnly.getMonth() + 1, dateOnly.getDate(), dateOnly.getHours()]).toEqual([
      2026, 12, 14, 0,
    ]);

    const dateTime = toDisplayDate('2026-12-14', 'Asia/Tokyo', false);
    expect([dateTime.getFullYear(), dateTime.getMonth() + 1, dateTime.getDate(), dateTime.getHours()]).toEqual([
      2026, 12, 14, 0,
    ]);
  });

  it('coerces epoch, ISO and London offsets', () => {
    expect(coerceToDate(0).getTime()).toBe(0);
    expect(coerceToDate('2026-12-14T17:30:00.000Z').toISOString()).toBe('2026-12-14T17:30:00.000Z');
    expect(getZoneOffsetMinutes('Europe/London', new Date('2026-01-15T12:00:00Z'))).toBe(0);
    expect(getZoneOffsetMinutes('Europe/London', new Date('2026-07-15T12:00:00Z'))).toBe(60);
  });

  it('rejects an invalid IANA zone and includes the field key', () => {
    expect(() => assertValidTimeZone('Mars/Olympus', 'startDate')).toThrow(/on field "startDate"/);
  });

  it('rejects an empty timezone instead of treating it as off', () => {
    expect(() => toDisplayDate('2026-12-14', '', false)).toThrow();
  });
});
