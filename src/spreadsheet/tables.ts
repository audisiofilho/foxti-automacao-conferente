// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.
import type { TableDefinition } from './table-definition.ts';

/** As abas da planilha da loja: uma lista só, usada para criar, para ler e para escrever. */

export type StockField =
  | 'code'
  | 'barcode'
  | 'name'
  | 'category'
  | 'unit'
  | 'quantity'
  | 'minimum'
  | 'lastCost'
  | 'averageCost'
  | 'margin'
  | 'suggestedPrice'
  | 'salePrice'
  | 'priceOwner'
  | 'labelPrice'
  | 'status'
  | 'supplier'
  | 'lastEntry';

export const STOCK: TableDefinition<StockField> = {
  sheet: 'Estoque',
  table: 'Estoque',
  keyField: 'code',
  columns: {
    code: { header: 'Código', width: 9, format: 'centered' },
    barcode: { header: 'Código de barras', width: 16, format: 'plainText', isEditable: true },
    name: { header: 'Produto', width: 40, format: 'text', isEditable: true },
    category: { header: 'Categoria', width: 19, format: 'text', isEditable: true },
    unit: { header: 'Unidade', width: 9, format: 'centered', isEditable: true },
    quantity: { header: 'Quantidade', width: 12, format: 'number', isEditable: true },
    minimum: { header: 'Estoque mínimo', width: 10, format: 'number', isEditable: true },
    lastCost: { header: 'Último custo', width: 12, format: 'cost' },
    averageCost: { header: 'Custo médio', width: 12, format: 'cost' },
    margin: { header: 'Margem', width: 9, format: 'percent', isEditable: true },
    suggestedPrice: { header: 'Preço sugerido', width: 12, format: 'money' },
    salePrice: { header: 'Preço de venda', width: 12, format: 'money', isEditable: true },
    priceOwner: { header: 'Quem define o preço', width: 13, format: 'centered', isEditable: true },
    labelPrice: { header: 'Preço na etiqueta', width: 12, format: 'money' },
    status: { header: 'Situação', width: 20, format: 'text' },
    supplier: { header: 'Fornecedor', width: 22, format: 'text' },
    lastEntry: { header: 'Última entrada', width: 12, format: 'date' },
  },
};

export type BillField =
  'dueOn' | 'supplier' | 'invoiceNumber' | 'installment' | 'amount' | 'status' | 'note';

export const BILLS: TableDefinition<BillField> = {
  sheet: 'Contas a pagar',
  table: 'ContasAPagar',
  keyField: 'dueOn',
  columns: {
    dueOn: { header: 'Vencimento', width: 15, format: 'date' },
    supplier: { header: 'Fornecedor', width: 28, format: 'text' },
    invoiceNumber: { header: 'Nota', width: 17, format: 'centered' },
    installment: { header: 'Parcela', width: 19, format: 'centered' },
    amount: { header: 'Valor', width: 19, format: 'money' },
    status: { header: 'Situação', width: 15, format: 'centered', isEditable: true },
    note: { header: 'Observação', width: 34, format: 'text', isEditable: true },
  },
};

export type PriceField =
  | 'date'
  | 'invoiceNumber'
  | 'code'
  | 'name'
  | 'costBefore'
  | 'costAfter'
  | 'costChange'
  | 'priceBefore'
  | 'priceAfter'
  | 'priceChange'
  | 'suggested'
  | 'decision';

export const PRICES: TableDefinition<PriceField> = {
  sheet: 'Preços',
  table: 'Precos',
  keyField: 'date',
  columns: {
    date: { header: 'Data', width: 12, format: 'date' },
    invoiceNumber: { header: 'Nota', width: 10, format: 'centered' },
    code: { header: 'Código', width: 9, format: 'centered' },
    name: { header: 'Produto', width: 40, format: 'text' },
    costBefore: { header: 'Custo antes', width: 12, format: 'cost' },
    costAfter: { header: 'Custo agora', width: 12, format: 'cost' },
    costChange: { header: 'Mudança do custo', width: 12, format: 'change' },
    priceBefore: { header: 'Preço antes', width: 12, format: 'money' },
    priceAfter: { header: 'Preço agora', width: 12, format: 'money' },
    priceChange: { header: 'Mudança do preço', width: 12, format: 'change' },
    suggested: { header: 'Preço sugerido', width: 12, format: 'money' },
    decision: { header: 'O que aconteceu', width: 46, format: 'text' },
  },
};

export type EntryField =
  | 'date'
  | 'invoiceNumber'
  | 'supplier'
  | 'code'
  | 'name'
  | 'description'
  | 'soldQuantity'
  | 'soldUnit'
  | 'unitsPerPack'
  | 'stockQuantity'
  | 'stockUnit'
  | 'productValue'
  | 'additions'
  | 'deductions'
  | 'total'
  | 'unitCost'
  | 'kind';

