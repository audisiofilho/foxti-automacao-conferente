// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import type { Invoice } from '../domain/invoice.ts';
import { reais, units } from '../domain/money.ts';
import { InvoiceProblemError, type InvoiceProblem } from '../domain/problems.ts';
import { readFiscalDocument } from './read-invoice.ts';

const COMPLETE_INVOICE = readFileSync(
  new URL('./fixtures/nota-completa.xml', import.meta.url),
  'utf8',
);

const bytes = (text: string): Uint8Array => new TextEncoder().encode(text);

function read(xml: string): Invoice {
  const document = readFiscalDocument(bytes(xml));
  if (document.kind !== 'invoice') throw new Error('Esperava uma nota.');
  return document.invoice;
}

function problemOf(content: string | Uint8Array): InvoiceProblem {
  try {
    readFiscalDocument(typeof content === 'string' ? bytes(content) : content);
  } catch (error) {
    if (error instanceof InvoiceProblemError) return error.problem;
    throw error;
  }
  throw new Error('Esperava que o arquivo fosse recusado.');
}

describe('leitura da nota', () => {
  const invoice = read(COMPLETE_INVOICE);
  const [soda, cheese, corn] = invoice.items;

  it('lê o cabeçalho, sem mudar o dia da emissão por causa do fuso', () => {
    expect(invoice).toMatchObject({
      key: '23270399K7P2R4000146550020000043211202703019',
      model: '55',
      series: 2,
      number: 4321,
      issuedOn: '2027-03-05',
      purpose: 'normal',
      isIssuerEntry: false,
      isTest: true,
      issuer: { taxId: '99K7P2R4000146', name: 'Fornecedor de Teste & Filhos Ltda' },
      recipient: { taxId: '99123456000106' },
      authorization: { status: '100', key: '23270399K7P2R4000146550020000043211202703019' },
    });
  });

  it('lê as duas medidas do item: a caixa vendida e a unidade da prateleira', () => {
    expect(soda).toMatchObject({
      line: 1,
      supplierCode: 'A-10',
      description: 'REFRIGERANTE DE CAJU 2L',
      sold: { unit: 'CX', quantity: units(2), barcode: '19520000100015' },
      taxed: { unit: 'UN', quantity: units(12), barcode: '9520000100018' },
    });
  });

  it('separa o que soma no custo do que é só informação', () => {
    expect(soda?.amounts).toEqual({
      product: reais(100),
      discount: reais(5),
      freight: reais(3),
      insurance: reais(1),
      otherExpenses: reais(0.5),
      ipi: reais(4),
      importTax: 0,
      // 8,00 de ICMS-ST + 1,00 de FCP-ST + 0,30 de PIS-ST. A COFINS-ST diz que não soma.
      taxSubstitution: reais(9.3),
      exemptedIcms: 0,
      selectiveTax: reais(2),
      ibsAndCbs: reais(10.1),
      recoverable: { icms: reais(17.1), pisAndCofins: reais(8.79) },
    });
  });

  it('lê o crédito que o fornecedor do Simples deixa a loja aproveitar', () => {
    expect(cheese?.amounts.recoverable.icms).toBe(reais(1.5));
  });

  it('lê todos os lotes e validades, e "SEM GTIN" vira produto sem código de barras', () => {
    expect(cheese?.taxed.barcode).toBeNull();
    expect(cheese?.lots).toEqual([
      { code: 'Q1', quantity: units(10), expiresOn: '2027-05-30' },
      { code: 'Q2', quantity: units(2.5), expiresOn: '2027-06-02' },
    ]);
  });

  it('abate o ICMS desonerado quando a nota manda abater', () => {
    expect(corn?.amounts.exemptedIcms).toBe(reais(2));
    const kept = read(COMPLETE_INVOICE.replace('<indDeduzDeson>1', '<indDeduzDeson>0'));
    expect(kept.items[2]?.amounts.exemptedIcms).toBe(0);
  });

  it('sem a marca de abatimento, descobre pelo total da nota', () => {
    const withoutFlag = COMPLETE_INVOICE.replace(/<indDeduzDeson>1<\/indDeduzDeson>/, '')
      .replace(/<PISST>.*<\/PISST>/, '')
      .replace('<vNF>180.80', '<vNF>180.50');
    expect(read(withoutFlag).items[2]?.amounts.exemptedIcms).toBe(reais(2));
    const notDeducted = withoutFlag.replace('<vNF>180.50', '<vNF>182.50');
    expect(read(notDeducted).items[2]?.amounts.exemptedIcms).toBe(0);
  });

  it('lê os totais, inclusive o que soma IBS, CBS e Imposto Seletivo', () => {
    expect(invoice.totals).toMatchObject({
      products: reais(170),
      invoice: reais(180.8),
      withNewTaxes: reais(197.95),
    });
  });

  it('lê as parcelas do boleto', () => {
    expect(invoice.payment).toEqual({
      installments: [
        { number: '001', dueOn: '2027-04-02', amount: reais(98.98) },
        { number: '002', dueOn: '2027-05-02', amount: reais(98.97) },
      ],
      billed: reais(197.95),
      isFree: false,
    });
  });

  it('percebe a nota que não tem o que pagar', () => {
    expect(read(COMPLETE_INVOICE.replace('<tPag>15', '<tPag>90')).payment.isFree).toBe(true);
  });

  it('lê nota gravada em Windows-1252 por sistema antigo', () => {
    const [before = '', after = ''] = COMPLETE_INVOICE.split('MILHO EM GRAO');
    const latinA = Uint8Array.of(0xc3); // Ã em Windows-1252, inválido sozinho em UTF-8
    const content = new Uint8Array([
      ...bytes(`${before}MILHO EM GR`),
      ...latinA,
      ...bytes(`O${after}`),
    ]);
    const document = readFiscalDocument(content);
    expect(document.kind === 'invoice' && document.invoice.items[2]?.description).toBe(
      'MILHO EM GRÃO 1KG',
    );
  });

  it('lê a nota solta, sem protocolo, e avisa que falta a autorização', () => {
    const alone = /<NFe>[\s\S]*<\/NFe>/.exec(COMPLETE_INVOICE)?.[0] ?? '';
    expect(read(alone).authorization).toBeNull();
  });
});

