// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.
import { describe, expect, it } from 'vitest';
import { percent } from '../domain/money.ts';
import { readSettings, SettingsError } from './read-settings.ts';
import { settingsTemplate } from './settings-template.ts';

const TEMPLATE = settingsTemplate({
  name: 'Mercadinho de Teste',
  taxId: '99.123.456/0001-06',
  acceptsTestInvoices: false,
});

function issuesOf(text: string): readonly { line: number | null; message: string }[] {
  try {
    readSettings(text);
  } catch (error) {
    if (error instanceof SettingsError) return error.issues;
    throw error;
  }
  return [];
}

const lineNumberOf = (text: string, content: string): number =>
  text.split('\n').findIndex((line) => line.includes(content)) + 1;

describe('arquivo de configuração', () => {
  it('lê o modelo que acompanha o programa', () => {
    const settings = readSettings(TEMPLATE);
    expect(settings.store).toMatchObject({
      storeName: 'Mercadinho de Teste',
      storeTaxId: '99123456000106',
      acceptsTestInvoices: false,
      pricing: { defaultMargin: percent(30), rounding: { step: 10, ending: 9 } },
      taxCredits: { icms: false, pisAndCofins: false, ibsAndCbs: false },
      expiryWarningDays: 30,
    });
    expect(settings.store.categories).toContainEqual({
      name: 'Bebidas',
      margin: percent(32),
      ncmPrefixes: ['22'],
    });
  });

  it('aceita sem acento, com BOM e com quebra de linha do Windows', () => {
    const typed =
      '\uFEFF[LOJA]\r\nNome = Loja\r\nCNPJ=99123456000106\r\n[precos]\r\nmargem padrao=25,5\r\n';
    expect(readSettings(typed).store.pricing.defaultMargin).toBe(percent(25.5));
  });

  it('aponta a linha do valor errado', () => {
    const wrong = TEMPLATE.replace('margem padrão = 30%', 'margem padrão = trinta');
    expect(issuesOf(wrong)).toEqual([
      {
        line: lineNumberOf(wrong, 'margem padrão'),
        message: 'em "margem padrão", "trinta" não é uma porcentagem entre 0% e 99%',
      },
    ]);
  });

  it('mostra todos os erros de uma vez, na ordem do arquivo', () => {
    const wrong = TEMPLATE.replace('0001-06', '0001-00')
      .replace('terminar em = 9', 'terminar em = 7')
      .replace('ibs e cbs = não', 'ibs e cbs = talvez');
    expect(issuesOf(wrong).map((issue) => issue.line)).toEqual([
      lineNumberOf(wrong, 'cnpj ='),
      lineNumberOf(wrong, 'terminar em ='),
      lineNumberOf(wrong, 'ibs e cbs ='),
    ]);
  });

  it('estranha palavra que não conhece e diz quais valem', () => {
    const wrong = TEMPLATE.replace('margem padrão =', 'margen =');
    expect(issuesOf(wrong)[0]?.message).toContain('não conheço "margen"');
    expect(issuesOf(wrong)[0]?.message).toContain('"margem padrão"');
  });

  it('só liga o e-mail quando há servidor, e cobra o que falta', () => {
    expect(readSettings(TEMPLATE).mail).toBeNull();
    const filled = TEMPLATE.replace('usuário =', 'usuário = loja@exemplo.com')
      .replace('servidor de entrada =', 'servidor de entrada = imap.exemplo.com')
      .replace('servidor de saída =', 'servidor de saída = smtp.exemplo.com:587')
      .replace(
        'mandar o resumo para =',
        'mandar o resumo para = dono@exemplo.com, zefa@exemplo.com',
      );
    expect(readSettings(filled).mail).toEqual({
      user: 'loja@exemplo.com',
      incoming: { host: 'imap.exemplo.com', port: 993, folder: 'INBOX', intervalMinutes: 10 },
      outgoing: {
        host: 'smtp.exemplo.com',
        port: 587,
        recipients: ['dono@exemplo.com', 'zefa@exemplo.com'],
      },
    });
    const incomplete = TEMPLATE.replace(
      'servidor de saída =',
      'servidor de saída = smtp.exemplo.com',
    );
    expect(issuesOf(incomplete)).toEqual([
      { line: lineNumberOf(incomplete, 'usuário ='), message: 'falta "usuário" na seção [e-mail]' },
      {
        line: lineNumberOf(incomplete, 'mandar o resumo para ='),
        message: 'falta "mandar o resumo para" na seção [e-mail]',
      },
    ]);
  });

  it('pede o que não pode faltar', () => {
    expect(issuesOf('[loja]\nnome = Loja')[0]?.message).toBe('falta "cnpj" na seção [loja]');
  });

  it('avisa a linha sem sinal de igual e a seção que não existe', () => {
    const messages = issuesOf(`${TEMPLATE}\n[estoque]\nmínimo = 3\nsolta`).map((i) => i.message);
    expect(messages).toEqual(['não existe a seção [estoque]', 'falta o sinal de igual em "solta"']);
  });
});
