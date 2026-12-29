// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.
import { cellName, columnOfCell, formatRange, parseRange } from './cell-reference.ts';
import { readAttribute, writeAttribute } from './xml-text.ts';

/** Uma célula como está no arquivo. O texto original fica guardado para voltar igual. */
export interface CellXml {
  column: number;
  style: string | null;
  type: string | null;
  formula: string | null;
  /** Fórmula que o Excel guarda uma vez só para várias células. Apagar uma quebra as outras. */
  isSharedFormula: boolean;
  value: string | null;
  source: string;
  isNew: boolean;
}

export interface NewCell {
  type?: 's' | 'str' | 'b';
  formula?: string;
  value: string | null;
  /** Sem estilo, a célula fica com o que já tinha. */
  style?: string | null;
}

interface RowXml {
  attributes: string;
  content: string;
  /** Só existe depois que alguém pede uma célula da linha. */
  cells: Map<number, CellXml> | null;
  isChanged: boolean;
}

const SHEET_DATA = /<sheetData\s*\/>|<sheetData[^>]*>([\s\S]*?)<\/sheetData>/;
const ROW = /<row\b([^>]*?)(?:\/>|>([\s\S]*?)<\/row>)/g;
const CELL = /<c\b([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g;
const FORMULA = /<f\b([^>]*?)(?:\/>|>([\s\S]*?)<\/f>)/;
const FORMULA_WITH_RESULT = /(<f\b[^>]*?(?:\/>|>[^<]*<\/f>))<v\b[^>]*>[^<]*<\/v>/g;
const VALUE = /<v\b[^>]*>([\s\S]*?)<\/v>/;
const INLINE_TEXT = /<is\b[^>]*>([\s\S]*?)<\/is>/;
const DIMENSION = /<dimension ref="([^"]+)"\s*\/>/;
const COLUMN = /<col\b([^>]*?)\/>/g;

/**
 * Uma aba, dividida em linhas. Linha que ninguém mudou é devolvida com o texto original; a
 * alterada é remontada, mas as células vizinhas continuam com o delas.
 */
export class Worksheet {
  readonly #before: string;
  readonly #after: string;
  readonly #rows = new Map<number, RowXml>();

  constructor(xml: string) {
    const sheetData = SHEET_DATA.exec(xml);
    if (!sheetData) throw new Error('A aba não tem a parte de dados (sheetData).');
    this.#before = xml.slice(0, sheetData.index);
    this.#after = xml.slice(sheetData.index + sheetData[0].length);

    let previousRow = 0;
    for (const [, attributes = '', content = ''] of (sheetData[1] ?? '').matchAll(ROW)) {
      const row = Number(readAttribute(attributes, 'r') ?? previousRow + 1);
      this.#rows.set(row, { attributes, content, cells: null, isChanged: false });
      previousRow = row;
    }
  }

