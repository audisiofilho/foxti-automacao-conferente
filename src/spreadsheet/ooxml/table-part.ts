// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.
import { formatRange, parseRange, type CellRange } from './cell-reference.ts';
import { readAttribute, unescapeXml, writeAttribute } from './xml-text.ts';

const TABLE = /<table\b([^>]*)>/;
const AUTO_FILTER = /<autoFilter\b([^>]*?)(\/?)>/;
const TABLE_COLUMN = /<tableColumn\b([^>]*?)(?:\/>|>([\s\S]*?)<\/tableColumn>)/g;
const CALCULATED_FORMULA = /<calculatedColumnFormula\b[^>]*>([\s\S]*?)<\/calculatedColumnFormula>/;

/** A "tabela" do Excel em volta dos dados: é ela que dá filtro, faixas e nome às colunas. */
export class TablePart {
  readonly path: string;
  #xml: string;

  constructor(path: string, xml: string) {
    this.path = path;
    this.#xml = xml;
  }

  get range(): CellRange {
    return parseRange(readAttribute(TABLE.exec(this.#xml)?.[1] ?? '', 'ref') ?? 'A1');
  }

  /** O dono pode ligar a "linha de totais" no Excel. Ela tem que continuar por último. */
  get hasTotalsRow(): boolean {
    return Number(readAttribute(TABLE.exec(this.#xml)?.[1] ?? '', 'totalsRowCount') ?? 0) > 0;
  }

  /** Fórmulas que o Excel repete sozinho em cada linha nova, inclusive nas colunas do dono. */
  get calculatedColumns(): Map<number, string> {
    const formulas = new Map<number, string>();
    let column = this.range.firstColumn;
    for (const [, , content = ''] of this.#xml.matchAll(TABLE_COLUMN)) {
      const formula = CALCULATED_FORMULA.exec(content)?.[1];
      if (formula !== undefined) formulas.set(column, unescapeXml(formula));
      column += 1;
    }
    return formulas;
  }

  extendTo(lastRow: number): void {
    const range = { ...this.range, lastRow };
    const rowsBelowFilter = this.hasTotalsRow ? 1 : 0;
    const filterRange = { ...range, lastRow: lastRow - rowsBelowFilter };
    this.#xml = this.#xml
      .replace(
        TABLE,
        (_match, attributes: string) =>
          `<table${writeAttribute(attributes, 'ref', formatRange(range))}>`,
      )
      .replace(
        AUTO_FILTER,
        (_match, attributes: string, slash: string) =>
          `<autoFilter${writeAttribute(attributes, 'ref', formatRange(filterRange))}${slash}>`,
      );
  }

  toXml(): string {
    return this.#xml;
  }
}
