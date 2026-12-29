// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.
import { describe, expect, it } from 'vitest';
import { costInReais, percent, reais, units } from '../domain/money.ts';
import type { StoreState } from '../domain/product.ts';
import type { Receipt } from '../domain/receipt.ts';
import { reviewPrices } from '../domain/price-review.ts';
import { SAMPLE_SETTINGS, SAMPLE_STORE } from '../sample-store/catalog.ts';
import { sampleNotes, type SampleNoteId } from '../sample-store/sample-notes.ts';
import { conferNote, type Conference } from './confer-note.ts';

const TODAY = '2026-12-29';
const NOTES = sampleNotes(TODAY);

function confer(id: SampleNoteId, store: StoreState = SAMPLE_STORE): Conference {
  const xml = NOTES.find((note) => note.id === id)?.xml ?? '';
  return conferNote(new TextEncoder().encode(xml), store, SAMPLE_SETTINGS.store, TODAY);
}

function accept(id: SampleNoteId): Receipt {
  const conference = confer(id);
  if (conference.status !== 'accepted') throw new Error(`A nota "${id}" devia entrar.`);
  return conference.receipt;
}

const productIn = (receipt: Receipt, code: string) =>
  receipt.products.find((product) => product.code === code);
const priceIn = (receipt: Receipt, code: string) =>
  receipt.prices.find((price) => price.code === code);

