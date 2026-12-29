// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.
import { describe, expect, it } from 'vitest';
import { costInReais, percent, reais, units } from './money.ts';
import type { StoreState } from './product.ts';
import type { Receipt } from './receipt.ts';
import { receiveInvoice } from './receiving.ts';
import {
  amounts,
  invoice,
  item,
  link,
  measure,
  product,
  SETTINGS,
  store,
  TODAY,
} from './test-builders.ts';

const receive = (note: Parameters<typeof invoice>[0], state: StoreState = store()) =>
  receiveInvoice({ invoice: invoice(note), store: state, settings: SETTINGS, today: TODAY });

function accept(note: Parameters<typeof invoice>[0], state?: StoreState): Receipt {
  const receiving = receive(note, state);
  if (receiving.status !== 'accepted') throw new Error('Esperava que a nota entrasse.');
  return receiving.receipt;
}

const rice = product({
  code: '7',
  barcode: '9520000100018',
  name: 'Arroz da loja',
  quantity: units(10),
  lastCost: costInReais(4),
  averageCost: costInReais(4),
  salePrice: reais(5.79),
  labelPrice: reais(5.79),
  priceOwner: 'conferente',
});

describe('recebimento da nota', () => {
  it('acha o produto pelo código de barras e soma as unidades da caixa', () => {
    const box = item({
      sold: measure('CX', 1),
      taxed: measure('UN', 20, '9520000100018'),
      amounts: amounts({ product: reais(88) }),
    });
    const { items, products } = accept({ items: [box] }, store({ products: [rice] }));
    expect(items[0]).toMatchObject({ code: '7', name: 'Arroz da loja', isNew: false });
    expect(products[0]).toMatchObject({
      quantity: units(30),
      lastCost: costInReais(4.4),
      // (10 × 4,00 + 88,00) ÷ 30 = 4,2667
      averageCost: costInReais(4.2667),
      supplier: 'Fornecedor de Teste',
      lastEntry: TODAY,
    });
  });

  it('sem código de barras, acha pelo código que o fornecedor já usou', () => {
    const state = store({ products: [rice], links: [link({ productCode: '7' })] });
    const { items } = accept(
      { items: [item({ amounts: amounts({ product: reais(40) }) })] },
      state,
    );
    expect(items[0]?.code).toBe('7');
  });

  it('cadastra o produto novo com código, categoria e margem, e deixa o preço para a loja', () => {
    const { products, notices, links } = accept({}, store({ products: [rice] }));
    expect(products[1]).toMatchObject({
      code: '8',
      name: 'PRODUTO DE TESTE 1KG',
      category: 'Mercearia',
      margin: percent(28),
      quantity: units(10),
      salePrice: null,
    });
    expect(notices).toContainEqual(expect.objectContaining({ kind: 'new-product', code: '8' }));
    expect(links[0]).toMatchObject({ productCode: '8', supplierCode: 'F-1' });
  });

  it('nunca junta por nome parecido: sugere', () => {
    const similar = { ...rice, barcode: null, name: 'Produto teste 1 kg' };
    const { products, notices } = accept({}, store({ products: [similar] }));
    expect(products).toHaveLength(2);
    expect(notices[0]).toMatchObject({ kind: 'new-product', similar: 'Produto teste 1 kg' });
  });

  it('junta duas linhas do mesmo produto novo em um cadastro só', () => {
    const sale = item({ amounts: amounts({ product: reais(100) }) });
    const bonus = item({ cfop: '5910', sold: measure('UN', 2), taxed: measure('UN', 2) });
    const { products, items } = accept({ items: [sale, bonus] });
    expect(products).toHaveLength(1);
    expect(items.map((received) => received.isBonus)).toEqual([false, true]);
    expect(products[0]).toMatchObject({
      quantity: units(12),
      lastCost: costInReais(10),
      averageCost: costInReais(8.3333),
    });
  });

  it('não mistura custo com estoque negativo', () => {
    const oversold = { ...rice, quantity: units(-5) };
    const sale = item({
      taxed: measure('UN', 10, '9520000100018'),
      amounts: amounts({ product: reais(50) }),
    });
    const { products } = accept({ items: [sale] }, store({ products: [oversold] }));
    expect(products[0]).toMatchObject({ quantity: units(5), averageCost: costInReais(5) });
  });

  it('segura a nota inteira quando falta saber quantas unidades vêm na caixa', () => {
    const closedBox = item({ sold: measure('CX', 2), taxed: measure('CX', 2) });
    const good = item({ line: 2, supplierCode: 'F-2' });
    const state = store({
      products: [rice],
      links: [link({ productCode: '7', invoiceUnit: 'UN' })],
    });
    const receiving = receive({ items: [closedBox, good] }, state);
    expect(receiving).toMatchObject({
      status: 'held',
      problem: {
        kind: 'missing-conversion',
        items: [{ productCode: '7', invoiceUnit: 'CX', stockUnit: 'UN' }],
      },
    });
    // A planilha ganha a linha da caixa para a loja responder, e nada do produto que nem entrou.
    expect(receiving.status === 'held' && receiving.links).toMatchObject([
      { invoiceUnit: 'UN' },
      { invoiceUnit: 'CX', unitsFromInvoice: null, unitsFromStore: null },
    ]);
  });

  it('desconfia do custo três vezes maior: parece caixa lançada como unidade', () => {
    const wrongUnit = item({
      sold: measure('UN', 2),
      taxed: measure('UN', 2, '9520000100018'),
      amounts: amounts({ product: reais(96) }),
    });
    expect(receive({ items: [wrongUnit] }, store({ products: [rice] }))).toMatchObject({
      status: 'held',
      problem: {
        items: [{ suspiciousCost: { before: costInReais(4), after: costInReais(48) } }],
      },
    });
    const confirmed = link({ productCode: '7', invoiceUnit: 'UN', unitsFromStore: units(12) });
    const answered = store({ products: [rice], links: [confirmed] });
    expect(accept({ items: [wrongUnit] }, answered).products[0]?.quantity).toBe(units(34));
  });

  it('avisa quando a caixa muda de tamanho', () => {
    const box = item({ sold: measure('CX', 1), taxed: measure('UN', 20, '9520000100018') });
    const state = store({
      products: [rice],
      links: [link({ productCode: '7', unitsFromInvoice: units(24) })],
    });
    expect(accept({ items: [box] }, state).notices).toContainEqual(
      expect.objectContaining({
        kind: 'pack-size-changed',
        before: units(24),
        after: units(20),
      }),
    );
  });

  it('converte o lote de caixas para unidades e avisa o que vence logo', () => {
    const box = item({
      sold: measure('CX', 3),
      taxed: measure('UN', 36),
      lots: [
        { code: 'A', quantity: units(2), expiresOn: '2027-01-20' },
        { code: 'B', quantity: units(1), expiresOn: '2027-06-20' },
      ],
    });
    const { lots, notices } = accept({ items: [box] });
    expect(lots.map((lot) => lot.quantity)).toEqual([units(24), units(12)]);
    expect(notices.filter((notice) => notice.kind === 'expires-soon')).toEqual([
      {
        kind: 'expires-soon',
        name: 'PRODUTO DE TESTE 1KG',
        lot: 'A',
        expiresOn: '2027-01-20',
        daysLeft: 22,
      },
    ]);
  });

  it('confere a soma dos itens e a das parcelas com o que a nota diz', () => {
    const kinds = (note: Parameters<typeof invoice>[0]) =>
      accept(note).notices.map((notice) => notice.kind);
    expect(kinds({})).toEqual(['new-product']);
    const totals = { ...invoice().totals, invoice: reais(101) };
    expect(kinds({ totals })).toEqual(['items-mismatch', 'installments-mismatch', 'new-product']);
    const paidWithDiscount = {
      ...invoice().payment,
      installments: [{ number: '1', dueOn: '2027-01-28', amount: reais(90) }] as const,
      billed: reais(90),
    };
    expect(kinds({ payment: paidWithDiscount })).toEqual(['new-product']);
    const withoutBills = { installments: [], billed: null, isFree: false };
    expect(kinds({ payment: withoutBills })).toContain('no-installments');
    expect(kinds({ payment: { ...withoutBills, isFree: true } })).toEqual(['new-product']);
  });
});
