// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.
import { strToU8 } from 'fflate';
import type { PriceRounding } from '../../domain/pricing.ts';
import { daysLeftFormula, statusFormula, suggestedPriceFormula } from '../formulas.ts';
import { BLANK_CELL, textCell } from '../cell-inputs.ts';
import { Workbook } from '../ooxml/workbook.ts';
import { XlsxPackage } from '../ooxml/xlsx-package.ts';
import { escapeXml } from '../ooxml/xml-text.ts';
import { fieldsOf } from '../table-definition.ts';
import { LOTS, STOCK, type StockField } from '../tables.ts';
import { SHEET_LAYOUTS, type SheetLayout } from './sheet-layout.ts';
import {
  CAPTION_ROW,
  headerRowOf,
  SUBTITLE_ROW,
  SUMMARY_ROW,
  tableXml,
  TITLE_ROW,
  worksheetXml,
} from './sheet-parts.ts';
import {
  BASE_STYLE,
  CAPTION_STYLE,
  headerStyle,
  LEGEND_STYLE,
  SUBTITLE_STYLE,
  summaryStyle,
  TITLE_STYLE,
} from './sheet-styles.ts';
import { StyleBook } from './style-book.ts';

const XML_DECLARATION = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n';
const PACKAGE_RELATIONS = 'http://schemas.openxmlformats.org/package/2006/relationships';
const OFFICE_RELATIONS = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
const SPREADSHEET = 'application/vnd.openxmlformats-officedocument.spreadsheetml';
const TITLE_HEIGHT = 34;
const HEADER_HEIGHT = 34;
const SUMMARY_HEIGHT = 26;

/** Cria a planilha de uma loja nova: todas as abas prontas, sem nenhum produto. */
export function createWorkbook(storeName: string, rounding: PriceRounding): Uint8Array {
  const styles = new StyleBook(BASE_STYLE);
  const calculated = calculatedColumns(rounding);
  const parts = new Map<string, string>();

  SHEET_LAYOUTS.forEach((layout, index) => {
    const id = index + 1;
    const formulas = calculated.get(layout.definition.table) ?? new Map<string, string>();
    parts.set(`xl/worksheets/sheet${id}.xml`, worksheetXml(layout, styles, index === 0));
    parts.set(`xl/tables/table${id}.xml`, tableXml(layout, id, formulas));
    parts.set(
      `xl/worksheets/_rels/sheet${id}.xml.rels`,
      relationsXml([['table', `../tables/table${id}.xml`]]),
    );
  });
  const headings = headingStyles(styles);

  parts.set('[Content_Types].xml', contentTypesXml());
  parts.set(
    '_rels/.rels',
    XML_DECLARATION +
      `<Relationships xmlns="${PACKAGE_RELATIONS}">` +
      `<Relationship Id="rId1" Type="${OFFICE_RELATIONS}/officeDocument" Target="xl/workbook.xml"/>` +
      `<Relationship Id="rId2" Type="${PACKAGE_RELATIONS}/metadata/core-properties" Target="docProps/core.xml"/>` +
      '</Relationships>',
  );
  parts.set('docProps/core.xml', propertiesXml(storeName));
  parts.set('xl/workbook.xml', workbookXml());
  parts.set(
    'xl/_rels/workbook.xml.rels',
    relationsXml([
      ...SHEET_LAYOUTS.map(
        (_, index) => ['worksheet', `worksheets/sheet${index + 1}.xml`] as const,
      ),
      ['styles', 'styles.xml'],
      ['sharedStrings', 'sharedStrings.xml'],
    ]),
  );
  parts.set('xl/styles.xml', styles.toXml());
  parts.set(
    'xl/sharedStrings.xml',
    `${XML_DECLARATION}<sst xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"/>`,
  );

  const files = [...parts].map(([path, xml]) => [path, strToU8(xml)] as const);
  const workbook = Workbook.open(new XlsxPackage(files).toBytes());
  for (const layout of SHEET_LAYOUTS) writeHeadings(workbook, layout, headings, storeName);
  return workbook.toBytes();
}

interface HeadingStyles {
  blank: string;
  title: string;
  subtitle: string;
  caption: string;
  legend: string;
  summary: (numberFormat: string) => string;
  header: (layout: SheetLayout, isEditable: boolean) => string;
}

/** Os estilos precisam existir antes de o styles.xml ser escrito. */
function headingStyles(styles: StyleBook): HeadingStyles {
  const headings: HeadingStyles = {
    blank: styles.idOf(BASE_STYLE),
    title: styles.idOf(TITLE_STYLE),
    subtitle: styles.idOf(SUBTITLE_STYLE),
    caption: styles.idOf(CAPTION_STYLE),
    legend: styles.idOf(LEGEND_STYLE),
    summary: (numberFormat) => styles.idOf(summaryStyle(numberFormat)),
    header: (layout, isEditable) => styles.idOf(headerStyle(layout.via, isEditable)),
  };
  for (const layout of SHEET_LAYOUTS) {
    for (const box of layout.summary) headings.summary(box.numberFormat);
    headings.header(layout, true);
    headings.header(layout, false);
  }
  return headings;
}

