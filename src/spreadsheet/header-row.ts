// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.
import { readText } from './cell-readings.ts';
import type { Sheet } from './ooxml/sheet.ts';
import { fieldsOf, type TableDefinition } from './table-definition.ts';
import { WorkbookProblemError } from './workbook-problem.ts';

const LAST_HEADER_ROW = 40;

export interface HeaderRow<Field extends string> {
  row: number;
  columns: ReadonlyMap<Field, number>;
}

/** Acha a linha dos títulos: é a que tem mais nomes conhecidos. Diz qual falta, se faltar. */
export function locateHeader<Field extends string>(
  sheet: Sheet,
  definition: TableDefinition<Field>,
): HeaderRow<Field> {
  const fields = fieldsOf(definition);
  let best = { row: 0, columns: new Map<Field, number>() };
  for (const row of sheet.worksheet.rowNumbers.filter((number) => number <= LAST_HEADER_ROW)) {
    const columns = new Map<Field, number>();
    for (const column of sheet.worksheet.cellsOf(row).keys()) {
      const title = normalizeTitle(readText(sheet.read(row, column)) ?? '');
      const field = fields.find(
        (candidate) => normalizeTitle(definition.columns[candidate].header) === title,
      );
      if (field && !columns.has(field)) columns.set(field, column);
    }
    if (columns.size > best.columns.size) best = { row, columns };
  }
  const missing = fields.find((field) => !best.columns.has(field));
  if (missing) {
    const column = definition.columns[missing].header;
    throw new WorkbookProblemError({ kind: 'missing-column', sheet: sheet.name, column });
  }
  return best;
}

function normalizeTitle(text: string): string {
  return text
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}