/** Contas feitas na ponta do lápis, a partir dos valores impressos nas notas de exemplo. */
describe('notas de exemplo', () => {
  it('a loja começa com todos os preços em dia', () => {
    const { records, labels } = reviewPrices(
      SAMPLE_STORE.products,
      SAMPLE_STORE.products,
      SAMPLE_SETTINGS.store.pricing.rounding,
    );
    expect({ records, labels }).toEqual({ records: [], labels: [] });
  });

  it('compra da semana: converte fardo e caixa, ajusta dois preços e respeita o da loja', () => {
    const receipt = accept('groceries');
    expect(
      receipt.items.map((item) => [item.item.sold.quantity, item.conversion.stockQuantity]),
    ).toEqual([
      [units(3), units(30)],
      [units(2), units(20)],
      [units(1), units(20)],
      [units(1), units(20)],
      [units(1), units(12)],
    ]);
    // Feijão: 124,00 ÷ 20 = 6,20. Médio: (9 × 5,80 + 124,00) ÷ 29 = 6,0759. 6,20 ÷ 0,72 = 8,61.
    expect(productIn(receipt, '2')).toMatchObject({
      quantity: units(29),
      lastCost: costInReais(6.2),
      averageCost: costInReais(6.0759),
      salePrice: reais(8.69),
    });
    // Café: 219,52 ÷ 20 = 10,976, 12% acima de 9,80. O preço 12,99 é da loja.
    expect(productIn(receipt, '3')).toMatchObject({
      lastCost: costInReais(10.976),
      salePrice: reais(12.99),
    });
    expect(receipt.notices).toContainEqual({
      kind: 'store-price-kept',
      code: '3',
      name: 'Café torrado Bule Azul 250 g',
      price: reais(12.99),
      suggested: reais(15.29),
      margin: percent(15.5),
    });
    // Óleo: 118,72 ÷ 20 = 5,936. 5,936 ÷ 0,72 = 8,24.
    expect(priceIn(receipt, '5')).toMatchObject({
      priceBefore: reais(7.79),
      priceAfter: reais(8.29),
    });
    expect(productIn(receipt, '19')).toMatchObject({ category: 'Mercearia', salePrice: null });
    // 627,54 em três boletos iguais.
    expect(receipt.bills.map((bill) => [bill.dueOn, bill.amount])).toEqual([
      ['2027-01-25', reais(209.18)],
      ['2027-02-08', reais(209.18)],
      ['2027-02-22', reais(209.18)],
    ]);
  });

  it('bebidas: põe frete, ICMS-ST e FCP-ST no custo de cada garrafa', () => {
    const receipt = accept('drinks');
    // 270,00 + 12,00 + 24,30 + 5,40 = 311,70 em 60 garrafas.
    expect(receipt.items[0]).toMatchObject({
      cost: { product: reais(270), additions: reais(41.7), total: reais(311.7) },
      unitCost: costInReais(5.195),
    });
    // 96,00 + 8,00 + 8,16 = 112,16 em 120 garrafinhas.
    expect(receipt.items[1]?.unitCost).toBe(costInReais(0.9347));
    expect(priceIn(receipt, '9')?.priceAfter).toBe(reais(7.69));
    expect(priceIn(receipt, '10')).toMatchObject({
      decision: 'could-drop',
      priceAfter: reais(1.49),
      suggested: reais(1.39),
    });
    expect(receipt.bills.map((bill) => bill.amount)).toEqual([reais(211.93), reais(211.93)]);
  });

  it('laticínios: tira o desconto, vende queijo por quilo e guarda as validades', () => {
    const receipt = accept('dairy');
    // (209,28 − 5,28) ÷ 48 = 4,25.
    expect(productIn(receipt, '11')).toMatchObject({
      quantity: units(58),
      lastCost: costInReais(4.25),
    });
    // Queijo sem código de barras, reconhecido pelo código do fornecedor: 3,250 + 6,480 kg.
    expect(productIn(receipt, '12')).toMatchObject({
      quantity: units(9.73),
      lastCost: costInReais(33.5),
      salePrice: reais(47.89),
    });
    expect(receipt.lots.map((lot) => [lot.lot, lot.quantity, lot.expiresOn])).toEqual([
      ['L340', units(48), '2027-04-26'],
      ['Q118', units(6.48), '2027-02-08'],
      ['I207', units(24), '2027-01-20'],
      ['I209', units(24), '2027-02-03'],
    ]);
    expect(receipt.notices.map((notice) => notice.kind)).toEqual(['expires-soon']);
  });

  it('biscoitos: a caixa de brinde aumenta o estoque e baixa só o custo médio', () => {
    const receipt = accept('snacks');
    // (10 × 3,30 + 330,00) ÷ 130 = 2,7923.
    expect(productIn(receipt, '17')).toMatchObject({
      quantity: units(130),
      lastCost: costInReais(3.3),
      averageCost: costInReais(2.7923),
      salePrice: reais(5.09),
    });
    expect(receipt.bills.map((bill) => bill.amount)).toEqual([reais(249.48), reais(249.48)]);
    expect(receipt.notices).toEqual([]);
  });

  it('para e explica cada caso difícil', () => {
    const kinds = (
      ['unexplained-box', 'other-store', 'return', 'not-authorized', 'damaged'] as const
    )
      .map((id) => confer(id))
      .map((conference) => conference.status === 'stopped' && conference.problem.kind);
    expect(kinds).toEqual([
      'missing-conversion',
      'other-store',
      'needs-review',
      'not-authorized',
      'damaged-file',
    ]);
  });

  it('reconhece a mesma nota com outro nome de arquivo', () => {
    const { invoice, products, links } = accept('groceries');
    const launched = {
      key: invoice.key,
      number: invoice.number,
      supplier: 'Atacado Carro Cheio',
      launchedOn: TODAY,
    } as const;
    expect(confer('repeated', { products, links, launchedInvoices: [launched] })).toMatchObject({
      status: 'stopped',
      problem: { kind: 'already-launched', launched },
    });
  });

  it('liga o cancelamento à nota que já entrou no estoque', () => {
    const { key } = accept('groceries').invoice;
    const event = `<procEventoNFe><evento><infEvento><chNFe>${key}</chNFe><tpEvento>110111</tpEvento></infEvento></evento></procEventoNFe>`;
    const launched = { key, number: 18342, supplier: 'Atacado', launchedOn: TODAY } as const;
    const store = { ...SAMPLE_STORE, launchedInvoices: [launched] };
    const settings = SAMPLE_SETTINGS.store;
    const bytes = new TextEncoder().encode(event);
    expect(conferNote(bytes, store, settings, TODAY)).toMatchObject({
      problem: { kind: 'cancellation', invoiceNumber: 18342, launched },
    });
    expect(conferNote(bytes, SAMPLE_STORE, settings, TODAY)).toMatchObject({
      problem: { kind: 'cancellation', launched: null },
    });
  });
});
