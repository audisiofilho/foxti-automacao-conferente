// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.
import { parseIsoDate, type IsoDate } from '../domain/calendar.ts';
import { fixedFromFloat, parseFixed } from '../domain/fixed-point.ts';
import { fromExcelDay } from './cell-inputs.ts';
import type { CellValue } from './ooxml/sheet.ts';

const BRAZILIAN_DATE = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/;

/** Leitura que não deu certo. Quem chama sabe a célula e monta o erro. */
export const UNREADABLE = Symbol('valor que não dá para ler');
export type Readable<T> = T | null | typeof UNREADABLE;

export function readText(value: CellValue): string | null {
  switch (value.kind) {
    case 'text':
      return value.text.trim();
    case 'number':
      return String(value.number);
    default:
      return null;
  }
}

/** Aceita o número do Excel e também o que foi digitado como texto: "R$ 1.234,56" ou "12,5". */
export function readDecimal(value: CellValue, decimalPlaces: number): Readable<number> {
  switch (value.kind) {
    case 'blank':
      return null;
    case 'number':
      return fixedFromFloat(value.number, decimalPlaces) ?? UNREADABLE;
    case 'text': {
      const plain = value.text.replace(/R\$|\s/g, '');
      const decimal = plain.includes(',') ? plain.replaceAll('.', '').replace(',', '.') : plain;
      return parseFixed(decimal, decimalPlaces) ?? UNREADABLE;
    }
    case 'error':
      return UNREADABLE;
  }
}

/** 0,3 é o 30% do Excel. Quem digita 30 em uma célula sem formato também quis dizer 30%. */
export function readRate(value: CellValue): Readable<number> {
  const isTypedWithSign = value.kind === 'text' && value.text.trim().endsWith('%');
  const cleaned: CellValue = isTypedWithSign
    ? { kind: 'text', text: value.text.replace('%', '') }
    : value;
  const asPercent = readDecimal(cleaned, 2);
  if (asPercent === null || asPercent === UNREADABLE) return asPercent;
  const isWholePercent = isTypedWithSign || asPercent >= 100;
  return isWholePercent ? asPercent : readDecimal(cleaned, 4);
}

export function readDate(value: CellValue): Readable<IsoDate> {
  switch (value.kind) {
    case 'blank':
      return null;
    case 'number':
      return value.number > 0 ? fromExcelDay(value.number) : UNREADABLE;
    case 'text': {
      const [, day = '', month = '', year = ''] = BRAZILIAN_DATE.exec(value.text.trim()) ?? [];
      const iso = `${year}-${month.padStart(2, '0')}-${day.padStart(2, '0')}`;
      return parseIsoDate(iso) ?? UNREADABLE;
    }
    case 'error':
      return UNREADABLE;
  }
}