function writeHeadings(
  workbook: Workbook,
  layout: SheetLayout,
  styles: HeadingStyles,
  storeName: string,
): void {
  const { definition, summary } = layout;
  const sheet = workbook.sheet(definition.sheet);
  const headerRow = headerRowOf(layout);
  const fields = fieldsOf(definition);
  const write = (row: number, column: number, text: string, style: string): void => {
    sheet.write(row, column, textCell(text), style);
  };

  // Sem isto, o alto da aba herda as linhas de formulário que as colunas têm.
  for (let row = TITLE_ROW; row < headerRow; row += 1) {
    fields.forEach((_, index) => {
      sheet.write(row, index + 1, BLANK_CELL, styles.blank);
    });
  }
  write(TITLE_ROW, 1, definition.sheet, styles.title);
  write(SUBTITLE_ROW, 1, `${storeName}. ${layout.subtitle}`, styles.subtitle);
  sheet.worksheet.setRowHeight(TITLE_ROW, TITLE_HEIGHT);

  summary.forEach((box, index) => {
    write(CAPTION_ROW, index + 1, box.caption, styles.caption);
    const zero = { kind: 'number', decimal: '0' } as const;
    sheet.write(SUMMARY_ROW, index + 1, zero, styles.summary(box.numberFormat));
  });
  if (summary.length > 0) sheet.worksheet.setRowHeight(SUMMARY_ROW, SUMMARY_HEIGHT);

  const hasEditableColumn = fields.some((field) => definition.columns[field]?.isEditable);
  fields.forEach((field, index) => {
    const column = definition.columns[field];
    if (!column) return;
    const isColored = column.isEditable === true || !hasEditableColumn;
    write(headerRow, index + 1, column.header, styles.header(layout, isColored));
  });
  sheet.worksheet.setRowHeight(headerRow, HEADER_HEIGHT);
  if (layout.legend) write(headerRow - 1, 1, layout.legend, styles.subtitle);
}

/** Fórmulas que o próprio Excel repete quando a loja digita um produto novo embaixo da tabela. */
function calculatedColumns(rounding: PriceRounding): Map<string, Map<string, string>> {
  const thisRow = (field: StockField): string =>
    `${STOCK.table}[[#This Row],[${STOCK.columns[field].header}]]`;
  const expiresOn = `${LOTS.table}[[#This Row],[${LOTS.columns.expiresOn.header}]]`;
  return new Map([
    [
      STOCK.table,
      new Map([
        ['suggestedPrice', suggestedPriceFormula(thisRow, rounding)],
        ['status', statusFormula(thisRow)],
      ]),
    ],
    [LOTS.table, new Map([['daysLeft', daysLeftFormula(expiresOn)]])],
  ]);
}

function workbookXml(): string {
  const sheets = SHEET_LAYOUTS.map(
    ({ definition }, index) =>
      `<sheet name="${escapeXml(definition.sheet)}" sheetId="${index + 1}" r:id="rId${index + 1}"/>`,
  );
  // Repete os títulos no alto de cada página impressa.
  const printTitles = SHEET_LAYOUTS.map((layout, index) => {
    const row = headerRowOf(layout);
    const rows = `'${escapeXml(layout.definition.sheet)}'!$${row}:$${row}`;
    return `<definedName name="_xlnm.Print_Titles" localSheetId="${index}">${rows}</definedName>`;
  });
  return (
    XML_DECLARATION +
    '<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"' +
    ` xmlns:r="${OFFICE_RELATIONS}"><bookViews><workbookView activeTab="0"/></bookViews>` +
    `<sheets>${sheets.join('')}</sheets><definedNames>${printTitles.join('')}</definedNames>` +
    '<calcPr calcId="191029" fullCalcOnLoad="1"/></workbook>'
  );
}

function relationsXml(relations: readonly (readonly [type: string, target: string])[]): string {
  const items = relations.map(
    ([type, target], index) =>
      `<Relationship Id="rId${index + 1}" Type="${OFFICE_RELATIONS}/${type}" Target="${target}"/>`,
  );
  return `${XML_DECLARATION}<Relationships xmlns="${PACKAGE_RELATIONS}">${items.join('')}</Relationships>`;
}

function contentTypesXml(): string {
  const override = (path: string, type: string): string =>
    `<Override PartName="/${path}" ContentType="${type}+xml"/>`;
  const sheets = SHEET_LAYOUTS.flatMap((_, index) => [
    override(`xl/worksheets/sheet${index + 1}.xml`, `${SPREADSHEET}.worksheet`),
    override(`xl/tables/table${index + 1}.xml`, `${SPREADSHEET}.table`),
  ]);
  return (
    XML_DECLARATION +
    '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">' +
    '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>' +
    '<Default Extension="xml" ContentType="application/xml"/>' +
    override('xl/workbook.xml', `${SPREADSHEET}.sheet.main`) +
    override('xl/styles.xml', `${SPREADSHEET}.styles`) +
    override('xl/sharedStrings.xml', `${SPREADSHEET}.sharedStrings`) +
    override('docProps/core.xml', 'application/vnd.openxmlformats-package.core-properties') +
    `${sheets.join('')}</Types>`
  );
}

function propertiesXml(storeName: string): string {
  return (
    XML_DECLARATION +
    '<cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties"' +
    ' xmlns:dc="http://purl.org/dc/elements/1.1/">' +
    `<dc:title>Estoque de ${escapeXml(storeName)}</dc:title><dc:creator>Conferente</dc:creator>` +
    '</cp:coreProperties>'
  );
}
