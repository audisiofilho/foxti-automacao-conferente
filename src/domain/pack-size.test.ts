// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.
import { describe, expect, it } from 'vitest';
import { reais } from './money.ts';
import { pricePerMeasure } from './pack-size.ts';

describe('preço por quilo ou por litro', () => {
  const per = (name: string, price: number, unit = 'UN') =>
    pricePerMeasure(name, unit, reais(price));

  it('lê o tamanho escrito no nome', () => {
    expect(per('Café torrado 250 g', 12.99)).toEqual({ measure: 'kg', price: reais(51.96) });
    expect(per('ARROZ BRANCO 1KG', 6.09)).toEqual({ measure: 'kg', price: reais(6.09) });
    expect(per('Óleo de soja 900 ml', 8.29)).toEqual({ measure: 'litro', price: reais(9.21) });
    expect(per('Refrigerante 1,5 L', 6)).toEqual({ measure: 'litro', price: reais(4) });
  });

  it('usa o próprio preço no que é vendido por quilo', () => {
    expect(per('Queijo coalho', 47.89, 'KG')).toEqual({ measure: 'kg', price: reais(47.89) });
  });

  it('não inventa medida que o nome não diz', () => {
    expect(per('Vassoura de palha', 12)).toBeNull();
    expect(per('Pilha AA com 4', 12)).toBeNull();
  });
});
