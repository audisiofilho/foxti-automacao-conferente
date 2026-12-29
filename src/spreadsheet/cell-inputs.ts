// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.
import { addDays, daysBetween, type IsoDate } from '../domain/calendar.ts';
import {
  MONEY_DECIMALS,
  QUANTITY_DECIMALS,
  RATE_DECIMALS,
  UNIT_COST_DECIMALS,
  type Money,
  type Quantity,
  type Rate,
  type UnitCost,
} from '../domain/money.ts';
import type { CellInput, CellResult, FormulaInput } from './ooxml/sheet.ts';

/** O Excel conta os dias a partir daqui (dia 1 = 31/12/1899, com o 29/02/1900 que não existiu). */
const EXCEL_DAY_ZERO: IsoDate = '1899-12-30';
const PERCENT_DECIMALS = 2;

export const BLANK_CELL: CellInput = { kind: 'blank' };

export function textCell(text: string | null): CellInput {
  return text === null || text === '' ? BLANK_CELL : { kind: 'text', text };
}

/** Código só de algarismos vai como número, para a coluna ordenar 2 antes de 10. */
export function codeCell(code: string): CellInput {
  const isPlainNumber = /^[1-9]\d{0,14}$/.test(code);
  return isPlainNumber ? { kind: 'number', decimal: code } : { kind: 'text', text: code };
}

export const wholeNumberCell = (value: number): CellInput => ({
  kind: 'number',
  decimal: String(value),
});
export const moneyCell = (value: Money | null): CellInput => decimalCell(value, MONEY_DECIMALS);
export const costCell = (value: UnitCost | null): CellInput =>
  decimalCell(value, UNIT_COST_DECIMALS);
export const quantityCell = (value: Quantity | null): CellInput =>
  decimalCell(value, QUANTITY_DECIMALS);
/** No Excel, 30% é 0,3. */
export const rateCell = (value: Rate | null): CellInput =>
  decimalCell(value, RATE_DECIMALS + PERCENT_DECIMALS);
export const dateCell = (value: IsoDate | null): CellInput =>
  value === null ? BLANK_CELL : wholeNumberCell(toExcelDay(value));

export function formulaCell(formula: string, result: CellInput): FormulaInput {
  return { kind: 'formula', formula, result: toResult(result) };
}

export function toExcelDay(date: IsoDate): number {
  return daysBetween(EXCEL_DAY_ZERO, date);
}

export function fromExcelDay(day: number): IsoDate {
  return addDays(EXCEL_DAY_ZERO, Math.floor(day));
}

function toResult(input: CellInput): CellResult {
  switch (input.kind) {
    case 'number':
    case 'text':
      return input;
    case 'blank':
      return { kind: 'text', text: '' };
    case 'formula':
      return input.result;
  }
}

function decimalCell(value: number | null, decimalPlaces: number): CellInput {
  return value === null
    ? BLANK_CELL
    : { kind: 'number', decimal: decimalText(value, decimalPlaces) };
}

/** 1299 com duas casas é "12.99". O texto sai do inteiro, sem passar por ponto flutuante. */
function decimalText(value: number, decimalPlaces: number): string {
  const digits = String(Math.abs(value)).padStart(decimalPlaces + 1, '0');
  const text = `${digits.slice(0, -decimalPlaces)}.${digits.slice(-decimalPlaces)}`;
  return (value < 0 ? '-' : '') + text.replace(/\.?0+$/, '');
}
