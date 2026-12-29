// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.
import type { IsoDate } from '../domain/calendar.ts';

const twoDigits = (value: number): string => String(value).padStart(2, '0');

/** O dia no fuso do computador da loja, e não em Londres. */
export function today(now = new Date()): IsoDate {
  const month = twoDigits(now.getMonth() + 1);
  return `${now.getFullYear()}-${month}-${twoDigits(now.getDate())}` as IsoDate;
}

/** "2026-12-29 14h32m10s482": serve para nome de arquivo e fica em ordem na pasta. */
export function timestamp(now = new Date()): string {
  const time = `${twoDigits(now.getHours())}h${twoDigits(now.getMinutes())}m${twoDigits(now.getSeconds())}s`;
  return `${today(now)} ${time}${String(now.getMilliseconds()).padStart(3, '0')}`;
}
