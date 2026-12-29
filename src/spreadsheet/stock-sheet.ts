// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.
import { stockValue, ZERO_QUANTITY, type UnitCost } from '../domain/money.ts';
import { suggestPrice, type PriceRounding } from '../domain/pricing.ts';
import { productStatus } from '../domain/product-status.ts';
import type { PriceOwner, Product } from '../domain/product.ts';
import {
  codeCell,
  costCell,
  dateCell,
  formulaCell,
  moneyCell,
  quantityCell,
  rateCell,
  textCell,
  wholeNumberCell,
} from './cell-inputs.ts';
import { STATUS_TEXT, statusFormula, suggestedPriceFormula } from './formulas.ts';
import type { Workbook } from './ooxml/workbook.ts';
import { SheetTable, type RowInputs } from './sheet-table.ts';
import { writeSummary } from './summary-boxes.ts';
import { STOCK, type StockField } from './tables.ts';
import { WorkbookProblemError } from './workbook-problem.ts';

const DEFAULT_UNIT = 'UN';
const NO_COST = 0 as UnitCost;
const PRICE_OWNER_TEXT: Readonly<Record<PriceOwner, string>> = {
  conferente: 'Conferente',
  store: 'Loja',
};

interface StockRow {
  row: number;
  product: Product;
}

export class StockSheet {
  readonly table: SheetTable<StockField>;
  readonly #rounding: PriceRounding;
  readonly #rows: Map<string, StockRow>;

  constructor(workbook: Workbook, rounding: PriceRounding) {
    this.table = new SheetTable(workbook, STOCK);
    this.#rounding = rounding;
    this.#rows = this.#readRows();
  }

  get products(): Product[] {
    return [...this.#rows.values()].map(({ product }) => product);
  }

  /** Escreve só as células que mudaram. Produto que não está na planilha ganha uma linha. */
  save(products: readonly Product[]): void {
    for (const product of products) {
      const known = this.#rows.get(product.code);
      const row = known ? known.row : this.table.append(inputsOf(product));
      if (known) this.table.update(row, changedInputs(known.product, product));
      this.#rows.set(product.code, { row, product });
    }
  }

  refreshFormulas(): void {
    for (const { row, product } of this.#rows.values()) this.#updateFormulas(row, product);
    this.#updateSummary();
  }

  #readRows(): Map<string, StockRow> {
    const rows = new Map<string, StockRow>();
    for (const row of this.table.rows) {
      const product = readProduct(this.table, row);
      const repeated = rows.get(product.code);
      if (repeated) {
        throw new WorkbookProblemError({
          kind: 'repeated-code',
          sheet: STOCK.sheet,
          code: product.code,
          cells: [repeated.row, row].map((number) => this.table.cellName(number, 'code')),
        });
      }
      rows.set(product.code, { row, product });
    }
    return rows;
  }

  #updateFormulas(row: number, product: Product): void {
    const reference = (field: StockField): string => this.table.reference(row, field);
    const suggested = suggestPrice(product, this.#rounding);
    const status = STATUS_TEXT[productStatus(product, suggested)];
    this.table.updateFormula(
      row,
      'suggestedPrice',
      formulaCell(suggestedPriceFormula(reference, this.#rounding), moneyCell(suggested)),
    );
    this.table.updateFormula(
      row,
      'status',
      formulaCell(statusFormula(reference), textCell(status)),
    );
  }

  #updateSummary(): void {
    const column = (field: StockField): string => this.table.columnReference(field);
    const { products } = this;
    const countStatus = (text: string): { formula: string; count: number } => ({
      formula: `COUNTIF(${column('status')},"${text}")`,
      count: products.filter(
        (product) =>
          STATUS_TEXT[productStatus(product, suggestPrice(product, this.#rounding))] === text,
      ).length,
    });
    const restock = countStatus(STATUS_TEXT.restock);
    const withoutPrice = countStatus(STATUS_TEXT['needs-price']);
    const value = stockValue(
      products.map(({ quantity, averageCost }) => ({ quantity, cost: averageCost ?? NO_COST })),
    );
    const totalValue = `ROUND(SUMPRODUCT(${column('quantity')},${column('averageCost')}),2)`;
    writeSummary(this.table, [
      formulaCell(`COUNTA(${column('code')})`, wholeNumberCell(products.length)),
      formulaCell(totalValue, moneyCell(value)),
      formulaCell(restock.formula, wholeNumberCell(restock.count)),
      formulaCell(withoutPrice.formula, wholeNumberCell(withoutPrice.count)),
    ]);
  }
}

function readProduct(table: SheetTable<StockField>, row: number): Product {
  return {
    code: table.text(row, 'code') ?? '',
    barcode: table.text(row, 'barcode'),
    name: table.text(row, 'name') ?? '',
    category: table.text(row, 'category'),
    unit: table.text(row, 'unit') ?? DEFAULT_UNIT,
    quantity: table.quantity(row, 'quantity') ?? ZERO_QUANTITY,
    minimum: table.quantity(row, 'minimum'),
    lastCost: table.cost(row, 'lastCost'),
    averageCost: table.cost(row, 'averageCost'),
    margin: table.rate(row, 'margin'),
    salePrice: table.money(row, 'salePrice'),
    priceOwner: readPriceOwner(table.text(row, 'priceOwner')),
    labelPrice: table.money(row, 'labelPrice'),
    supplier: table.text(row, 'supplier'),
    lastEntry: table.date(row, 'lastEntry'),
  };
}

/** Na dúvida, o preço é da loja: assim o programa nunca troca o que não devia. */
function readPriceOwner(text: string | null): PriceOwner | null {
  if (text === null) return null;
  const isConferente = text.toLowerCase() === PRICE_OWNER_TEXT.conferente.toLowerCase();
  return isConferente ? 'conferente' : 'store';
}

function inputsOf(product: Product): RowInputs<StockField> {
  return {
    code: codeCell(product.code),
    barcode: textCell(product.barcode),
    name: textCell(product.name),
    category: textCell(product.category),
    unit: textCell(product.unit),
    quantity: quantityCell(product.quantity),
    minimum: quantityCell(product.minimum),
    lastCost: costCell(product.lastCost),
    averageCost: costCell(product.averageCost),
    margin: rateCell(product.margin),
    salePrice: moneyCell(product.salePrice),
    priceOwner: textCell(product.priceOwner && PRICE_OWNER_TEXT[product.priceOwner]),
    labelPrice: moneyCell(product.labelPrice),
    supplier: textCell(product.supplier),
    lastEntry: dateCell(product.lastEntry),
  };
}

function changedInputs(before: Product, after: Product): RowInputs<StockField> {
  const previous = inputsOf(before);
  const changed = Object.entries(inputsOf(after)).filter(
    ([field, input]) => JSON.stringify(input) !== JSON.stringify(previous[field as StockField]),
  );
  return Object.fromEntries(changed);
}
