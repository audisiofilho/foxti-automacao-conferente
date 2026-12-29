// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.
import { supplierName, type InvoiceIssuer, type InvoiceItem } from './invoice.ts';
import type { PackConversion } from './pack-conversion.ts';
import type { Product, SupplierLink } from './product.ts';
import { isSameUnit } from './units.ts';

export function linksForItem(
  item: InvoiceItem,
  supplierTaxId: string,
  links: readonly SupplierLink[],
): SupplierLink[] {
  return links.filter(
    (link) => link.supplierTaxId === supplierTaxId && link.supplierCode === item.supplierCode,
  );
}

/** O mesmo código pode vir em caixa hoje e em unidade amanhã: a conversão é por unidade da nota. */
export function linkForUnit(
  item: InvoiceItem,
  links: readonly SupplierLink[],
): SupplierLink | null {
  return links.find((link) => isSameUnit(link.invoiceUnit, item.sold.unit)) ?? null;
}

/** Junta o que a nota ensinou com o que a loja já tinha anotado, sem apagar a correção dela. */
export function learnLink(
  item: InvoiceItem,
  issuer: InvoiceIssuer,
  product: Product,
  conversion: PackConversion | null,
  previous: SupplierLink | null,
): SupplierLink {
  const isFromInvoice = conversion?.source === 'invoice';
  return {
    productCode: previous?.productCode ?? product.code,
    supplierTaxId: issuer.taxId,
    supplier: supplierName(issuer),
    supplierCode: item.supplierCode,
    description: item.description,
    invoiceUnit: item.sold.unit,
    stockUnit: product.unit,
    unitsFromInvoice: isFromInvoice
      ? conversion.unitsPerPack
      : (previous?.unitsFromInvoice ?? null),
    unitsFromStore: previous?.unitsFromStore ?? null,
  };
}

export function saveLink(links: readonly SupplierLink[], link: SupplierLink): SupplierLink[] {
  const isSameLink = (other: SupplierLink): boolean =>
    other.supplierTaxId === link.supplierTaxId &&
    other.supplierCode === link.supplierCode &&
    isSameUnit(other.invoiceUnit, link.invoiceUnit);

  return links.some(isSameLink)
    ? links.map((other) => (isSameLink(other) ? link : other))
    : [...links, link];
}
