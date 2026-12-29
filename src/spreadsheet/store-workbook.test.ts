// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.
import { describe, expect, it } from 'vitest';
import { conferNote } from '../app/confer-note.ts';
import { reais } from '../domain/money.ts';
import type { Receipt } from '../domain/receipt.ts';
import { SAMPLE_SETTINGS, SAMPLE_STORE } from '../sample-store/catalog.ts';
import { sampleNotes, type SampleNoteId } from '../sample-store/sample-notes.ts';
import { XlsxPackage } from './ooxml/xlsx-package.ts';
import { StoreWorkbook } from './store-workbook.ts';
import { WorkbookProblemError, type WorkbookProblem } from './workbook-problem.ts';

const TODAY = '2026-12-29';
const SETTINGS = SAMPLE_SETTINGS.store;
const NEW_WORKBOOK = StoreWorkbook.create(SETTINGS, SAMPLE_STORE).toBytes(TODAY);

const open = (content: Uint8Array): StoreWorkbook => new StoreWorkbook(content, SETTINGS);

function launch(content: Uint8Array, id: SampleNoteId): { content: Uint8Array; receipt: Receipt } {
  const workbook = open(content);
  const xml = sampleNotes(TODAY).find((note) => note.id === id)?.xml ?? '';
  const conference = conferNote(new TextEncoder().encode(xml), workbook.state, SETTINGS, TODAY);
  if (conference.status !== 'accepted') throw new Error(`A nota "${id}" devia entrar.`);
  workbook.launch(conference.receipt, `processadas/${id}.xml`);
  return { content: workbook.toBytes(TODAY), receipt: conference.receipt };
}

/** Muda o arquivo por dentro, como faria outro programa. */
function change(content: Uint8Array, path: string, edit: (xml: string) => string): Uint8Array {
  const opened = XlsxPackage.open(content);
  opened.writeText(path, edit(opened.readText(path)));
  return opened.toBytes();
}

const sheetXml = (content: Uint8Array, number = 1): string =>
  XlsxPackage.open(content).readText(`xl/worksheets/sheet${number}.xml`);

function problemOf(content: Uint8Array): WorkbookProblem {
  try {
    launch(content, 'groceries');
  } catch (error) {
    if (error instanceof WorkbookProblemError) return error.problem;
    throw error;
  }
  throw new Error('Esperava que a planilha fosse recusada.');
}

describe('ida e volta', () => {
  it('lê da planilha a mesma loja que escreveu', () => {
    expect(open(NEW_WORKBOOK).state).toEqual(SAMPLE_STORE);
  });

  it('guarda tudo o que a nota mudou', () => {
    const { content, receipt } = launch(NEW_WORKBOOK, 'groceries');
    const { state, bills } = open(content);
    expect(state.products).toEqual(receipt.products);
    expect(state.links).toEqual(receipt.links);
    expect(state.launchedInvoices).toEqual([
      {
        key: receipt.invoice.key,
        number: 18342,
        supplier: 'Atacado Carro Cheio',
        launchedOn: TODAY,
      },
    ]);
    expect(bills).toEqual(receipt.bills);
  });

  it('soma quatro notas seguidas sem perder nenhuma', () => {
    let content = NEW_WORKBOOK;
    for (const id of ['groceries', 'drinks', 'dairy', 'snacks'] as const) {
      content = launch(content, id).content;
    }
    const { state, bills } = open(content);
    expect(state.products).toHaveLength(19);
    expect(state.launchedInvoices.map(({ number }) => number)).toEqual([18342, 7719, 2051, 5530]);
    expect(bills).toHaveLength(8);
    expect(sheetXml(content, 4)).toContain('<dimension ref="A1:Q17"/>');
  });

  it('gravar de novo sem mudar nada dá o mesmo arquivo', () => {
    const { content } = launch(NEW_WORKBOOK, 'groceries');
    expect(open(content).toBytes(TODAY)).toEqual(content);
  });

  it('refaz no dia seguinte os totais que dependem da data', () => {
    const { content } = launch(NEW_WORKBOOK, 'groceries');
    const later = open(content).toBytes('2027-01-26');
    const overdue = /<c r="A4"[^>]*><f>[^<]*<\/f><v>([^<]*)<\/v>/;
    expect(overdue.exec(sheetXml(content, 2))?.[1]).toBe('0');
    expect(overdue.exec(sheetXml(later, 2))?.[1]).toBe('209.18');
  });
});

