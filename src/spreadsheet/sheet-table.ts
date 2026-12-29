// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.
import type { IsoDate } from '../domain/calendar.ts';
import {
  MONEY_DECIMALS,
  QUANTITY_DECIMALS,
  UNIT_COST_DECIMALS,
  type Money,
  type Quantity,
  type Rate,
  type UnitCost,
} from '../domain/money.ts';
import {
  readDate,
  readDecimal,
  readRate,
  readText,
  UNREADABLE,
  type Readable,
} from './cell-readings.ts';
import { BLANK_CELL } from './cell-inputs.ts';
import { cellName, columnName } from './ooxml/cell-reference.ts';
import type { CellInput, CellValue, FormulaInput, Sheet } from './ooxml/sheet.ts';
import type { Workbook } from './ooxml/workbook.ts';
import { fieldsOf, type TableDefinition } from './table-definition.ts';
import { locateHeader } from './header-row.ts';
import { WorkbookProblemError } from './workbook-problem.ts';

/** Quantas das últimas linhas dizem qual é o formato da coluna. */
const ROWS_FOR_STYLE = 25;
/** "=10+5" é só a loja fazendo conta na célula: não depende de outra e pode virar número. */
const SIMPLE_ARITHMETIC = /^[\d\s+\-*/().]+$/;

export type RowInputs<Field extends string> = Partial<Record<Field, CellInput>>;

/**
 * Uma aba vista como tabela. As colunas são achadas pelo título, então a loja pode mudar a ordem,
 * criar outras no meio e escrever nas que são dela: o Conferente só toca nas que conhece.
 */
export class SheetTable<Field extends string> {
  readonly sheet: Sheet;
  readonly headerRow: number;
  readonly #definition: TableDefinition<Field>;
  readonly #columns: ReadonlyMap<Field, number>;
  readonly #styles = new Map<number, string | null>();
  /** Em ordem, com ou sem conteúdo. */
  readonly #rowsBelowHeader: number[];

  constructor(workbook: Workbook, definition: TableDefinition<Field>) {
    this.sheet = workbook.sheet(definition.sheet);
    this.#definition = definition;
    const header = locateHeader(this.sheet, definition);
    this.headerRow = header.row;
    this.#columns = header.columns;
    const totalsRow = this.#totalsRow();
    this.#rowsBelowHeader = this.sheet.worksheet.rowNumbers
      .filter((row) => row > this.headerRow && row !== totalsRow)
      .sort((a, b) => a - b);
  }

