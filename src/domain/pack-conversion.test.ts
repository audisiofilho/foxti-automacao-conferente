// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.
import { describe, expect, it } from 'vitest';
import { units } from './money.ts';
import { convertToStock } from './pack-conversion.ts';
import { item, link, measure } from './test-builders.ts';
import { guessPackSize, shelfMeasure } from './units.ts';

const UNIT_BARCODE = '9520000100018';
const OTHER_BARCODE = '9520000100025';
const inUnits = { unit: 'UN', barcode: null };

describe('caixa que vira unidade', () => {
  const boxOf12 = item({ sold: measure('CX', 2), taxed: measure('UN', 24) });

  it('usa a conta que a própria nota traz: 2 caixas são 24 unidades, 12 em cada', () => {
    expect(convertToStock(boxOf12, inUnits, null)).toEqual({
      unitsPerPack: units(12),
      stockQuantity: units(24),
      source: 'invoice',
    });
  });

  it('não converte quando a loja vende pela caixa', () => {
    expect(convertToStock(boxOf12, { unit: 'CX', barcode: null }, null)).toMatchObject({
      unitsPerPack: units(1),
      stockQuantity: units(2),
    });
  });

  it('entende "PC", "und" e "UNIDADE" como a mesma unidade', () => {
    for (const unit of ['PC', 'und', 'UNIDADE', 'Un.']) {
      const pieces = item({ sold: measure('CX', 1), taxed: measure(unit, 6) });
      expect(convertToStock(pieces, inUnits, null)?.stockQuantity, unit).toBe(units(6));
    }
  });

  it('fica com a medida que tem o código de barras do produto', () => {
    const displays = item({
      sold: measure('UN', 2, OTHER_BARCODE),
      taxed: measure('UN', 24, UNIT_BARCODE),
    });
    const target = { unit: 'UN', barcode: UNIT_BARCODE };
    expect(convertToStock(displays, target, null)?.stockQuantity).toBe(units(24));
  });

  it('não confunde pacote com quilo quando o código de barras é o mesmo', () => {
    const sacks = item({
      sold: measure('UN', 10, UNIT_BARCODE),
      taxed: measure('KG', 50, UNIT_BARCODE),
    });
    const target = { unit: 'UN', barcode: UNIT_BARCODE };
    expect(convertToStock(sacks, target, null)?.stockQuantity).toBe(units(10));
  });

  it('não chuta quando a nota só fala em caixa', () => {
    const closedBox = item({ sold: measure('CX', 2), taxed: measure('CX', 2) });
    expect(convertToStock(closedBox, inUnits, null)).toBeNull();
  });

  it('usa o que aprendeu antes, desde que a unidade da loja seja a mesma', () => {
    const closedBox = item({ sold: measure('CX', 2), taxed: measure('CX', 2) });
    const learned = link({ unitsFromInvoice: units(20) });
    expect(convertToStock(closedBox, inUnits, learned)).toMatchObject({
      stockQuantity: units(40),
      source: 'history',
    });
    expect(convertToStock(closedBox, inUnits, { ...learned, stockUnit: 'CX' })).toBeNull();
  });

  it('a correção da loja vale mais do que a nota', () => {
    const corrected = link({ unitsFromInvoice: units(12), unitsFromStore: units(10) });
    expect(convertToStock(boxOf12, inUnits, corrected)).toMatchObject({
      stockQuantity: units(20),
      source: 'store',
    });
  });
});

describe('medida do produto novo', () => {
  it('abre a caixa e fica com a unidade e o código de barras da prateleira', () => {
    const box = item({
      sold: measure('CX', 1, OTHER_BARCODE),
      taxed: measure('UND', 12, UNIT_BARCODE),
    });
    expect(shelfMeasure(box)).toEqual({ unit: 'UN', barcode: UNIT_BARCODE });
  });

  it('mantém a unidade vendida quando o imposto é que está em quilo', () => {
    const sack = item({ sold: measure('UN', 10, UNIT_BARCODE), taxed: measure('KG', 50) });
    expect(shelfMeasure(sack)).toEqual({ unit: 'UN', barcode: UNIT_BARCODE });
  });

  it('lê o palpite da embalagem pela unidade ou pela descrição', () => {
    const guess = (unit: string, description: string): number | null =>
      guessPackSize(item({ sold: measure(unit, 1), description }));
    expect(guess('CX12', 'SABAO')).toBe(12);
    expect(guess('CX', 'SABAO EM PO 800G C/20')).toBe(20);
    expect(guess('FD', 'ARROZ 30X1KG')).toBe(30);
    expect(guess('CX', 'SABAO EM PO 800G')).toBeNull();
  });
});