  get rowNumbers(): number[] {
    return [...this.#rows.keys()];
  }

  cell(row: number, column: number): CellXml | null {
    return this.cellsOf(row).get(column) ?? null;
  }

  cellsOf(row: number): ReadonlyMap<number, CellXml> {
    const found = this.#rows.get(row);
    return found ? this.#parsedCells(found) : new Map();
  }

  put(row: number, column: number, cell: NewCell): void {
    const target = this.#rowForWriting(row);
    const cells = this.#parsedCells(target);
    const style = cell.style === undefined ? (cells.get(column)?.style ?? null) : cell.style;
    cells.set(column, {
      column,
      style,
      type: cell.type ?? null,
      formula: cell.formula ?? null,
      isSharedFormula: false,
      value: cell.value,
      source: renderCell(cellName(row, column), cell, style),
      isNew: true,
    });
  }

  /** Leva a linha inteira para outro lugar, como o Excel faz com a linha de totais. */
  moveRow(from: number, to: number): void {
    const moved = this.#rows.get(from);
    if (!moved) return;
    const cells = [...this.#parsedCells(moved).values()].map((cell) => ({
      ...cell,
      source: cell.source.replace(/\br="[A-Z]+\d+"/, `r="${cellName(to, cell.column)}"`),
    }));
    this.#rows.delete(from);
    this.#rows.set(to, {
      ...moved,
      cells: new Map(cells.map((cell) => [cell.column, cell])),
      isChanged: true,
    });
  }

  copyRowHeight(from: number, to: number): void {
    const height = readAttribute(this.#rows.get(from)?.attributes ?? '', 'ht');
    if (height !== null) this.setRowHeight(to, Number(height));
  }

  setRowHeight(number: number, points: number): void {
    const row = this.#rowForWriting(number);
    row.attributes = writeAttribute(row.attributes, 'ht', String(points));
    row.attributes = writeAttribute(row.attributes, 'customHeight', '1');
  }

  /** Estilo que a coluna tem na largura de colunas: é o que o Excel usa em célula nova. */
  columnStyle(column: number): string | null {
    for (const [, attributes = ''] of this.#before.matchAll(COLUMN)) {
      const first = Number(readAttribute(attributes, 'min'));
      const last = Number(readAttribute(attributes, 'max'));
      if (column >= first && column <= last) return readAttribute(attributes, 'style');
    }
    return null;
  }

  /**
   * Tira o resultado guardado das fórmulas que não foram reescritas agora. Elas podem depender de
   * uma célula que mudou, e há programa que mostra o número velho em vez de refazer a conta.
   */
  forgetOldResults(): void {
    for (const row of this.#rows.values()) {
      if (row.cells === null) {
        row.content = dropFormulaResults(row.content);
        continue;
      }
      for (const cell of row.cells.values()) {
        if (!cell.isNew) cell.source = dropFormulaResults(cell.source);
      }
      row.isChanged = true;
    }
  }

  toXml(): string {
    const rows = [...this.#rows.entries()]
      .sort(([a], [b]) => a - b)
      .map(([number, row]) => renderRow(number, row))
      .join('');
    return `${this.#withCurrentDimension()}<sheetData>${rows}</sheetData>${this.#after}`;
  }

  #parsedCells(row: RowXml): Map<number, CellXml> {
    row.cells ??= parseCells(row.content);
    return row.cells;
  }

  #rowForWriting(number: number): RowXml {
    let row = this.#rows.get(number);
    if (!row) {
      row = { attributes: '', content: '', cells: new Map(), isChanged: true };
      this.#rows.set(number, row);
    }
    row.isChanged = true;
    return row;
  }

  #withCurrentDimension(): string {
    const dimension = DIMENSION.exec(this.#before);
    if (!dimension?.[1]) return this.#before;
    const range = parseRange(dimension[1]);
    for (const [number, row] of this.#rows) {
      if (!row.isChanged) continue;
      range.lastRow = Math.max(range.lastRow, number);
      range.lastColumn = Math.max(range.lastColumn, ...this.#parsedCells(row).keys());
    }
    return this.#before.replace(DIMENSION, `<dimension ref="${formatRange(range)}"/>`);
  }
}

function parseCells(content: string): Map<number, CellXml> {
  const cells = new Map<number, CellXml>();
  let previousColumn = 0;
  for (const [source, attributes = '', inner = ''] of content.matchAll(CELL)) {
    const name = readAttribute(attributes, 'r');
    const column = name ? columnOfCell(name) : previousColumn + 1;
    const formula = FORMULA.exec(inner);
    cells.set(column, {
      column,
      style: readAttribute(attributes, 's'),
      type: readAttribute(attributes, 't'),
      formula: formula ? (formula[2] ?? '') : null,
      isSharedFormula: readAttribute(formula?.[1] ?? '', 't') === 'shared',
      value: (VALUE.exec(inner) ?? INLINE_TEXT.exec(inner))?.[1] ?? null,
      source,
      isNew: false,
    });
    previousColumn = column;
  }
  return cells;
}

/** Apaga o valor que vem logo depois da fórmula. A fórmula e o formato ficam. */
export function dropFormulaResults(xml: string): string {
  return xml.includes('<f') ? xml.replace(FORMULA_WITH_RESULT, '$1') : xml;
}

function renderRow(number: number, row: RowXml): string {
  if (!row.isChanged) {
    return row.content === ''
      ? `<row${row.attributes}/>`
      : `<row${row.attributes}>${row.content}</row>`;
  }
  // "spans" é só uma dica de desempenho, e fica errada quando a linha ganha célula.
  const attributes = row.attributes.replace(/\sspans="[^"]*"/, '');
  const cells = [...(row.cells?.values() ?? [])]
    .sort((a, b) => a.column - b.column)
    .map((cell) => cell.source)
    .join('');
  return `<row${writeAttribute(attributes, 'r', String(number))}>${cells}</row>`;
}

function renderCell(name: string, cell: NewCell, style: string | null): string {
  const attributes =
    `r="${name}"` + (style ? ` s="${style}"` : '') + (cell.type ? ` t="${cell.type}"` : '');
  const formula = cell.formula === undefined ? '' : `<f>${cell.formula}</f>`;
  const value = cell.value === null ? '' : `<v>${cell.value}</v>`;
  return formula + value === '' ? `<c ${attributes}/>` : `<c ${attributes}>${formula}${value}</c>`;
}
