// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.
import { WorkbookProblemError } from '../workbook-problem.ts';
import { SharedStrings } from './shared-strings.ts';
import { Sheet } from './sheet.ts';
import { TablePart } from './table-part.ts';
import { dropFormulaResults, Worksheet } from './worksheet.ts';
import { XlsxPackage } from './xlsx-package.ts';
import { readAttribute, writeAttribute } from './xml-text.ts';

const WORKBOOK = 'xl/workbook.xml';
const WORKBOOK_RELATIONS = 'xl/_rels/workbook.xml.rels';
const SHARED_STRINGS = 'xl/sharedStrings.xml';
const CALCULATION_CHAIN = 'xl/calcChain.xml';
const CONTENT_TYPES = '[Content_Types].xml';

const SHEET = /<sheet\b([^>]*?)\/?>/g;
const RELATION = /<Relationship\b([^>]*?)\/?>/g;
const CALCULATION = /<calcPr\b([^>]*?)\/>/;

interface OpenSheet {
  path: string;
  sheet: Sheet;
}

/** Um .xlsx aberto para mudança. Só as abas pedidas são interpretadas. */
export class Workbook {
  readonly #package: XlsxPackage;
  readonly #strings: SharedStrings;
  readonly #open = new Map<string, OpenSheet>();

  private constructor(content: XlsxPackage) {
    this.#package = content;
    this.#strings = new SharedStrings(content.readText(SHARED_STRINGS));
  }

  static open(content: Uint8Array): Workbook {
    const opened = XlsxPackage.open(content);
    if (!opened.has(WORKBOOK) || !opened.has(SHARED_STRINGS)) {
      throw new WorkbookProblemError({ kind: 'not-a-workbook' });
    }
    return new Workbook(opened);
  }

  sheet(name: string): Sheet {
    const opened = this.#open.get(name);
    if (opened) return opened.sheet;
    const path = this.#sheetPaths().get(name);
    if (path === undefined) throw new WorkbookProblemError({ kind: 'missing-sheet', sheet: name });

    const worksheet = new Worksheet(this.#package.readText(path));
    const sheet = new Sheet(name, worksheet, this.#strings, this.#tableOf(path));
    this.#open.set(name, { path, sheet });
    return sheet;
  }

  toBytes(): Uint8Array {
    for (const path of this.#sheetPaths().values()) this.#writeSheet(path);
    this.#package.writeText(SHARED_STRINGS, this.#strings.toXml());
    this.#askForRecalculation();
    return this.#package.toBytes();
  }

  #writeSheet(path: string): void {
    const opened = [...this.#open.values()].find((candidate) => candidate.path === path);
    if (!opened) {
      this.#package.writeText(path, dropFormulaResults(this.#package.readText(path)));
      return;
    }
    const { worksheet, table } = opened.sheet;
    worksheet.forgetOldResults();
    this.#package.writeText(path, worksheet.toXml());
    if (table) this.#package.writeText(table.path, table.toXml());
  }

  #sheetPaths(): Map<string, string> {
    const relations = this.#relationsOf(WORKBOOK_RELATIONS);
    const paths = new Map<string, string>();
    for (const [, attributes = ''] of this.#package.readText(WORKBOOK).matchAll(SHEET)) {
      const relation = relations.get(readAttribute(attributes, 'r:id') ?? '');
      const name = readAttribute(attributes, 'name');
      if (relation?.type.endsWith('/worksheet') && name !== null) {
        paths.set(name, resolvePath('xl/', relation.target));
      }
    }
    return paths;
  }

  #tableOf(sheetPath: string): TablePart | null {
    const folder = sheetPath.slice(0, sheetPath.lastIndexOf('/') + 1);
    const relationsPath = `${folder}_rels/${sheetPath.slice(folder.length)}.rels`;
    if (!this.#package.has(relationsPath)) return null;
    for (const { type, target } of this.#relationsOf(relationsPath).values()) {
      if (!type.endsWith('/table')) continue;
      const path = resolvePath(folder, target);
      return new TablePart(path, this.#package.readText(path));
    }
    return null;
  }

  #relationsOf(path: string): Map<string, { type: string; target: string }> {
    const relations = new Map<string, { type: string; target: string }>();
    for (const [, attributes = ''] of this.#package.readText(path).matchAll(RELATION)) {
      relations.set(readAttribute(attributes, 'Id') ?? '', {
        type: readAttribute(attributes, 'Type') ?? '',
        target: readAttribute(attributes, 'Target') ?? '',
      });
    }
    return relations;
  }

  /**
   * Pede ao Excel que refaça as contas ao abrir. A lista de ordem de cálculo sai junto: o Excel a
   * recria, e com ela desatualizada ele diz que o arquivo está corrompido.
   */
  #askForRecalculation(): void {
    const workbook = this.#package.readText(WORKBOOK);
    const attributes = CALCULATION.exec(workbook)?.[1] ?? '';
    const calculation = `<calcPr${writeAttribute(attributes, 'fullCalcOnLoad', '1')}/>`;
    this.#package.writeText(
      WORKBOOK,
      CALCULATION.test(workbook)
        ? workbook.replace(CALCULATION, calculation)
        : workbook.replace('</sheets>', `</sheets>${calculation}`),
    );
    if (!this.#package.has(CALCULATION_CHAIN)) return;
    this.#package.remove(CALCULATION_CHAIN);
    this.#removeMention(CONTENT_TYPES, /<Override\b[^>]*calcChain\.xml[^>]*\/>/);
    this.#removeMention(WORKBOOK_RELATIONS, /<Relationship\b[^>]*calcChain\.xml[^>]*\/>/);
  }

  #removeMention(path: string, mention: RegExp): void {
    this.#package.writeText(path, this.#package.readText(path).replace(mention, ''));
  }
}

/** O endereço de uma parte pode vir como "/xl/x.xml", "x.xml" ou "../x.xml". */
function resolvePath(folder: string, target: string): string {
  if (target.startsWith('/')) return target.slice(1);
  const steps = folder.split('/').slice(0, -1);
  for (const step of target.split('/')) {
    if (step === '..') steps.pop();
    else if (step !== '.') steps.push(step);
  }
  return steps.join('/');
}
