// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.
import { describe, expect, it } from 'vitest';
import { conferNote } from '../app/confer-note.ts';
import type { Receipt } from '../domain/receipt.ts';
import { SAMPLE_SETTINGS, SAMPLE_STORE } from '../sample-store/catalog.ts';
import { sampleNotes, type SampleNoteId } from '../sample-store/sample-notes.ts';
import { labelsToHtml } from './labels-html.ts';
import { summarizeForOwner } from './owner-summary.ts';
import { summaryToHtml } from './summary-html.ts';
import { summaryToText } from './summary-text.ts';

const TODAY = '2026-12-29';

function receiptOf(id: SampleNoteId): Receipt {
  const xml = sampleNotes(TODAY).find((note) => note.id === id)?.xml ?? '';
  const content = new TextEncoder().encode(xml);
  const conference = conferNote(content, SAMPLE_STORE, SAMPLE_SETTINGS.store, TODAY);
  if (conference.status !== 'accepted') throw new Error(`A nota "${id}" devia entrar.`);
  return conference.receipt;
}

/** O Intl separa "R$" do número com um espaço que não quebra. */
const plain = (text: string): string => text.replaceAll('\u00A0', ' ');
const textOf = (id: SampleNoteId): string => plain(summaryToText(summarizeForOwner(receiptOf(id))));

describe('resumo do dono', () => {
  it('começa pelo total e pelo que mudou, em uma frase', () => {
    expect(textOf('groceries')).toMatch(
      /^Chegou a nota 18342 de Atacado Carro Cheio\nR\$ 627,54\n\n5 produtos chegaram\. 3 ficaram mais caros e 1 é novo\./,
    );
  });

  it('põe primeiro o que só o dono resolve', () => {
    const text = textOf('groceries');
    expect(text.indexOf('Precisa de você')).toBeLessThan(text.indexOf('O que subiu'));
    expect(text).toContain('Produto novo, sem preço. Sugestão: R$ 4,09.');
    expect(text).toContain(
      'a margem caiu para 15,5%. Seu preço é R$ 12,99. Para voltar à margem, seria R$ 15,29.',
    );
  });

  it('diz quanto subiu, o preço de antes e o de agora', () => {
    const text = textOf('groceries');
    expect(text).toContain(
      '- Óleo de soja Girapé 900 ml: custo +6%, preço de R$ 7,79 para R$ 8,29',
    );
    expect(text).toContain('- Café torrado Bule Azul 250 g: custo +12%, preço mantido em R$ 12,99');
  });

  it('mostra a caixa e as unidades, a bonificação, os boletos e as validades', () => {
    expect(textOf('snacks')).toContain('1 CX, 20 UN (bonificação)');
    expect(textOf('dairy')).toContain('- 12/01/2027: R$ 512,28 (1/1)');
    expect(textOf('dairy')).toContain('lote I207 vence em 20/01/2027, daqui a 22 dias');
    expect(textOf('dairy')).toContain('- Queijo coalho Porteira Azul: 6,48 KG\n');
  });

  it('não abre assunto sem nada para contar', () => {
    expect(textOf('snacks')).not.toContain('Precisa de você');
    expect(textOf('snacks')).not.toContain('Vence logo');
  });

  it('no e-mail, texto da nota nunca vira código de página', () => {
    const receipt = receiptOf('groceries');
    const issuer = { ...receipt.invoice.issuer, tradeName: '<img src=x onerror=alert(1)>' };
    const invoice = { ...receipt.invoice, issuer };
    const html = summaryToHtml(summarizeForOwner({ ...receipt, invoice }), 'Loja "A & B"');
    expect(html).not.toContain('<img');
    expect(html).toContain('&lt;img src=x onerror=alert(1)&gt;');
    expect(html).toContain('Loja &quot;A &amp; B&quot;');
  });
});

describe('etiquetas de preço', () => {
  it('saem só do que mudou de preço', () => {
    const names = receiptOf('groceries').labels.map((product) => product.name);
    expect(names).toEqual(['Feijão carioca Boa Panela 1 kg', 'Óleo de soja Girapé 900 ml']);
  });

  it('trazem preço grande, preço por litro, código e barras', () => {
    const html = plain(labelsToHtml(receiptOf('groceries').labels.slice(1), TODAY));
    expect(html).toContain('<small>R$</small><b>8</b><sup>,29</sup>');
    expect(html).toContain('R$ 9,21 o litro');
    expect(html).toContain('aria-label="Código de barras 9520000000059"');
    expect(html).toContain('1 etiqueta, em papel A4');
  });

  it('sem código de barras, a etiqueta sai do mesmo jeito', () => {
    const html = plain(labelsToHtml(receiptOf('dairy').labels, TODAY));
    expect(html).toContain('Queijo coalho Porteira Azul');
    expect(html).toContain('R$ 47,89 o kg');
    expect(html).not.toContain('<svg');
  });
});
