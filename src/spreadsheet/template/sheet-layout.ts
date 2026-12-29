// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.
import type { TableDefinition } from '../table-definition.ts';
import { BILLS, ENTRIES, INVOICES, LINKS, LOTS, PRICES, STOCK } from '../tables.ts';
import { HIGHLIGHTS, NUMBER_FORMATS, type Via } from './sheet-styles.ts';
import type { ConditionalStyle } from './style-book.ts';

/** Um quadro do alto da aba, com legenda em cima e valor embaixo, como no DANFE. */
export interface SummaryBox {
  caption: string;
  numberFormat: string;
}

export interface Highlight<Field extends string> {
  /** Colunas pintadas. Sem elas, pinta a linha toda. */
  fields?: readonly Field[];
  /** Condição escrita para a linha da vez: cada campo vira "$F7". */
  when: (cell: (field: Field) => string) => string;
  style: ConditionalStyle;
}

export interface Choice<Field extends string> {
  field: Field;
  title: string;
  help: string;
  rule:
    { kind: 'list'; options: readonly string[] } | { kind: 'decimal'; from: number; to: number };
}

export interface SheetLayout<Field extends string = string> {
  definition: TableDefinition<Field>;
  via: Via;
  subtitle: string;
  legend?: string;
  summary: readonly SummaryBox[];
  highlights: readonly Highlight<Field>[];
  choices: readonly Choice<Field>[];
}

export const SUBTITLE_OF_NEW_STOCK = 'Ainda sem nota lançada.';

const EDIT_LEGEND =
  'Título colorido: a loja pode mudar. Título cinza: quem preenche é o Conferente.';

const { money, whole } = NUMBER_FORMATS;

/** Confere os campos de cada aba contra a tabela dela, antes de juntar todas em uma lista. */
function layout<Field extends string>(sheet: SheetLayout<Field>): SheetLayout {
  return sheet;
}

export const SHEET_LAYOUTS: readonly SheetLayout[] = [
  layout({
    definition: STOCK,
    via: 'yellow',
    subtitle: SUBTITLE_OF_NEW_STOCK,
    legend: EDIT_LEGEND,
    summary: [
      { caption: 'Produtos', numberFormat: whole },
      { caption: 'Valor do estoque', numberFormat: money },
      { caption: 'Para repor', numberFormat: whole },
      { caption: 'Sem preço', numberFormat: whole },
    ],
    highlights: [
      {
        fields: ['quantity'],
        when: (cell) => `AND(${cell('minimum')}<>"",${cell('quantity')}<=${cell('minimum')})`,
        style: HIGHLIGHTS.danger,
      },
      {
        fields: ['salePrice'],
        when: (cell) => `AND(${cell('code')}<>"",${cell('salePrice')}="")`,
        style: HIGHLIGHTS.fillIn,
      },
      {
        fields: ['suggestedPrice'],
        when: (cell) =>
          `AND(${cell('salePrice')}<>"",${cell('suggestedPrice')}<>"",` +
          `${cell('salePrice')}<${cell('suggestedPrice')})`,
        style: HIGHLIGHTS.dangerText,
      },
      {
        fields: ['status'],
        when: (cell) => `${cell('status')}="Em dia"`,
        style: HIGHLIGHTS.quiet,
      },
    ],
    choices: [
      {
        field: 'priceOwner',
        title: 'Quem define o preço',
        help: 'Conferente: o preço sobe junto com o custo. Loja: o programa não mexe, só avisa.',
        rule: { kind: 'list', options: ['Conferente', 'Loja'] },
      },
      {
        field: 'margin',
        title: 'Margem sobre a venda',
        help: 'Com 30%, de cada R$ 10,00 vendidos R$ 3,00 ficam na loja.',
        rule: { kind: 'decimal', from: 0, to: 0.95 },
      },
    ],
  }),
  layout({
    definition: BILLS,
    via: 'pink',
    subtitle: 'Pagou? Troque a situação para Paga e a conta sai dos totais.',
    summary: [
      { caption: 'Vencidas', numberFormat: money },
      { caption: 'Esta semana', numberFormat: money },
      { caption: 'Semana que vem', numberFormat: money },
      { caption: 'Daqui a 2 semanas', numberFormat: money },
      { caption: 'Daqui a 3 semanas', numberFormat: money },
      { caption: 'Depois', numberFormat: money },
      { caption: 'Total em aberto', numberFormat: money },
    ],
    highlights: [
      { when: (cell) => `${cell('status')}="Paga"`, style: HIGHLIGHTS.done },
      {
        fields: ['dueOn', 'amount', 'status'],
        when: (cell) =>
          `AND(${cell('dueOn')}<>"",${cell('dueOn')}<TODAY(),${cell('status')}<>"Paga")`,
        style: HIGHLIGHTS.danger,
      },
    ],
    choices: [
      {
        field: 'status',
        title: 'Situação da conta',
        help: 'Marque Paga quando pagar. O Conferente não muda esta coluna depois.',
        rule: { kind: 'list', options: ['Em aberto', 'Paga'] },
      },
    ],
  }),
  layout({
    definition: PRICES,
    via: 'blue',
    subtitle: 'Cada mudança de custo e de preço, e o que o Conferente fez com ela.',
    summary: [],
    highlights: [
      {
        fields: ['costChange'],
        when: (cell) => `AND(ISNUMBER(${cell('costChange')}),${cell('costChange')}>0)`,
        style: HIGHLIGHTS.dangerText,
      },
    ],
    choices: [],
  }),
  layout({
    definition: ENTRIES,
    via: 'white',
    subtitle: 'Cada item de cada nota, com a conta da caixa para a unidade.',
    summary: [],
    highlights: [],
    choices: [],
  }),
  layout({
    definition: LOTS,
    via: 'white',
    subtitle: 'Lotes que vieram com validade na nota.',
    summary: [],
    highlights: [
      {
        fields: ['expiresOn', 'daysLeft'],
        when: (cell) => `AND(${cell('expiresOn')}<>"",${cell('expiresOn')}<TODAY())`,
        style: HIGHLIGHTS.danger,
      },
      {
        fields: ['expiresOn', 'daysLeft'],
        when: (cell) => `AND(${cell('expiresOn')}<>"",${cell('expiresOn')}<=TODAY()+30)`,
        style: HIGHLIGHTS.attention,
      },
    ],
    choices: [],
  }),
  layout({
    definition: INVOICES,
    via: 'white',
    subtitle: 'Notas já lançadas. É por esta lista que o Conferente reconhece nota repetida.',
    summary: [],
    highlights: [],
    choices: [],
  }),
  layout({
    definition: LINKS,
    via: 'yellow',
    subtitle: 'O que cada fornecedor chama de um jeito e a loja chama de outro.',
    legend: 'Amarelo pede resposta: escreva quantas unidades vêm em cada embalagem.',
    summary: [],
    highlights: [
      {
        fields: ['unitsFromStore'],
        when: (cell) =>
          `AND(${cell('supplierCode')}<>"",${cell('unitsFromInvoice')}="",` +
          `${cell('unitsFromStore')}="")`,
        style: HIGHLIGHTS.attention,
      },
    ],
    choices: [],
  }),
];
