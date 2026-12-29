// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.
import { describe, expect, it } from 'vitest';
import { findAdmissionProblem } from './admission.ts';
import { classifyEntry } from './cfop.ts';
import type { Invoice } from './invoice.ts';
import { invoice, item, measure, STORE_TAX_ID, TODAY } from './test-builders.ts';

const settings = { storeTaxId: STORE_TAX_ID, acceptsTestInvoices: false };
const problemOf = (changes: Partial<Invoice>) =>
  findAdmissionProblem(invoice(changes), [], settings);
const authorization = invoice().authorization;

describe('quem pode entrar no estoque', () => {
  it('deixa entrar a nota de compra autorizada e desta loja', () => {
    expect(problemOf({})).toBeNull();
  });

  it('aceita a autorizada fora do prazo e recusa a denegada', () => {
    if (!authorization) throw new Error('A nota de teste tem protocolo.');
    expect(problemOf({ authorization: { ...authorization, status: '150' } })).toBeNull();
    expect(problemOf({ authorization: { ...authorization, status: '302' } })).toMatchObject({
      kind: 'denied',
      status: '302',
    });
    expect(problemOf({ authorization: null })).toEqual({ kind: 'not-authorized' });
  });

  it('desconfia da chave que não fecha ou é de outra nota', () => {
    expect(problemOf({ key: '123' })).toEqual({ kind: 'invalid-key', key: '123' });
    expect(problemOf({ number: 9999 })).toEqual({ kind: 'key-mismatch' });
    if (!authorization) throw new Error('A nota de teste tem protocolo.');
    const otherProtocol = { ...authorization, key: '0'.repeat(44) };
    expect(problemOf({ authorization: otherProtocol })).toEqual({ kind: 'key-mismatch' });
  });

  it('só aceita nota do ambiente de teste quando a loja permite', () => {
    expect(problemOf({ isTest: true })).toEqual({ kind: 'test-invoice' });
    const permissive = { ...settings, acceptsTestInvoices: true };
    expect(findAdmissionProblem(invoice({ isTest: true }), [], permissive)).toBeNull();
  });

  it('separa a nota de outra loja da nota da filial', () => {
    const recipient = { taxId: '99445612000155', name: 'Outra Loja' };
    expect(problemOf({ recipient })).toMatchObject({ kind: 'other-store', isSameCompany: false });
    const branch = { taxId: '99123456000297', name: 'Filial' };
    expect(problemOf({ recipient: branch })).toMatchObject({ isSameCompany: true });
  });

  it('não lança a mesma chave duas vezes', () => {
    const launched = { key: invoice().key, number: 4321, supplier: 'Teste', launchedOn: TODAY };
    expect(findAdmissionProblem(invoice(), [launched], settings)).toEqual({
      kind: 'already-launched',
      launched,
    });
  });

  it('manda para revisão o que não é compra', () => {
    expect(problemOf({ purpose: 'return' })).toEqual({ kind: 'needs-review', purpose: 'return' });
    expect(problemOf({ purpose: 'debitNote' })).toMatchObject({ purpose: 'debitNote' });
    expect(problemOf({ isIssuerEntry: true })).toEqual({ kind: 'issuer-entry' });
    const mixed = { items: [item(), item({ cfop: '5915' }), item({ cfop: '5915' })] };
    expect(problemOf(mixed)).toMatchObject({ kind: 'not-a-purchase', cfops: ['5915'] });
  });

  it('recusa item sem quantidade, que não tem custo por unidade', () => {
    expect(problemOf({ items: [item({ line: 3, sold: measure('UN', 0) })] })).toEqual({
      kind: 'bad-field',
      field: 'quantidade do item 3',
    });
  });
});

describe('CFOP', () => {
  it('reconhece venda de dentro e de fora do estado, e a bonificação', () => {
    expect(['5102', '6102', '5405', '6403', '5117'].map(classifyEntry)).toEqual(
      Array(5).fill('purchase'),
    );
    expect(['5910', '6910'].map(classifyEntry)).toEqual(['bonus', 'bonus']);
    // Entrega futura (5922) cobra antes de a mercadoria chegar; 5949 é "outras saídas".
    expect(['5922', '5949', '5202', '5911'].map(classifyEntry)).toEqual(Array(4).fill('other'));
  });
});