  /** Linhas que têm o campo principal preenchido. */
  get rows(): number[] {
    const keyColumn = this.column(this.#definition.keyField);
    return this.#rowsBelowHeader.filter((row) => this.sheet.read(row, keyColumn).kind !== 'blank');
  }

  column(field: Field): number {
    return this.#columns.get(field) ?? 0;
  }

  text(row: number, field: Field): string | null {
    return readText(this.#value(row, field));
  }

  money(row: number, field: Field): Money | null {
    return this.#decimal(row, field, MONEY_DECIMALS) as Money | null;
  }

  quantity(row: number, field: Field): Quantity | null {
    return this.#decimal(row, field, QUANTITY_DECIMALS) as Quantity | null;
  }

  cost(row: number, field: Field): UnitCost | null {
    return this.#decimal(row, field, UNIT_COST_DECIMALS) as UnitCost | null;
  }

  rate(row: number, field: Field): Rate | null {
    return this.#checked(row, field, readRate(this.#value(row, field))) as Rate | null;
  }

  date(row: number, field: Field): IsoDate | null {
    return this.#checked(row, field, readDate(this.#value(row, field)));
  }

  cellName(row: number, field: Field): string {
    return cellName(row, this.column(field));
  }

  /** Como uma fórmula se refere a este campo, na mesma linha. */
  reference(row: number, field: Field): string {
    return this.sheet.table
      ? `${this.#definition.table}[[#This Row],[${this.#header(field)}]]`
      : `$${this.cellName(row, field)}`;
  }

  /** Como uma fórmula se refere à coluna inteira. */
  columnReference(field: Field): string {
    if (this.sheet.table) return `${this.#definition.table}[${this.#header(field)}]`;
    const column = `$${columnName(this.column(field))}$`;
    return `${column}${this.headerRow + 1}:${column}1048576`;
  }

  /** Escreve por cima do valor. Fórmula que a loja criou para outra conta não é apagada. */
  update(row: number, inputs: RowInputs<Field>): void {
    for (const [field, input] of entriesOf(inputs)) {
      if (input.kind !== 'formula') this.#refuseToEraseFormula(row, field);
      this.sheet.write(row, this.column(field), input);
    }
  }

  /** Reescreve a conta do Conferente, com o resultado de hoje, mesmo que alguém a tenha trocado. */
  updateFormula(row: number, field: Field, input: FormulaInput): void {
    this.sheet.write(row, this.column(field), input);
  }

  append(inputs: RowInputs<Field>): number {
    const row = this.#nextRow();
    const { table, worksheet } = this.sheet;
    if (row - 1 > this.headerRow) worksheet.copyRowHeight(row - 1, row);

    const formulas = table?.calculatedColumns ?? new Map<number, string>();
    for (const [column, formula] of formulas) {
      const input: CellInput = { kind: 'formula', formula, result: { kind: 'unknown' } };
      this.sheet.write(row, column, input, this.#styleOf(column));
    }
    for (const field of fieldsOf(this.#definition)) {
      const column = this.column(field);
      const input = inputs[field];
      if (!input && formulas.has(column)) continue;
      this.sheet.write(row, column, input ?? BLANK_CELL, this.#styleOf(column));
    }
    if (this.#rowsBelowHeader.at(-1) !== row) this.#rowsBelowHeader.push(row);
    if (table) table.extendTo(Math.max(table.range.lastRow, row + (table.hasTotalsRow ? 1 : 0)));
    return row;
  }

  #decimal(row: number, field: Field, decimalPlaces: number): number | null {
    return this.#checked(row, field, readDecimal(this.#value(row, field), decimalPlaces));
  }

  #value(row: number, field: Field): CellValue {
    return this.sheet.read(row, this.column(field));
  }

  #header(field: Field): string {
    return this.#definition.columns[field].header;
  }

  #checked<T>(row: number, field: Field, reading: Readable<T>): T | null {
    if (reading !== UNREADABLE) return reading;
    const value = this.#value(row, field);
    throw new WorkbookProblemError({
      kind: 'bad-cell',
      sheet: this.sheet.name,
      cell: this.cellName(row, field),
      column: this.#header(field),
      text: value.kind === 'text' || value.kind === 'error' ? value.text : '',
    });
  }

  #refuseToEraseFormula(row: number, field: Field): void {
    const cell = this.sheet.worksheet.cell(row, this.column(field));
    if (cell?.formula == null || SIMPLE_ARITHMETIC.test(cell.formula)) return;
    throw new WorkbookProblemError({
      kind: 'formula-in-the-way',
      sheet: this.sheet.name,
      cell: this.cellName(row, field),
      column: this.#header(field),
    });
  }

  #totalsRow(): number | null {
    const { table } = this.sheet;
    return table?.hasTotalsRow ? table.range.lastRow : null;
  }

  /** Primeira linha livre depois da última que tem alguma coisa escrita, seja de quem for. */
  #nextRow(): number {
    const lastUsedRow = this.#rowsBelowHeader.findLast((row) => this.#hasContent(row));
    const row = (lastUsedRow ?? this.headerRow) + 1;
    const totalsRow = this.#totalsRow();
    if (row === totalsRow) this.#pushTotalsRowDown(totalsRow);
    return row;
  }

  #pushTotalsRowDown(totalsRow: number): void {
    const below = totalsRow + 1;
    if (this.#hasContent(below)) {
      throw new WorkbookProblemError({
        kind: 'row-in-the-way',
        sheet: this.sheet.name,
        row: below,
      });
    }
    this.sheet.worksheet.moveRow(totalsRow, below);
    this.sheet.table?.extendTo(below);
  }

  #hasContent(row: number): boolean {
    return [...this.sheet.worksheet.cellsOf(row).values()].some(
      (cell) => cell.value !== null || cell.formula !== null,
    );
  }

  /** A linha nova veste o formato que a maioria das últimas tem. Célula pintada à mão não pega. */
  #styleOf(column: number): string | null {
    const known = this.#styles.get(column);
    if (known !== undefined) return known;
    const { worksheet } = this.sheet;
    const counts = new Map<string, number>();
    for (const row of this.#rowsBelowHeader.slice(-ROWS_FOR_STYLE)) {
      const style = worksheet.cell(row, column)?.style;
      if (style) counts.set(style, (counts.get(style) ?? 0) + 1);
    }
    const [mostCommon] = [...counts.entries()].sort(([, a], [, b]) => b - a);
    const style = mostCommon?.[0] ?? worksheet.columnStyle(column);
    this.#styles.set(column, style);
    return style;
  }
}

function entriesOf<Field extends string>(inputs: RowInputs<Field>): [Field, CellInput][] {
  return Object.entries(inputs) as [Field, CellInput][];
}
