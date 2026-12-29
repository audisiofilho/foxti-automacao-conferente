// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.
import { describe, expect, it } from 'vitest';
import type { InvoiceProblem } from '../domain/problems.ts';
import { explainProblem } from './explain-problem.ts';
import { explainWorkbookProblem } from './explain-workbook.ts';
import { explanationToText } from './explanation.ts';

const launched = {
  key: '',
  number: 18342,
  supplier: 'Atacado Carro Cheio',
  launchedOn: '2026-12-29',
} as const;

describe('explicação para quem está com a mercadoria na porta', () => {
  it('diz o que é, o que houve e o que fazer', () => {
    expect(explanationToText(explainProblem({ kind: 'already-launched', launched }))).toBe(
      'Esta nota já entrou\n\nO que houve\nA nota 18342 de Atacado Carro Cheio foi lançada em 29/12/2026. Nada foi somado de novo.\n\nO que fazer\nPode apagar este arquivo.\n',
    );
  });

  it('separa a nota da filial da nota de outra empresa', () => {
    const problem: InvoiceProblem = {
      kind: 'other-store',
      recipientName: 'Loja do Centro',
      recipientTaxId: '99123456000297',
      isSameCompany: true,
    };
    expect(explainProblem(problem).title).toBe('Esta nota é de outra filial');
    expect(explainProblem({ ...problem, isSameCompany: false }).reason).toBe(
      'Ela foi emitida para Loja do Centro, CNPJ 99.123.456/0002-97.',
    );
  });

  it('avisa diferente quando a nota cancelada já entrou no estoque', () => {
    const cancelled = { kind: 'cancellation', invoiceNumber: 18342 } as const;
    expect(explainProblem({ ...cancelled, launched }).reason).toContain('29/12/2026');
    expect(explainProblem({ ...cancelled, launched: null }).reason).toContain('nada para desfazer');
  });

  it('aponta a célula da planilha que precisa de conserto', () => {
    const { title, reason } = explainWorkbookProblem({
      kind: 'bad-cell',
      sheet: 'Estoque',
      cell: 'F12',
      column: 'Quantidade',
      text: 'meia dúzia',
    });
    expect(title).toBe('Não entendi a célula F12');
    expect(reason).toBe('Na aba Estoque, a coluna Quantidade tem "meia dúzia" nesta célula.');
  });
});
