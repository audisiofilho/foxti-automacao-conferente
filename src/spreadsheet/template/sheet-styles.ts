// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.
import type { ColumnFormat } from '../table-definition.ts';
import type { CellStyle, ConditionalStyle } from './style-book.ts';

/** As cores das vias do talão, as mesmas do resumo, das etiquetas e da demonstração. */
export const INK = '12296B';
const FAINT_INK = '55659A';
const LINE = 'C5CEE6';
const RED = 'C8102E';
const PALE_RED = 'FFE3E6';
const PALE_YELLOW = 'FFF1A6';
const GRAY = '8A93AD';

export const VIA_COLORS = {
  white: 'EEF1F8',
  yellow: 'FFE047',
  pink: 'FFB3CB',
  blue: 'A5DAF7',
} as const;

export type Via = keyof typeof VIA_COLORS;

export const BASE_STYLE: CellStyle = { color: INK };
export const TITLE_STYLE: CellStyle = { color: INK, size: 20, isBold: true };
export const SUBTITLE_STYLE: CellStyle = { color: FAINT_INK, size: 10 };
export const CAPTION_STYLE: CellStyle = {
  color: FAINT_INK,
  size: 9,
  vertical: 'bottom',
  horizontal: 'left',
  indent: 1,
};
export const LEGEND_STYLE: CellStyle = {
  color: FAINT_INK,
  size: 9,
  wraps: true,
  horizontal: 'left',
};

export function summaryStyle(numberFormat: string): CellStyle {
  return {
    color: INK,
    size: 14,
    isBold: true,
    numberFormat,
    horizontal: 'left',
    border: 'bottom',
    borderColor: INK,
    indent: 1,
  };
}

/**
 * Título colorido: a loja pode mudar a coluna. Título claro: quem preenche é o Conferente. O texto
 * fica em cima porque o botão do filtro ocupa o canto de baixo.
 */
export function headerStyle(via: Via, isEditable: boolean): CellStyle {
  return {
    color: INK,
    isBold: true,
    size: 10,
    fill: isEditable ? VIA_COLORS[via] : VIA_COLORS.white,
    border: 'box',
    borderColor: INK,
    wraps: true,
    horizontal: 'center',
    vertical: 'top',
  };
}

export const NUMBER_FORMATS = {
  money: '"R$" #,##0.00;[Red]-"R$" #,##0.00',
  cost: '"R$" #,##0.00##',
  percent: '0.0%',
  change: '+0.0%;-0.0%;0%',
  date: 'dd/mm/yyyy',
  text: '@',
  whole: '#,##0',
} as const;

const BODY: CellStyle = { color: INK, border: 'bottom', borderColor: LINE };

export const COLUMN_STYLES: Readonly<Record<ColumnFormat, CellStyle>> = {
  text: { ...BODY, horizontal: 'left', indent: 1 },
  longText: { ...BODY, horizontal: 'left', indent: 1, size: 9 },
  plainText: { ...BODY, horizontal: 'left', numberFormat: NUMBER_FORMATS.text, indent: 1 },
  centered: { ...BODY, horizontal: 'center' },
  number: { ...BODY, horizontal: 'right', indent: 1 },
  money: { ...BODY, numberFormat: NUMBER_FORMATS.money, horizontal: 'right', indent: 1 },
  cost: { ...BODY, numberFormat: NUMBER_FORMATS.cost, horizontal: 'right', indent: 1 },
  percent: { ...BODY, numberFormat: NUMBER_FORMATS.percent, horizontal: 'center' },
  change: { ...BODY, numberFormat: NUMBER_FORMATS.change, horizontal: 'center' },
  date: { ...BODY, numberFormat: NUMBER_FORMATS.date, horizontal: 'center' },
};

export const HIGHLIGHTS = {
  danger: { color: RED, fill: PALE_RED, isBold: true },
  dangerText: { color: RED, isBold: true },
  fillIn: { fill: PALE_YELLOW },
  attention: { fill: PALE_YELLOW, isBold: true },
  done: { color: GRAY, isStruck: true },
  quiet: { color: GRAY },
} as const satisfies Record<string, ConditionalStyle>;
