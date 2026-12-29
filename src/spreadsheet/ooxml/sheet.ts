// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.
import { joinTextRuns, type SharedStrings } from './shared-strings.ts';
import type { TablePart } from './table-part.ts';
import type { CellXml, Worksheet } from './worksheet.ts';
import { escapeXml, unescapeXml } from './xml-text.ts';

export type CellValue =
  | { kind: 'blank' }
  | { kind: 'text'; text: string }
  | { kind: 'number'; number: number }
  /** #REF!, #N/D, #VALOR!: fórmula quebrada. */
  | { kind: 'error'; text: string };

/** O que o Conferente escreve. O número vai como texto decimal, sem passar por ponto flutuante. */
export type CellInput =
  | { kind: 'blank' }
  | { kind: 'text'; text: string }
  | { kind: 'number'; decimal: string }
  | FormulaInput;

export interface FormulaInput {
  kind: 'formula';
  formula: string;
  /** Valor já calculado, para quem abre a planilha em programa que não refaz as contas. */
  result: CellResult;
}

export type CellResult =
  | { kind: 'text'; text: string }
  | { kind: 'number'; decimal: string }
  /** Resultado que só o Excel sabe calcular, como o de uma coluna criada pelo dono. */
  | { kind: 'unknown' };

const BLANK: CellValue = { kind: 'blank' };

/** Uma aba com leitura e escrita por valor, sem que quem usa precise saber de XML. */
export class Sheet {
  readonly name: string;
  readonly worksheet: Worksheet;
  readonly table: TablePart | null;
  readonly #strings: SharedStrings;

  constructor(name: string, worksheet: Worksheet, strings: SharedStrings, table: TablePart | null) {
    this.name = name;
    this.worksheet = worksheet;
    this.table = table;
    this.#strings = strings;
  }

  read(row: number, column: number): CellValue {
    const cell = this.worksheet.cell(row, column);
    return cell ? this.#valueOf(cell) : BLANK;
  }

  write(row: number, column: number, input: CellInput, style?: string | null): void {
    const styled = style === undefined ? {} : { style };
    switch (input.kind) {
      case 'blank':
        this.worksheet.put(row, column, { value: null, ...styled });
        break;
      case 'number':
        this.worksheet.put(row, column, { value: input.decimal, ...styled });
        break;
      case 'text': {
        const position = String(this.#strings.positionOf(input.text));
        this.worksheet.put(row, column, { type: 's', value: position, ...styled });
        break;
      }
      case 'formula': {
        const formula = escapeXml(input.formula);
        this.worksheet.put(row, column, { formula, ...resultXml(input.result), ...styled });
        break;
      }
    }
  }

  #valueOf(cell: CellXml): CellValue {
    if (cell.value === null) return BLANK;
    switch (cell.type) {
      case 's':
        return textOrBlank(this.#strings.at(Number(cell.value)));
      case 'inlineStr':
        return textOrBlank(joinTextRuns(cell.value));
      case 'str':
        return textOrBlank(unescapeXml(cell.value));
      case 'e':
        return { kind: 'error', text: unescapeXml(cell.value) };
      default:
        return { kind: 'number', number: Number(cell.value) };
    }
  }
}

function textOrBlank(text: string): CellValue {
  return text.trim() === '' ? BLANK : { kind: 'text', text };
}

function resultXml(result: CellResult): { type?: 'str'; value: string | null } {
  switch (result.kind) {
    case 'text':
      return { type: 'str', value: escapeXml(result.text) };
    case 'number':
      return { value: result.decimal };
    case 'unknown':
      return { value: null };
  }
}