export const ENTRIES: TableDefinition<EntryField> = {
  sheet: 'Entradas',
  table: 'Entradas',
  keyField: 'date',
  columns: {
    date: { header: 'Data', width: 12, format: 'date' },
    invoiceNumber: { header: 'Nota', width: 10, format: 'centered' },
    supplier: { header: 'Fornecedor', width: 22, format: 'text' },
    code: { header: 'Código', width: 9, format: 'centered' },
    name: { header: 'Produto', width: 40, format: 'text' },
    description: { header: 'Como veio na nota', width: 40, format: 'text' },
    soldQuantity: { header: 'Vieram', width: 10, format: 'number' },
    soldUnit: { header: 'Embalagem', width: 12, format: 'centered' },
    unitsPerPack: { header: 'Cada uma traz', width: 10, format: 'number' },
    stockQuantity: { header: 'Entrou no estoque', width: 11, format: 'number' },
    stockUnit: { header: 'Unidade', width: 9, format: 'centered' },
    productValue: { header: 'Valor dos produtos', width: 13, format: 'money' },
    additions: { header: 'Frete, impostos e despesas', width: 14, format: 'money' },
    deductions: { header: 'Descontos', width: 12, format: 'money' },
    total: { header: 'Custo total', width: 13, format: 'money' },
    unitCost: { header: 'Custo por unidade', width: 12, format: 'cost' },
    kind: { header: 'Tipo', width: 13, format: 'centered' },
  },
};

export type LotField =
  'expiresOn' | 'daysLeft' | 'code' | 'name' | 'lot' | 'quantity' | 'invoiceNumber' | 'supplier';

export const LOTS: TableDefinition<LotField> = {
  sheet: 'Validades',
  table: 'Validades',
  keyField: 'expiresOn',
  columns: {
    expiresOn: { header: 'Vence em', width: 13, format: 'date' },
    daysLeft: { header: 'Faltam (dias)', width: 11, format: 'number' },
    code: { header: 'Código', width: 9, format: 'centered' },
    name: { header: 'Produto', width: 40, format: 'text' },
    lot: { header: 'Lote', width: 14, format: 'centered' },
    quantity: { header: 'Quantidade que chegou', width: 13, format: 'number' },
    invoiceNumber: { header: 'Nota', width: 10, format: 'centered' },
    supplier: { header: 'Fornecedor', width: 22, format: 'text' },
  },
};

export type InvoiceField =
  | 'launchedOn'
  | 'issuedOn'
  | 'number'
  | 'series'
  | 'supplier'
  | 'supplierTaxId'
  | 'total'
  | 'items'
  | 'status'
  | 'key'
  | 'file';

export const INVOICES: TableDefinition<InvoiceField> = {
  sheet: 'Notas',
  table: 'Notas',
  keyField: 'key',
  columns: {
    launchedOn: { header: 'Lançada em', width: 13, format: 'date' },
    issuedOn: { header: 'Emitida em', width: 13, format: 'date' },
    number: { header: 'Nota', width: 11, format: 'centered' },
    series: { header: 'Série', width: 8, format: 'centered' },
    supplier: { header: 'Fornecedor', width: 28, format: 'text' },
    supplierTaxId: { header: 'CNPJ do fornecedor', width: 21, format: 'plainText' },
    total: { header: 'Valor da nota', width: 14, format: 'money' },
    items: { header: 'Itens', width: 8, format: 'centered' },
    status: { header: 'Situação', width: 13, format: 'centered' },
    key: { header: 'Chave de acesso', width: 50, format: 'plainText' },
    file: { header: 'Arquivo guardado', width: 60, format: 'longText' },
  },
};

export type LinkField =
  | 'productCode'
  | 'productName'
  | 'supplier'
  | 'supplierTaxId'
  | 'supplierCode'
  | 'description'
  | 'invoiceUnit'
  | 'stockUnit'
  | 'unitsFromInvoice'
  | 'unitsFromStore';

export const LINKS: TableDefinition<LinkField> = {
  sheet: 'De-para',
  table: 'DePara',
  keyField: 'supplierCode',
  columns: {
    productCode: { header: 'Código na loja', width: 10, format: 'centered', isEditable: true },
    productName: { header: 'Produto na loja', width: 40, format: 'text' },
    supplier: { header: 'Fornecedor', width: 22, format: 'text' },
    supplierTaxId: { header: 'CNPJ do fornecedor', width: 21, format: 'plainText' },
    supplierCode: { header: 'Código no fornecedor', width: 14, format: 'plainText' },
    description: { header: 'Como vem na nota', width: 40, format: 'text' },
    invoiceUnit: { header: 'Embalagem na nota', width: 12, format: 'centered' },
    stockUnit: { header: 'Unidade na loja', width: 11, format: 'centered' },
    unitsFromInvoice: { header: 'Quantas vêm, pela nota', width: 13, format: 'number' },
    unitsFromStore: {
      header: 'Quantas vêm, pela loja',
      width: 13,
      format: 'number',
      isEditable: true,
    },
  },
};
