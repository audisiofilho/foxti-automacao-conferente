// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.
import { cellName, columnName, formatRange } from '../ooxml/cell-reference.ts';
import { escapeXml } from '../ooxml/xml-text.ts';
import { fieldsOf } from '../table-definition.ts';
import type { Choice, Highlight, SheetLayout } from './sheet-layout.ts';
import { COLUMN_STYLES, VIA_COLORS } from './sheet-styles.ts';
import type { StyleBook } from './style-book.ts';

const MAIN_NAMESPACE = 'http://schemas.openxmlformats.org/spreadsheetml/2006/main';
const RELATIONS_NAMESPACE = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
const LAST_ROW = 1_048_576;
const A4 = 9;
const SMALLEST_READABLE_COLUMN = 0.7;

export const TITLE_ROW = 1;
export const SUBTITLE_ROW = 2;
export const CAPTION_ROW = 3;
export const SUMMARY_ROW = 4;

/** Os títulos ficam logo abaixo dos quadros, ou do subtítulo quando a aba não tem quadro. */
export function headerRowOf(layout: SheetLayout): number {
  return layout.summary.length > 0 ? SUMMARY_ROW + 2 : SUBTITLE_ROW + 2;
}

/** Escreve a aba vazia. O XML tem ordem obrigatória: fora dela o Excel acusa arquivo corrompido. */
export function worksheetXml(layout: SheetLayout, styles: StyleBook, isFirst: boolean): string {
  const { definition } = layout;
  const headerRow = headerRowOf(layout);
  const firstRow = headerRow + 1;
  const columns = fieldsOf(definition).map((field, index) => {
    const { width, format } = definition.columns[field] ?? { width: 10, format: 'text' as const };
    const style = styles.idOf(COLUMN_STYLES[format]);
    const position = index + 1;
    return (
      `<col min="${position}" max="${position}" width="${width + SMALLEST_READABLE_COLUMN}"` +
      ` style="${style}" customWidth="1"/>`
    );
  });
  const pane = `<pane ySplit="${headerRow}" topLeftCell="A${firstRow}" activePane="bottomLeft" state="frozen"/>`;
  const selection = `<selection pane="bottomLeft" activeCell="A${firstRow}" sqref="A${firstRow}"/>`;
  return (
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n' +
    `<worksheet xmlns="${MAIN_NAMESPACE}" xmlns:r="${RELATIONS_NAMESPACE}">` +
    `<sheetPr><tabColor rgb="FF${VIA_COLORS[layout.via]}"/><pageSetUpPr fitToPage="1"/></sheetPr>` +
    `<dimension ref="A1:A1"/>` +
    `<sheetViews><sheetView showGridLines="0"${isFirst ? ' tabSelected="1"' : ''} workbookViewId="0">` +
    `${pane}${selection}</sheetView></sheetViews>` +
    '<sheetFormatPr defaultRowHeight="18" customHeight="1"/>' +
    `<cols>${columns.join('')}</cols><sheetData/>` +
    layout.highlights
      .map((highlight, index) => highlightXml(layout, highlight, index + 1, styles))
      .join('') +
    choicesXml(layout, firstRow) +
    '<pageMargins left="0.4" right="0.4" top="0.5" bottom="0.6" header="0.3" footer="0.3"/>' +
    `<pageSetup paperSize="${A4}" orientation="landscape" fitToWidth="1" fitToHeight="0"/>` +
    `<headerFooter><oddFooter>&amp;L${escapeXml(definition.sheet)}&amp;RPágina &amp;P de &amp;N</oddFooter></headerFooter>` +
    '<tableParts count="1"><tablePart r:id="rId1"/></tableParts></worksheet>'
  );
}

export function tableXml(
  layout: SheetLayout,
  id: number,
  calculated: ReadonlyMap<string, string>,
): string {
  const { definition } = layout;
  const fields = fieldsOf(definition);
  const headerRow = headerRowOf(layout);
  const range = formatRange({
    firstRow: headerRow,
    lastRow: headerRow + 1,
    firstColumn: 1,
    lastColumn: fields.length,
  });
  const columns = fields.map((field, index) => {
    const attributes = `id="${index + 1}" name="${escapeXml(definition.columns[field]?.header ?? '')}"`;
    const formula = calculated.get(field);
    return formula === undefined
      ? `<tableColumn ${attributes}/>`
      : `<tableColumn ${attributes}><calculatedColumnFormula>${escapeXml(formula)}</calculatedColumnFormula></tableColumn>`;
  });
  return (
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n' +
    `<table xmlns="${MAIN_NAMESPACE}" id="${id}" name="${definition.table}"` +
    ` displayName="${definition.table}" ref="${range}" totalsRowShown="0">` +
    `<autoFilter ref="${range}"/>` +
    `<tableColumns count="${fields.length}">${columns.join('')}</tableColumns>` +
    '<tableStyleInfo showFirstColumn="0" showLastColumn="0" showRowStripes="0" showColumnStripes="0"/>' +
    '</table>'
  );
}

function highlightXml(
  layout: SheetLayout,
  highlight: Highlight<string>,
  priority: number,
  styles: StyleBook,
): string {
  const fields = fieldsOf(layout.definition);
  const firstRow = headerRowOf(layout) + 1;
  const letterOf = (field: string): string => columnName(fields.indexOf(field) + 1);
  const ranges = (highlight.fields ?? [`${fields[0] ?? ''}:${fields.at(-1) ?? ''}`]).map((item) => {
    const [first = '', last = first] = item.split(':');
    return `${letterOf(first)}${firstRow}:${letterOf(last)}${LAST_ROW}`;
  });
  const condition = highlight.when((field) => `$${letterOf(field)}${firstRow}`);
  return (
    `<conditionalFormatting sqref="${ranges.join(' ')}">` +
    `<cfRule type="expression" dxfId="${styles.conditionalId(highlight.style)}" priority="${priority}">` +
    `<formula>${escapeXml(condition)}</formula></cfRule></conditionalFormatting>`
  );
}

function choicesXml(layout: SheetLayout, firstRow: number): string {
  const { choices, definition } = layout;
  if (choices.length === 0) return '';
  const fields = fieldsOf(definition);
  const rules = choices.map((choice) => {
    const column = fields.indexOf(choice.field) + 1;
    const range = `${cellName(firstRow, column)}:${cellName(LAST_ROW, column)}`;
    return choiceXml(choice, range);
  });
  return `<dataValidations count="${rules.length}">${rules.join('')}</dataValidations>`;
}

function choiceXml({ rule, title, help }: Choice<string>, range: string): string {
  const texts =
    ` errorTitle="${escapeXml(title)}" error="${escapeXml(help)}"` +
    ` promptTitle="${escapeXml(title)}" prompt="${escapeXml(help)}"`;
  const common = ` allowBlank="1" showInputMessage="1" showErrorMessage="1"${texts} sqref="${range}"`;
  return rule.kind === 'list'
    ? `<dataValidation type="list"${common}><formula1>"${rule.options.join(',')}"</formula1></dataValidation>`
    : `<dataValidation type="decimal" operator="between"${common}><formula1>${rule.from}</formula1><formula2>${rule.to}</formula2></dataValidation>`;
}
