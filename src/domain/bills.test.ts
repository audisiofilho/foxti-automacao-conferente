// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.
import { describe, expect, it } from 'vitest';
import { billsFrom, totalsByWeek, type Bill } from './bills.ts';
import { reais } from './money.ts';
import { invoice, TODAY } from './test-builders.ts';

const bill = (dueOn: Bill['dueOn'], amount: number, status: Bill['status'] = 'open'): Bill => ({
  supplier: 'Fornecedor',
  invoiceNumber: 1,
  installment: '1/1',
  dueOn,
  amount: reais(amount),
  status,
});

describe('contas a pagar', () => {
  it('numera as parcelas pela ordem do vencimento', () => {
    const payment = {
      installments: [
        { number: '002', dueOn: '2027-02-10', amount: reais(50) },
        { number: '001', dueOn: '2027-01-10', amount: reais(50) },
      ] as const,
      billed: null,
      isFree: false,
    };
    expect(billsFrom(invoice({ payment }))).toMatchObject([
      { installment: '1/2', dueOn: '2027-01-10', invoiceNumber: 4321, status: 'open' },
      { installment: '2/2', dueOn: '2027-02-10' },
    ]);
  });

  it('soma por semana, de segunda a domingo, a partir de hoje', () => {
    // Hoje é terça, 29/12/2026.
    const bills = [
      bill('2026-12-28', 10), // ontem: vencida
      bill('2026-12-29', 20), // hoje
      bill('2027-01-03', 30), // domingo, ainda esta semana
      bill('2027-01-04', 40), // segunda que vem
      bill('2027-01-05', 99, 'paid'),
      bill('2027-01-11', 50), // depois das duas semanas
    ];
    expect(totalsByWeek(bills, TODAY, 2)).toEqual([
      { from: null, to: '2026-12-28', total: reais(10) },
      { from: '2026-12-29', to: '2027-01-03', total: reais(50) },
      { from: '2027-01-04', to: '2027-01-10', total: reais(40) },
      { from: '2027-01-11', to: null, total: reais(50) },
    ]);
  });
});
