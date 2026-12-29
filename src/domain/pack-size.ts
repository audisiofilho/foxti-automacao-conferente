// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.
import { multiplyDivide } from './fixed-point.ts';
import type { Money } from './money.ts';

export interface PricePerMeasure {
  measure: 'kg' | 'litro';
  price: Money;
}

const PACK_SIZE = /(\d+(?:[.,]\d+)?)\s*(KG|GR?|LT?|ML)\b/gi;
const THOUSANDTHS = 1000;

/** Quantos gramas ou mililitros cabem em cada unidade escrita no nome do produto. */
const MEASURES: Readonly<Record<string, { measure: PricePerMeasure['measure']; factor: number }>> =
  {
    KG: { measure: 'kg', factor: 1000 },
    G: { measure: 'kg', factor: 1 },
    GR: { measure: 'kg', factor: 1 },
    L: { measure: 'litro', factor: 1000 },
    LT: { measure: 'litro', factor: 1000 },
    ML: { measure: 'litro', factor: 1 },
  };

/**
 * Preço por quilo ou por litro, que a Lei 10.962/2004 (art. 2º-A) manda pôr na etiqueta. O tamanho
 * sai do nome: "Café 250 g" a 12,99 é 51,96 o quilo.
 */
export function pricePerMeasure(name: string, unit: string, price: Money): PricePerMeasure | null {
  if (unit === 'KG') return { measure: 'kg', price };
  const [, amount = '', unitText = ''] = [...name.matchAll(PACK_SIZE)].at(-1) ?? [];
  const known = MEASURES[unitText.toUpperCase()];
  if (!known) return null;
  // Milésimos de grama, para 1,5 L e 0,25 kg virarem inteiros.
  const size = Math.round(Number(amount.replace(',', '.')) * known.factor * THOUSANDTHS);
  if (size <= 0) return null;
  return {
    measure: known.measure,
    price: multiplyDivide(price, THOUSANDTHS * THOUSANDTHS, size) as Money,
  };
}
