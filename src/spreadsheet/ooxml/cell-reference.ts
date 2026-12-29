// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.

const LETTERS_IN_ALPHABET = 26;
const CODE_BEFORE_A = 'A'.charCodeAt(0) - 1;

export interface CellRange {
  firstRow: number;
  lastRow: number;
  firstColumn: number;
  lastColumn: number;
}

/** 1 é A, 27 é AA. */
export function columnName(column: number): string {
  let name = '';
  for (let rest = column; rest > 0; rest = Math.floor((rest - 1) / LETTERS_IN_ALPHABET)) {
    name = String.fromCharCode(CODE_BEFORE_A + ((rest - 1) % LETTERS_IN_ALPHABET) + 1) + name;
  }
  return name;
}

export function columnNumber(name: string): number {
  return Array.from(name).reduce(
    (total, letter) => total * LETTERS_IN_ALPHABET + letter.charCodeAt(0) - CODE_BEFORE_A,
    0,
  );
}

export function cellName(row: number, column: number): string {
  return columnName(column) + String(row);
}

export function columnOfCell(name: string): number {
  return columnNumber(name.replace(/\d+$/, ''));
}

export function parseRange(text: string): CellRange {
  const [first = '', last = first] = text.split(':');
  return {
    firstRow: rowOfCell(first),
    lastRow: rowOfCell(last),
    firstColumn: columnOfCell(first),
    lastColumn: columnOfCell(last),
  };
}

export function formatRange(range: CellRange): string {
  const first = cellName(range.firstRow, range.firstColumn);
  return `${first}:${cellName(range.lastRow, range.lastColumn)}`;
}

function rowOfCell(name: string): number {
  return Number(/\d+$/.exec(name)?.[0] ?? 1);
}
