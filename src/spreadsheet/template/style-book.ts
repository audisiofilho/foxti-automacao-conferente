// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.
import { escapeXml } from '../ooxml/xml-text.ts';

export interface CellStyle {
  size?: number;
  color?: string;
  isBold?: boolean;
  isStruck?: boolean;
  fill?: string;
  /** Linha fina embaixo, como em formulário, ou a caixa inteira. */
  border?: 'bottom' | 'box';
  borderColor?: string;
  numberFormat?: string;
  horizontal?: 'left' | 'center' | 'right';
  vertical?: 'top' | 'center' | 'bottom';
  wraps?: boolean;
  indent?: number;
}

export interface ConditionalStyle {
  color?: string;
  fill?: string;
  isBold?: boolean;
  isStruck?: boolean;
}

const FONT_NAME = 'Calibri';
const DEFAULT_SIZE = 11;
/** Os números até 163 são dos formatos que já vêm no Excel. */
const FIRST_CUSTOM_FORMAT = 164;
const TEXT_FORMAT = '@';
const TEXT_FORMAT_ID = 49;

/** Junta os estilos que as abas pedem e escreve o styles.xml, sem repetir nenhum. */
export class StyleBook {
  readonly #fonts: string[] = [];
  readonly #fills = ['<fill><patternFill patternType="none"/></fill>', gray125()];
  readonly #borders = ['<border><left/><right/><top/><bottom/><diagonal/></border>'];
  readonly #formats: string[] = [];
  readonly #styles: string[] = [];
  readonly #conditionals: string[] = [];

  constructor(base: CellStyle) {
    this.idOf(base);
  }

  idOf(style: CellStyle): string {
    const font = position(this.#fonts, fontXml(style));
    const fill = style.fill ? position(this.#fills, solidFill(style.fill)) : 0;
    const border = position(this.#borders, borderXml(style));
    const format = this.#formatId(style.numberFormat);
    const alignment =
      `<alignment vertical="${style.vertical ?? 'center'}"` +
      (style.horizontal ? ` horizontal="${style.horizontal}"` : '') +
      (style.wraps ? ' wrapText="1"' : '') +
      (style.indent ? ` indent="${style.indent}"` : '') +
      '/>';
    const xml =
      `<xf numFmtId="${format}" fontId="${font}" fillId="${fill}" borderId="${border}" xfId="0"` +
      ` applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1">` +
      `${alignment}</xf>`;
    return String(position(this.#styles, xml));
  }

  conditionalId(style: ConditionalStyle): number {
    const font =
      `<font>${style.isBold ? '<b/>' : ''}${style.isStruck ? '<strike/>' : ''}` +
      `${style.color ? color(style.color) : ''}</font>`;
    const fill = style.fill
      ? `<fill><patternFill patternType="solid"><fgColor rgb="FF${style.fill}"/>` +
        `<bgColor rgb="FF${style.fill}"/></patternFill></fill>`
      : '';
    return position(this.#conditionals, `<dxf>${font}${fill}</dxf>`);
  }

  toXml(): string {
    const formats = this.#formats.map(
      (code, index) =>
        `<numFmt numFmtId="${FIRST_CUSTOM_FORMAT + index}" formatCode="${escapeXml(code)}"/>`,
    );
    return (
      '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n' +
      '<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">' +
      list('numFmts', formats) +
      list('fonts', this.#fonts) +
      list('fills', this.#fills) +
      list('borders', this.#borders) +
      '<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>' +
      list('cellXfs', this.#styles) +
      '<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles>' +
      list('dxfs', this.#conditionals) +
      '</styleSheet>'
    );
  }

  #formatId(code: string | undefined): number {
    if (code === undefined) return 0;
    if (code === TEXT_FORMAT) return TEXT_FORMAT_ID;
    return FIRST_CUSTOM_FORMAT + position(this.#formats, code);
  }
}

/** Posição do item na lista, incluindo-o se for novo. */
function position(items: string[], item: string): number {
  const known = items.indexOf(item);
  return known === -1 ? items.push(item) - 1 : known;
}

function list(name: string, items: readonly string[]): string {
  return items.length === 0 ? '' : `<${name} count="${items.length}">${items.join('')}</${name}>`;
}

function fontXml(style: CellStyle): string {
  return (
    `<font>${style.isBold ? '<b/>' : ''}${style.isStruck ? '<strike/>' : ''}` +
    `<sz val="${style.size ?? DEFAULT_SIZE}"/>${color(style.color ?? '000000')}` +
    `<name val="${FONT_NAME}"/><family val="2"/></font>`
  );
}

function borderXml({ border, borderColor = '000000' }: CellStyle): string {
  const line = (side: string, isDrawn: boolean): string =>
    isDrawn ? `<${side} style="thin">${color(borderColor)}</${side}>` : `<${side}/>`;
  const isBox = border === 'box';
  return (
    `<border>${line('left', isBox)}${line('right', isBox)}${line('top', isBox)}` +
    `${line('bottom', border !== undefined)}<diagonal/></border>`
  );
}

function solidFill(rgb: string): string {
  return `<fill><patternFill patternType="solid"><fgColor rgb="FF${rgb}"/><bgColor indexed="64"/></patternFill></fill>`;
}

/** O Excel exige este segundo preenchimento, mesmo sem uso. */
function gray125(): string {
  return '<fill><patternFill patternType="gray125"/></fill>';
}

function color(rgb: string): string {
  return `<color rgb="FF${rgb}"/>`;
}
