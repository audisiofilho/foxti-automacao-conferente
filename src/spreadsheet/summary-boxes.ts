// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.
import { textCell } from './cell-inputs.ts';
import { readText } from './cell-readings.ts';
import type { CellInput } from './ooxml/sheet.ts';
import type { SheetTable } from './sheet-table.ts';
import { SHEET_LAYOUTS } from './template/sheet-layout.ts';

/**
 * Refaz os quadros do alto da aba. Eles são achados pela legenda, porque a loja pode ter mudado
 * as linhas de lugar. Quadro que a loja apagou continua apagado.
 */
export function writeSummary(table: SheetTable<string>, values: readonly CellInput[]): void {
  const { sheet, headerRow } = table;
  const layout = SHEET_LAYOUTS.find(({ definition }) => definition.sheet === sheet.name);
  layout?.summary.forEach((box, index) => {
    const caption = findText(table, headerRow, (text) => text === box.caption);
    const value = values[index];
    if (caption && value) sheet.write(caption.row + 1, caption.column, value);
  });
}

/** Troca a linha de baixo do título, a que começa com o nome da loja. */
export function writeSubtitle(table: SheetTable<string>, storeName: string, text: string): void {
  const start = `${storeName}.`;
  const subtitle = findText(table, table.headerRow, (found) => found.startsWith(start));
  if (subtitle) table.sheet.write(subtitle.row, subtitle.column, textCell(`${start} ${text}`));
}

function findText(
  { sheet }: SheetTable<string>,
  headerRow: number,
  matches: (text: string) => boolean,
): { row: number; column: number } | null {
  for (const row of sheet.worksheet.rowNumbers.filter((number) => number < headerRow)) {
    for (const column of sheet.worksheet.cellsOf(row).keys()) {
      if (matches(readText(sheet.read(row, column)) ?? '')) return { row, column };
    }
  }
  return null;
}
