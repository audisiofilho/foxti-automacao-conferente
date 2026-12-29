// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.

/** Dia no formato AAAA-MM-DD, sem hora nem fuso. A ordem alfabética é a ordem do calendário. */
export type IsoDate = `${number}-${number}-${number}`;

const ISO_DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const MILLISECONDS_IN_DAY = 86_400_000;
const DAYS_IN_WEEK = 7;
const MONDAY = 1;
const WEEKDAYS = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'] as const;

const toUtc = (date: IsoDate): number => Date.parse(`${date}T00:00:00Z`);
const fromUtc = (timestamp: number): IsoDate =>
  new Date(timestamp).toISOString().slice(0, 10) as IsoDate;

/** Aceita "2026-12-29" e "2026-12-29T08:30:00-03:00". Dia que não existe vira null. */
export function parseIsoDate(text: string): IsoDate | null {
  const day = text.trim().slice(0, 10);
  if (!ISO_DATE_PATTERN.test(day)) return null;
  const timestamp = toUtc(day as IsoDate);
  return !Number.isNaN(timestamp) && fromUtc(timestamp) === day ? day : null;
}

export function addDays(date: IsoDate, days: number): IsoDate {
  return fromUtc(toUtc(date) + days * MILLISECONDS_IN_DAY);
}

export function daysBetween(start: IsoDate, end: IsoDate): number {
  return Math.round((toUtc(end) - toUtc(start)) / MILLISECONDS_IN_DAY);
}

/** A semana do comércio começa na segunda-feira. */
export function startOfWeek(date: IsoDate): IsoDate {
  const daysSinceMonday = (weekdayIndex(date) - MONDAY + DAYS_IN_WEEK) % DAYS_IN_WEEK;
  return addDays(date, -daysSinceMonday);
}

export function weekdayName(date: IsoDate): string {
  return WEEKDAYS[weekdayIndex(date)] ?? '';
}

export function formatDate(date: IsoDate): string {
  const [year, month, day] = date.split('-');
  return [day, month, year].join('/');
}

export function formatDayMonth(date: IsoDate): string {
  return formatDate(date).slice(0, 5);
}

function weekdayIndex(date: IsoDate): number {
  return new Date(toUtc(date)).getUTCDay();
}
