// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.
import { describe, expect, it } from 'vitest';
import { costInReais, reais } from './money.ts';
import { reviewPrices } from './price-review.ts';
import type { Product } from './product.ts';
import { product } from './test-builders.ts';

const ENDS_IN_9 = { step: 10, ending: 9 };

/** Custo 5,00 e margem de 30% pedem 7,19. */
const coffee = product({
  lastCost: costInReais(5),
  averageCost: costInReais(5),
  salePrice: reais(7.19),
  labelPrice: reais(7.19),
  priceOwner: 'conferente',
});

function review(before: Product, changes: Partial<Product>) {
  const { products, records, labels } = reviewPrices(
    [before],
    [{ ...before, ...changes }],
    ENDS_IN_9,
  );
  return { after: products[0], record: records[0], labels };
}

describe('revisão de preços', () => {
  const increase = { lastCost: costInReais(6), averageCost: costInReais(5.5) };
  const decrease = { lastCost: costInReais(4), averageCost: costInReais(4.2) };

  it('sobe o preço que é do Conferente quando o custo sobe, e pede etiqueta', () => {
    const { after, record, labels } = review(coffee, increase);
    expect(after).toMatchObject({ salePrice: reais(8.59), labelPrice: reais(8.59) });
    expect(record).toMatchObject({
      decision: 'raised',
      costBefore: costInReais(5),
      costAfter: costInReais(6),
      priceBefore: reais(7.19),
      priceAfter: reais(8.59),
    });
    expect(labels).toHaveLength(1);
  });

  it('não baixa sozinho: diz até quanto dá para baixar', () => {
    const { after, record, labels } = review(coffee, decrease);
    expect(after?.salePrice).toBe(reais(7.19));
    expect(record).toMatchObject({ decision: 'could-drop', suggested: reais(6.09) });
    expect(labels).toEqual([]);
  });

  it('nunca troca o preço da loja: avisa quanto o custo novo pede', () => {
    const { after, record, labels } = review({ ...coffee, priceOwner: 'store' }, increase);
    expect(after?.salePrice).toBe(reais(7.19));
    expect(record).toMatchObject({ decision: 'store-kept', suggested: reais(8.59) });
    expect(labels).toEqual([]);
  });

  it('percebe o preço digitado na planilha, passa a ser da loja e faz a etiqueta', () => {
    const typed = { ...coffee, salePrice: reais(6.99) };
    const { after, record, labels } = review(typed, increase);
    expect(after).toMatchObject({
      salePrice: reais(6.99),
      priceOwner: 'store',
      labelPrice: reais(6.99),
    });
    expect(record).toMatchObject({
      decision: 'store-changed',
      priceBefore: reais(7.19),
      priceAfter: reais(6.99),
    });
    expect(labels).toHaveLength(1);
  });

  it('volta a cuidar do preço quando a loja devolve a coluna para o Conferente', () => {
    const returned = { ...coffee, salePrice: reais(6.99), labelPrice: reais(6.99) };
    expect(review(returned, {}).after?.salePrice).toBe(reais(7.19));
  });

  it('acompanha a margem nova que a loja pôs na planilha, mesmo sem nota do produto', () => {
    const higherMargin = { ...coffee, margin: 4000 as Product['margin'] };
    const { after, record } = review(higherMargin, {});
    expect(after?.salePrice).toBe(reais(8.39));
    expect(record).toMatchObject({ decision: 'raised', priceBefore: reais(7.19) });
  });

  it('deixa o produto novo sem preço e sem etiqueta até a loja decidir', () => {
    const { products, records, labels } = reviewPrices(
      [],
      [product({ lastCost: costInReais(5) })],
      ENDS_IN_9,
    );
    expect(products[0]).toMatchObject({ salePrice: null, priceOwner: null });
    expect(records[0]).toMatchObject({ decision: 'needs-price', suggested: reais(7.19) });
    expect(labels).toEqual([]);
  });

  it('põe o preço sugerido quando a loja entrega o produto novo ao Conferente', () => {
    const accepted = product({ lastCost: costInReais(5), priceOwner: 'conferente' });
    const { after, labels } = review(accepted, {});
    expect(after?.salePrice).toBe(reais(7.19));
    expect(labels).toHaveLength(1);
  });

  it('não registra nada quando nada mudou', () => {
    expect(review(coffee, {})).toMatchObject({ record: undefined, labels: [] });
  });
});