describe('o que a loja faz na planilha', () => {
  const STOCK = 'xl/worksheets/sheet1.xml';
  const TABLE = 'xl/tables/table1.xml';

  it('leva a linha de totais do Excel para baixo quando entra produto novo', () => {
    const totals = '<row r="25"><c r="A25"><f>SUBTOTAL(103,Estoque[Código])</f><v>18</v></c></row>';
    const withTotals = change(
      change(NEW_WORKBOOK, STOCK, (xml) => xml.replace('</sheetData>', `${totals}</sheetData>`)),
      TABLE,
      (xml) => xml.replace('ref="A6:Q24" totalsRowShown="0"', 'ref="A6:Q25" totalsRowCount="1"'),
    );
    const { content } = launch(withTotals, 'groceries');
    expect(open(content).state.products).toHaveLength(19);
    expect(sheetXml(content)).toContain('<c r="A26"><f>SUBTOTAL(103,Estoque[Código])</f></c>');
    const table = XlsxPackage.open(content).readText(TABLE);
    expect(table).toContain('ref="A6:Q26"');
    expect(table).toContain('<autoFilter ref="A6:Q25"/>');
  });

  it('não escreve por cima do que a loja anotou embaixo da tabela', () => {
    const note = '<row r="25"><c r="C25" t="str"><v>Contar tudo no sábado</v></c></row>';
    const annotated = change(NEW_WORKBOOK, STOCK, (xml) =>
      xml.replace('</sheetData>', `${note}</sheetData>`),
    );
    const { content } = launch(annotated, 'groceries');
    expect(sheetXml(content)).toContain('<v>Contar tudo no sábado</v>');
    expect(open(content).state.products.at(-1)?.name).toBe('MILHO DE PIPOCA ESTALA BEM 500G');
    expect(sheetXml(content)).toMatch(/<row r="26"[^>]*><c r="A26"[^>]*><v>19<\/v>/);
  });

  it('repete na linha nova a fórmula da coluna que a loja criou na tabela', () => {
    const withColumn = change(NEW_WORKBOOK, TABLE, (xml) =>
      xml
        .replaceAll('A6:Q24', 'A6:R24')
        .replace('count="17"', 'count="18"')
        .replace(
          '</tableColumns>',
          '<tableColumn id="18" name="Lucro"><calculatedColumnFormula>Estoque[[#This Row],[Preço de venda]]-Estoque[[#This Row],[Último custo]]</calculatedColumnFormula></tableColumn></tableColumns>',
        ),
    );
    const { content } = launch(withColumn, 'groceries');
    expect(sheetXml(content)).toContain(
      '<c r="R25"><f>Estoque[[#This Row],[Preço de venda]]-Estoque[[#This Row],[Último custo]]</f></c>',
    );
  });

  it('não troca o preço digitado, nem por fórmula', () => {
    const typed = change(NEW_WORKBOOK, STOCK, (xml) =>
      xml.replace(/(<c r="L8"[^>]*>)<v>8.19<\/v>/, '$1<f>5.9*1.5</f><v>8.85</v>'),
    );
    const { content } = launch(typed, 'groceries');
    expect(sheetXml(content)).toMatch(/<c r="L8"[^>]*><f>5.9\*1.5<\/f>/);
    expect(open(content).state.products[1]).toMatchObject({
      priceOwner: 'store',
      labelPrice: reais(8.85),
    });
  });

  it('aceita conta simples na quantidade e recusa apagar fórmula ligada a outra célula', () => {
    const withFormula = (formula: string): Uint8Array =>
      change(NEW_WORKBOOK, STOCK, (xml) =>
        xml.replace(/(<c r="F7"[^>]*>)<v>14<\/v>/, `$1<f>${formula}</f><v>15</v>`),
      );
    const { receipt } = launch(withFormula('20-5'), 'groceries');
    expect(receipt.products[0]?.quantity).toBe(45 * 10_000);
    expect(problemOf(withFormula('20-Z7'))).toEqual({
      kind: 'formula-in-the-way',
      sheet: 'Estoque',
      cell: 'F7',
      column: 'Quantidade',
    });
  });
});

