// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { conferNote } from '../app/confer-note.ts';
import { percent, reais, units } from '../domain/money.ts';
import { SAMPLE_SETTINGS } from '../sample-store/catalog.ts';
import { sampleNotes } from '../sample-store/sample-notes.ts';
import { Workbook } from './ooxml/workbook.ts';
import { XlsxPackage } from './ooxml/xlsx-package.ts';
import { StoreWorkbook } from './store-workbook.ts';

/**
 * A planilha de exemplo depois de passar pelo LibreOffice, onde uma pessoa: criou a coluna
 * "Prateleira" no meio e "Lucro por unidade" no fim, pintou uma célula, digitou um preço, mudou
 * uma margem, fez conta na quantidade, comentou uma célula e criou uma aba com gráfico.
 */
const OWNER_WORKBOOK = new Uint8Array(
  readFileSync(new URL('./fixtures/mexida-pela-loja.xlsx', import.meta.url)),
);
const TODAY = '2026-12-29';
const SETTINGS = SAMPLE_SETTINGS.store;

const workbook = new StoreWorkbook(OWNER_WORKBOOK, SETTINGS);
const stateBefore = workbook.state;
const [groceries] = sampleNotes(TODAY);
const conference = conferNote(
  new TextEncoder().encode(groceries?.xml),
  stateBefore,
  SETTINGS,
  TODAY,
);
if (conference.status !== 'accepted') throw new Error('A nota devia entrar.');
workbook.launch(conference.receipt, 'processadas/nota.xml');
const AFTER = workbook.toBytes(TODAY);

describe('planilha que a loja mexeu em outro programa', () => {
  const productBefore = (code: string) =>
    stateBefore.products.find((product) => product.code === code);
  const productAfter = (code: string) =>
    new StoreWorkbook(AFTER, SETTINGS).state.products.find((product) => product.code === code);

  it('lê o que a loja mudou antes de lançar a nota', () => {
    expect(productBefore('1')).toMatchObject({ salePrice: reais(5.99), labelPrice: reais(6.09) });
    expect(productBefore('4')?.margin).toBe(percent(35));
    expect(productBefore('6')?.quantity).toBe(units(37));
    expect(productBefore('3')?.priceOwner).toBe('conferente');
  });

  it('respeita o preço digitado e a margem nova', () => {
    expect(productAfter('1')).toMatchObject({ salePrice: reais(5.99), priceOwner: 'store' });
    // Açúcar: 3,20 ÷ 0,65 = 4,92, e o primeiro preço que termina em 9 é 4,99.
    expect(productAfter('4')?.salePrice).toBe(reais(4.99));
  });

  it('não perde coluna, fórmula, formato nem anotação da loja', () => {
    const before = Workbook.open(OWNER_WORKBOOK).sheet('Estoque');
    const after = Workbook.open(AFTER).sheet('Estoque');
    const SHELF = 4;
    const PROFIT = 19;
    for (let row = 6; row <= 24; row += 1) {
      expect(after.read(row, SHELF), `prateleira da linha ${row}`).toEqual(before.read(row, SHELF));
      const formula = (sheet: typeof after) => sheet.worksheet.cell(row, PROFIT)?.formula;
      expect(formula(after), `lucro da linha ${row}`).toBe(formula(before));
      for (const [column, cell] of before.worksheet.cellsOf(row)) {
        expect(after.worksheet.cell(row, column)?.style).toBe(cell.style);
      }
    }
  });

  it('devolve gráfico, comentário, desenho, estilos e a aba da loja sem tocar', () => {
    const before = XlsxPackage.open(OWNER_WORKBOOK);
    const after = XlsxPackage.open(AFTER);
    expect(after.partNames.sort()).toEqual(before.partNames.sort());
    for (const path of [
      'xl/charts/chart1.xml',
      'xl/comments1.xml',
      'xl/drawings/drawing1.xml',
      'xl/drawings/vmlDrawing1.vml',
      'xl/styles.xml',
      'xl/theme/theme1.xml',
    ]) {
      expect(after.readText(path), path).toBe(before.readText(path));
    }
    // Na aba da loja só sai o resultado velho da fórmula, para o Excel refazer a conta.
    const ownerSheet = before.readText('xl/worksheets/sheet8.xml');
    expect(after.readText('xl/worksheets/sheet8.xml')).toBe(
      ownerSheet.replace(/<\/f><v>[^<]*<\/v>/, '</f>'),
    );
  });
});
