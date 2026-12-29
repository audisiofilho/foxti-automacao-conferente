// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.
import { describe, expect, it } from 'vitest';
import { landedCosts } from './landed-cost.ts';
import { reais } from './money.ts';
import type { TaxCredits } from './settings.ts';
import { amounts, invoice, item } from './test-builders.ts';

const NO_CREDITS: TaxCredits = { icms: false, pisAndCofins: false, ibsAndCbs: false };
const TOTALS = invoice().totals;

describe('custo de chegada', () => {
  it('soma frete, seguro, despesas, IPI e substituição, e tira o desconto', () => {
    const full = item({
      amounts: amounts({
        product: reais(270),
        discount: reais(10),
        freight: reais(12),
        insurance: reais(1),
        otherExpenses: reais(2),
        ipi: reais(5),
        taxSubstitution: reais(29.7),
      }),
    });
    expect(landedCosts(invoice({ items: [full] }), NO_CREDITS)).toEqual([
      {
        product: reais(270),
        additions: reais(49.7),
        deductions: reais(10),
        total: reais(309.7),
      },
    ]);
  });

  it('não cobra nada pela bonificação nem pelo item fora do total', () => {
    const bonus = item({ cfop: '5910', amounts: amounts({ freight: reais(3) }) });
    const outOfTotal = item({ countsInTotal: false });
    const costs = landedCosts(invoice({ items: [bonus, outOfTotal] }), NO_CREDITS);
    expect(costs.map((cost) => cost.total)).toEqual([0, 0]);
  });

  it('ignora IBS, CBS e IS enquanto a nota não os soma no total', () => {
    const taxed = item({ amounts: amounts({ selectiveTax: reais(2), ibsAndCbs: reais(10) }) });
    const informative = invoice({
      items: [taxed],
      totals: { ...TOTALS, withNewTaxes: reais(100) },
    });
    expect(landedCosts(informative, NO_CREDITS)[0]?.total).toBe(reais(100));
  });

  it('põe IBS, CBS e IS no custo quando a nota passa a cobrar', () => {
    const taxed = item({ amounts: amounts({ selectiveTax: reais(2), ibsAndCbs: reais(10) }) });
    const charged = invoice({ items: [taxed], totals: { ...TOTALS, withNewTaxes: reais(112) } });
    expect(landedCosts(charged, NO_CREDITS)[0]?.total).toBe(reais(112));
    // Quem toma crédito recupera IBS e CBS, mas o Imposto Seletivo nunca volta.
    expect(landedCosts(charged, { ...NO_CREDITS, ibsAndCbs: true })[0]?.total).toBe(reais(102));
  });

  it('só desconta ICMS, PIS e COFINS de quem toma crédito', () => {
    const recoverable = { icms: reais(18), pisAndCofins: reais(9.25) };
    const sale = invoice({ items: [item({ amounts: amounts({ recoverable }) })] });
    expect(landedCosts(sale, NO_CREDITS)[0]?.total).toBe(reais(100));
    expect(landedCosts(sale, { ...NO_CREDITS, icms: true })[0]?.total).toBe(reais(82));
    const allCredits = { icms: true, pisAndCofins: true, ibsAndCbs: true };
    expect(landedCosts(sale, allCredits)[0]?.total).toBe(reais(72.75));
  });

  it('divide pelo valor dos itens o frete que só aparece no total da nota', () => {
    const expensive = item({ amounts: amounts({ product: reais(200) }) });
    const cheap = item({ amounts: amounts({ product: reais(100) }) });
    const bonus = item({ cfop: '5910', amounts: amounts({ product: reais(500) }) });
    const sale = invoice({
      items: [expensive, cheap, bonus],
      totals: { ...TOTALS, freight: reais(10) },
    });
    expect(landedCosts(sale, NO_CREDITS).map((cost) => cost.total)).toEqual([
      reais(206.67),
      reais(103.33),
      0,
    ]);
  });
});
