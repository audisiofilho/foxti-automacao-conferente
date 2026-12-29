// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.
import type { InvoiceItem, Measure } from './invoice.ts';

const SINGLE_UNIT = 'UN';

/** Jeitos diferentes de escrever "unidade" que os fornecedores usam. */
const SINGLE_UNIT_SPELLINGS = new Set([
  'UN',
  'UND',
  'UNI',
  'UNID',
  'UNIDADE',
  'PC',
  'PÇ',
  'PCA',
  'PECA',
  'PEÇA',
]);

const PACKAGE_UNITS = new Set([
  'CX',
  'CXA',
  'CAIXA',
  'FD',
  'FRD',
  'FARDO',
  'DP',
  'DISPLAY',
  'DZ',
  'DUZIA',
  'CT',
  'CARTELA',
  'EMB',
  'KIT',
  'PLT',
  'PALETE',
]);

/** "CX12", "cx" e "CX " são a mesma embalagem. */
export function normalizeUnit(unit: string): string {
  const letters = unit
    .trim()
    .toUpperCase()
    .replace(/[\d\s./-]+/g, '');
  return SINGLE_UNIT_SPELLINGS.has(letters) ? SINGLE_UNIT : letters;
}

export function isSameUnit(a: string, b: string): boolean {
  return normalizeUnit(a) === normalizeUnit(b);
}

export function isPackage(unit: string): boolean {
  return PACKAGE_UNITS.has(normalizeUnit(unit));
}

/** Como um produto novo fica no estoque: na medida da prateleira, se a nota disser qual é. */
export function shelfMeasure(item: InvoiceItem): Pick<Measure, 'unit' | 'barcode'> {
  const { sold, taxed } = item;
  const opensIntoUnits =
    normalizeUnit(taxed.unit) === SINGLE_UNIT && taxed.quantity > sold.quantity;
  const [shelf, other] = isPackage(sold.unit) || opensIntoUnits ? [taxed, sold] : [sold, taxed];
  const isSamePack = sold.quantity === taxed.quantity;
  return {
    unit: normalizeUnit(shelf.unit),
    barcode: shelf.barcode ?? (isSamePack ? other.barcode : null),
  };
}

const PACK_SIZE_IN_UNIT = /^(?:CX|FD|FARDO|CAIXA|DP)[\s./-]*(\d{1,3})$/;
const PACK_SIZE_IN_DESCRIPTION =
  /\b(?:C\/|COM |CX |FD |CX\/|FD\/)\s?(\d{1,3})\b|\b(\d{1,3})\s?X\s?\d/;

/** Quantas unidades parecem vir na embalagem, pelo texto. É só palpite: serve para perguntar melhor. */
export function guessPackSize(item: InvoiceItem): number | null {
  const fromUnit = PACK_SIZE_IN_UNIT.exec(item.sold.unit.trim().toUpperCase())?.[1];
  const inDescription = PACK_SIZE_IN_DESCRIPTION.exec(item.description.toUpperCase());
  const guess = Number(fromUnit ?? inDescription?.[1] ?? inDescription?.[2]);
  return guess > 1 ? guess : null;
}
