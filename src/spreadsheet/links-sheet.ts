// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.
import type { Product, SupplierLink } from '../domain/product.ts';
import { formatCnpj, normalizeTaxId } from '../domain/cnpj.ts';
import { isSameUnit } from '../domain/units.ts';
import { codeCell, formulaCell, quantityCell, textCell } from './cell-inputs.ts';
import { linkedProductFormula } from './formulas.ts';
import type { Workbook } from './ooxml/workbook.ts';
import { SheetTable, type RowInputs } from './sheet-table.ts';
import { LINKS, type LinkField, type StockField } from './tables.ts';

/** A aba De-para. A loja manda em duas colunas: o código do produto e quantas unidades vêm. */
export class LinksSheet {
  readonly #table: SheetTable<LinkField>;
  readonly #stock: SheetTable<StockField>;
  readonly #rows: { row: number; link: SupplierLink }[];

  constructor(workbook: Workbook, stock: SheetTable<StockField>) {
    this.#table = new SheetTable(workbook, LINKS);
    this.#stock = stock;
    this.#rows = this.#table.rows.map((row) => ({ row, link: readLink(this.#table, row) }));
  }

  get links(): SupplierLink[] {
    return this.#rows.map(({ link }) => link);
  }

  save(links: readonly SupplierLink[]): void {
    for (const link of links) {
      const known = this.#rows.find((candidate) => isSameLink(candidate.link, link));
      if (!known) this.#rows.push({ row: this.#table.append(inputsOf(link)), link });
      else if (JSON.stringify(known.link) !== JSON.stringify(link)) {
        this.#table.update(known.row, learnedInputs(link));
        known.link = link;
      }
    }
  }

  refreshFormulas(products: readonly Product[]): void {
    const nameByCode = new Map(products.map((product) => [product.code, product.name]));
    for (const { row, link } of this.#rows) {
      this.#updateProductName(row, nameByCode.get(link.productCode) ?? null);
    }
  }

  #updateProductName(row: number, name: string | null): void {
    const formula = linkedProductFormula(
      (field) => this.#table.reference(row, field),
      (field) => this.#stock.columnReference(field),
    );
    const input = formulaCell(formula, textCell(name ?? 'Não achei este código no Estoque'));
    this.#table.updateFormula(row, 'productName', input);
  }
}

function readLink(table: SheetTable<LinkField>, row: number): SupplierLink {
  const text = (field: LinkField): string => table.text(row, field) ?? '';
  return {
    productCode: text('productCode'),
    supplierTaxId: normalizeTaxId(text('supplierTaxId')),
    supplier: text('supplier'),
    supplierCode: text('supplierCode'),
    description: text('description'),
    invoiceUnit: text('invoiceUnit'),
    stockUnit: text('stockUnit'),
    unitsFromInvoice: table.quantity(row, 'unitsFromInvoice'),
    unitsFromStore: table.quantity(row, 'unitsFromStore'),
  };
}

/** O que a nota ensina. As colunas da loja ficam de fora: o Conferente não escreve nelas. */
function learnedInputs(link: SupplierLink): RowInputs<LinkField> {
  return {
    supplier: textCell(link.supplier),
    description: textCell(link.description),
    stockUnit: textCell(link.stockUnit),
    unitsFromInvoice: quantityCell(link.unitsFromInvoice),
  };
}

function inputsOf(link: SupplierLink): RowInputs<LinkField> {
  return {
    ...learnedInputs(link),
    productCode: codeCell(link.productCode),
    supplierTaxId: textCell(formatCnpj(link.supplierTaxId)),
    supplierCode: textCell(link.supplierCode),
    invoiceUnit: textCell(link.invoiceUnit),
    unitsFromStore: quantityCell(link.unitsFromStore),
  };
}

function isSameLink(a: SupplierLink, b: SupplierLink): boolean {
  return (
    a.supplierTaxId === b.supplierTaxId &&
    a.supplierCode === b.supplierCode &&
    isSameUnit(a.invoiceUnit, b.invoiceUnit)
  );
}
