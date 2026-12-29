// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.
import { describe, expect, it } from 'vitest';
import {
  addDays,
  daysBetween,
  formatDate,
  formatDayMonth,
  parseIsoDate,
  startOfWeek,
  weekdayName,
} from './calendar.ts';

describe('calendário', () => {
  it('lê a data da nota, com ou sem hora, sem mudar o dia por causa do fuso', () => {
    expect(parseIsoDate('2026-12-29T23:50:00-03:00')).toBe('2026-12-29');
    expect(parseIsoDate('2026-12-29')).toBe('2026-12-29');
  });

  it('recusa dia que não existe', () => {
    expect(parseIsoDate('2026-02-30')).toBeNull();
    expect(parseIsoDate('29/12/2026')).toBeNull();
  });

  it('soma dias atravessando mês, ano e ano bissexto', () => {
    expect(addDays('2026-12-29', 28)).toBe('2027-01-26');
    expect(addDays('2028-02-28', 1)).toBe('2028-02-29');
    expect(daysBetween('2026-12-29', '2027-01-26')).toBe(28);
  });

  it('começa a semana na segunda-feira', () => {
    expect(weekdayName('2026-12-29')).toBe('terça');
    expect(startOfWeek('2026-12-29')).toBe('2026-12-28');
    expect(startOfWeek('2027-01-03')).toBe('2026-12-28');
    expect(startOfWeek('2027-01-04')).toBe('2027-01-04');
  });

  it('escreve a data como se escreve no Brasil', () => {
    expect(formatDate('2027-01-05')).toBe('05/01/2027');
    expect(formatDayMonth('2027-01-05')).toBe('05/01');
  });
});
