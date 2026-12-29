// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.
import { describe, expect, it } from 'vitest';
import { cellName, columnName, columnNumber, formatRange, parseRange } from './cell-reference.ts';
import { SharedStrings } from './shared-strings.ts';
import { Worksheet } from './worksheet.ts';

const sheetOf = (rows: string): Worksheet =>
  new Worksheet(
    `<worksheet><dimension ref="A1:B2"/><sheetData>${rows}</sheetData><pageMargins/></worksheet>`,
  );

describe('endereço de célula', () => {
  it('converte número em letra e volta', () => {
    for (const [number, name] of [
      [1, 'A'],
      [26, 'Z'],
      [27, 'AA'],
      [52, 'AZ'],
      [703, 'AAA'],
    ] as const) {
      expect(columnName(number)).toBe(name);
      expect(columnNumber(name)).toBe(number);
    }
    expect(cellName(12, 28)).toBe('AB12');
    expect(formatRange(parseRange('B2:AA30'))).toBe('B2:AA30');
  });
});

describe('aba da planilha', () => {
  const untouched =
    '<row r="1" spans="1:2" ht="20.5" x14ac:dyDescent="0.25"><c r="A1" s="3" t="s"><v>0</v></c></row>';
  const second =
    '<row r="2" spans="1:2"><c r="A2"><v>1</v></c><c r="B2" s="7" cm="1"><v>9</v></c></row>';

  it('devolve letra por letra a linha que ninguém mudou', () => {
    const sheet = sheetOf(untouched + second);
    sheet.put(2, 1, { value: '5' });
    expect(sheet.toXml()).toContain(untouched);
  });

  it('muda uma célula e deixa as vizinhas com o texto original', () => {
    const sheet = sheetOf(untouched + second);
    sheet.put(2, 1, { value: '5' });
    expect(sheet.toXml()).toContain(
      '<row r="2"><c r="A2"><v>5</v></c><c r="B2" s="7" cm="1"><v>9</v></c></row>',
    );
  });

  it('guarda o formato da célula quando troca só o valor', () => {
    const sheet = sheetOf(second);
    sheet.put(2, 2, { value: '10' });
    expect(sheet.cell(2, 2)).toMatchObject({ style: '7', value: '10' });
  });

  it('põe linhas e colunas novas na ordem que o Excel exige', () => {
    const sheet = sheetOf(second);
    sheet.put(4, 3, { value: '1' });
    sheet.put(4, 1, { value: '2' });
    sheet.put(3, 1, { value: '3' });
    expect(sheet.toXml()).toMatch(/r="2".*r="3".*<row r="4"><c r="A4">.*<c r="C4">/);
    expect(sheet.toXml()).toContain('<dimension ref="A1:C4"/>');
  });

  it('tira o resultado velho de fórmula de outra pessoa e deixa a fórmula', () => {
    const sheet = sheetOf(
      '<row r="1"><c r="A1"><f>B1*2</f><v>8</v></c><c r="B1"><v>4</v></c></row>' +
        '<row r="2"><c r="A2" t="str"><f t="shared" si="0"/><v>velho</v></c></row>',
    );
    sheet.put(1, 2, { value: '5' });
    sheet.put(1, 3, { formula: 'B1+1', value: '6' });
    sheet.forgetOldResults();
    const xml = sheet.toXml();
    expect(xml).toContain('<c r="A1"><f>B1*2</f></c><c r="B1"><v>5</v></c>');
    expect(xml).toContain('<c r="C1"><f>B1+1</f><v>6</v></c>');
    expect(xml).toContain('<c r="A2" t="str"><f t="shared" si="0"/></c>');
  });
});

describe('textos compartilhados', () => {
  const xml =
    '<sst count="2" uniqueCount="2"><si><t>Arroz</t></si>' +
    '<si><r><t xml:space="preserve">Feijão </t></r><r><rPr><b/></rPr><t>&amp; cia</t></r></si></sst>';

  it('junta os pedaços de um texto com parte em negrito', () => {
    expect(new SharedStrings(xml).at(1)).toBe('Feijão & cia');
  });

  it('reaproveita o texto que já existe e põe o novo no fim', () => {
    const strings = new SharedStrings(xml);
    expect(strings.positionOf('Arroz')).toBe(0);
    expect(strings.positionOf('Café <forte>')).toBe(2);
    expect(strings.toXml()).toBe(
      xml
        .replace('count="2" uniqueCount="2"', 'count="3" uniqueCount="3"')
        .replace('</sst>', '<si><t xml:space="preserve">Café &lt;forte&gt;</t></si></sst>'),
    );
  });
});