describe('arquivos que não são nota de compra', () => {
  it('explica o arquivo cortado e diz em que linha ele quebra', () => {
    const cut = COMPLETE_INVOICE.slice(0, COMPLETE_INVOICE.indexOf('<vProd>50.00'));
    expect(problemOf(cut)).toEqual({
      kind: 'damaged-file',
      damage: 'broken',
      line: expect.any(Number) as number,
    });
  });

  it('reconhece vazio, PDF e texto qualquer', () => {
    expect(problemOf('')).toMatchObject({ damage: 'empty' });
    expect(problemOf('%PDF-1.7 desenho da nota')).toMatchObject({ damage: 'pdf' });
    expect(problemOf('nota do fornecedor')).toMatchObject({ damage: 'not-xml' });
    expect(problemOf(Uint8Array.of(0x50, 0x4b, 3, 4, 0xff))).toMatchObject({ damage: 'not-xml' });
  });

  it('recusa entidade e DOCTYPE sem expandir nada', () => {
    const attack = `<!DOCTYPE a [<!ENTITY x SYSTEM "file:///etc/passwd">]>${COMPLETE_INVOICE.slice(38)}`;
    expect(problemOf(attack)).toEqual({ kind: 'unsafe-xml' });
  });

  it('recusa arquivo gigante antes de tentar ler', () => {
    const problem = problemOf(new Uint8Array(6 * 1024 * 1024));
    expect(problem).toMatchObject({ kind: 'file-too-large', megabytes: 6, limitInMegabytes: 5 });
  });

  it('diz o nome do documento que chegou no lugar da nota', () => {
    const documents = {
      '<cteProc><CTe/></cteProc>': 'freight',
      '<CompNfse><Nfse/></CompNfse>': 'service',
      '<NFSe><infNFSe/></NFSe>': 'service',
      '<mdfeProc/>': 'manifest',
      '<resNFe/>': 'summary',
      '<procEventoNFe><evento><infEvento><tpEvento>110110</tpEvento></infEvento></evento></procEventoNFe>':
        'event',
      '<pedido/>': 'unknown',
    };
    for (const [xml, document] of Object.entries(documents)) {
      expect(problemOf(xml), xml).toEqual({ kind: 'other-document', document });
    }
    expect(problemOf(COMPLETE_INVOICE.replace('<mod>55', '<mod>65'))).toEqual({
      kind: 'other-document',
      document: 'consumer',
    });
  });

  it('separa o cancelamento, porque a nota pode já ter entrado', () => {
    const key = '23270399K7P2R4000146550020000043211202703019';
    const event = `<procEventoNFe><evento><infEvento><chNFe>${key}</chNFe><tpEvento>110111</tpEvento></infEvento></evento></procEventoNFe>`;
    expect(readFiscalDocument(bytes(event))).toEqual({
      kind: 'cancellation',
      key,
      invoiceNumber: 4321,
    });
  });

  it('aponta o campo que falta ou veio errado', () => {
    expect(problemOf(COMPLETE_INVOICE.replace(/<nNF>.*?<\/nNF>/, ''))).toEqual({
      kind: 'bad-field',
      field: 'nNF',
    });
    expect(problemOf(COMPLETE_INVOICE.replace('<vProd>100.00', '<vProd>cem'))).toEqual({
      kind: 'bad-field',
      field: 'vProd',
    });
  });
});