describe('planilha com problema', () => {
  const STOCK = 'xl/worksheets/sheet1.xml';
  const STRINGS = 'xl/sharedStrings.xml';

  it('diz a célula que tem texto no lugar de número', () => {
    const wrong = change(NEW_WORKBOOK, STOCK, (xml) =>
      xml.replace(
        /<c r="F9"( s="\d+")><v>6<\/v><\/c>/,
        '<c r="F9"$1 t="str"><v>meia dúzia</v></c>',
      ),
    );
    expect(problemOf(wrong)).toEqual({
      kind: 'bad-cell',
      sheet: 'Estoque',
      cell: 'F9',
      column: 'Quantidade',
      text: 'meia dúzia',
    });
  });

  it('entende número digitado como texto, do jeito brasileiro', () => {
    const typed = change(NEW_WORKBOOK, STOCK, (xml) =>
      xml.replace(
        /<c r="H9"( s="\d+")><v>9.8<\/v><\/c>/,
        '<c r="H9"$1 t="str"><v>R$ 1.009,80</v></c>',
      ),
    );
    expect(open(typed).state.products[2]?.lastCost).toBe(10_098_000);
  });

  it('diz qual coluna ou aba sumiu', () => {
    const renamed = change(NEW_WORKBOOK, STRINGS, (xml) => xml.replace('>Margem<', '>Lucro<'));
    expect(problemOf(renamed)).toEqual({
      kind: 'missing-column',
      sheet: 'Estoque',
      column: 'Margem',
    });
    const withoutSheet = change(NEW_WORKBOOK, 'xl/workbook.xml', (xml) =>
      xml.replace('name="Notas"', 'name="Notas velhas"'),
    );
    expect(problemOf(withoutSheet)).toEqual({ kind: 'missing-sheet', sheet: 'Notas' });
  });

  it('acha a coluna mesmo com outra caixa, acento e espaço', () => {
    const renamed = change(NEW_WORKBOOK, STRINGS, (xml) =>
      xml.replace('>Preço de venda<', '> PRECO  DE VENDA<'),
    );
    expect(open(renamed).state).toEqual(SAMPLE_STORE);
  });

  it('aponta código repetido, com as duas células', () => {
    const repeated = change(NEW_WORKBOOK, STOCK, (xml) =>
      xml.replace(/(<c r="A10"[^>]*>)<v>4<\/v>/, '$1<v>1</v>'),
    );
    expect(problemOf(repeated)).toEqual({
      kind: 'repeated-code',
      sheet: 'Estoque',
      code: '1',
      cells: ['A7', 'A10'],
    });
  });

  it('reconhece arquivo que não é planilha e planilha com senha', () => {
    expect(problemOf(new TextEncoder().encode('oi'))).toEqual({ kind: 'not-a-workbook' });
    expect(problemOf(Uint8Array.of(0x50, 0x4b, 1, 2, 3))).toEqual({ kind: 'not-a-workbook' });
    expect(problemOf(Uint8Array.of(0xd0, 0xcf, 0x11, 0xe0))).toEqual({ kind: 'old-or-protected' });
  });
});
