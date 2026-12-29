// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.
import { gtinCheckDigit } from '../domain/gtin.ts';
import { costInReais, percent, reais, units } from '../domain/money.ts';
import type { Product, StoreState, SupplierLink } from '../domain/product.ts';
import { readSettings } from '../settings/read-settings.ts';
import { settingsTemplate } from '../settings/settings-template.ts';
import type { SampleSupplier } from './sample-invoice.ts';

export const SAMPLE_STORE_NAME = 'Mercadinho Caçuá';
export const SAMPLE_STORE_TAX_ID = '99310275000199';
export const OTHER_STORE_TAX_ID = '99445612000155';

export const SAMPLE_SETTINGS_TEXT = settingsTemplate({
  name: SAMPLE_STORE_NAME,
  taxId: '99.310.275/0001-99',
  acceptsTestInvoices: true,
});

export const SAMPLE_SETTINGS = readSettings(SAMPLE_SETTINGS_TEXT);

export const SUPPLIERS = {
  groceries: {
    taxId: '99220187000104',
    name: 'Atacado Carro Cheio Ltda',
    tradeName: 'Atacado Carro Cheio',
    street: 'Avenida do Algodão',
    city: 'Vila do Juá',
  },
  /** CNPJ com letras, como os que a Receita passou a emitir em 2026. */
  drinks: {
    taxId: '99K7P2R4000146',
    name: 'Bebidas Cacimba Fria Ltda',
    tradeName: 'Cacimba Fria',
    street: 'Estrada do Açude',
    city: 'Pedra do Meio',
  },
  dairy: {
    taxId: '99561830000155',
    name: 'Laticínios Porteira Azul Ltda',
    tradeName: 'Porteira Azul',
    street: 'Sítio Porteira Azul',
    city: 'Várzea Nova do Juá',
  },
  snacks: {
    taxId: '99704529000153',
    name: 'Biscoitos Dona Siriema Ltda',
    tradeName: 'Dona Siriema',
    street: 'Rua das Oiticicas',
    city: 'Vila do Juá',
  },
  cleaning: {
    taxId: '99833961000225',
    name: 'Espuma Boa Distribuidora Ltda',
    tradeName: 'Espuma Boa',
    street: 'Rua do Chafariz',
    city: 'Pedra do Meio',
  },
} as const satisfies Record<string, SampleSupplier>;

/** O prefixo 952 é o que a GS1 reserva para demonstração: nenhum produto real usa. */
export function sampleBarcode(sequence: number): string {
  const digits = `9520000${String(sequence).padStart(5, '0')}`;
  return digits + gtinCheckDigit(digits);
}

interface StockLine {
  name: string;
  category: string;
  margin: number;
  quantity: number;
  minimum: number;
  lastCost: number;
  averageCost?: number;
  price: number;
  isStorePrice?: boolean;
  unit?: string;
  supplier: SampleSupplier;
}

const { groceries, drinks, dairy, snacks, cleaning } = SUPPLIERS;

const STOCK: readonly StockLine[] = [
  {
    name: 'Arroz branco Serra Clara 1 kg',
    category: 'Mercearia',
    margin: 28,
    quantity: 14,
    minimum: 30,
    lastCost: 4.35,
    price: 6.09,
    supplier: groceries,
  },
  {
    name: 'Feijão carioca Boa Panela 1 kg',
    category: 'Mercearia',
    margin: 28,
    quantity: 9,
    minimum: 20,
    lastCost: 5.9,
    averageCost: 5.8,
    price: 8.19,
    supplier: groceries,
  },
  {
    name: 'Café torrado Bule Azul 250 g',
    category: 'Mercearia',
    margin: 28,
    quantity: 6,
    minimum: 12,
    lastCost: 9.8,
    price: 12.99,
    isStorePrice: true,
    supplier: groceries,
  },
  {
    name: 'Açúcar cristal Doce Lida 1 kg',
    category: 'Mercearia',
    margin: 28,
    quantity: 32,
    minimum: 20,
    lastCost: 3.2,
    price: 4.49,
    supplier: groceries,
  },
  {
    name: 'Óleo de soja Girapé 900 ml',
    category: 'Mercearia',
    margin: 28,
    quantity: 11,
    minimum: 24,
    lastCost: 5.6,
    price: 7.79,
    supplier: groceries,
  },
  {
    name: 'Macarrão espaguete Dona Zefa 500 g',
    category: 'Mercearia',
    margin: 28,
    quantity: 40,
    minimum: 20,
    lastCost: 2.45,
    price: 3.49,
    supplier: groceries,
  },
  {
    name: 'Farinha de mandioca Casa do Forno 1 kg',
    category: 'Mercearia',
    margin: 28,
    quantity: 18,
    minimum: 10,
    lastCost: 4.1,
    price: 5.69,
    supplier: groceries,
  },
  {
    name: 'Sal refinado Praia Branca 1 kg',
    category: 'Mercearia',
    margin: 28,
    quantity: 25,
    minimum: 10,
    lastCost: 1.3,
    price: 1.89,
    supplier: groceries,
  },
  {
    name: 'Refrigerante de caju Cacimba 2 L',
    category: 'Bebidas',
    margin: 32,
    quantity: 12,
    minimum: 24,
    lastCost: 4.9,
    price: 7.29,
    supplier: drinks,
  },
  {
    name: 'Água mineral Cacimba 500 ml',
    category: 'Bebidas',
    margin: 32,
    quantity: 30,
    minimum: 48,
    lastCost: 0.95,
    price: 1.49,
    supplier: drinks,
  },
  {
    name: 'Leite integral Porteira Azul 1 L',
    category: 'Laticínios e frios',
    margin: 30,
    quantity: 10,
    minimum: 36,
    lastCost: 4.2,
    price: 6.09,
    supplier: dairy,
  },
  {
    name: 'Queijo coalho Porteira Azul',
    category: 'Laticínios e frios',
    margin: 30,
    quantity: 3.25,
    minimum: 4,
    lastCost: 32,
    price: 45.79,
    unit: 'KG',
    supplier: dairy,
  },
  {
    name: 'Iogurte de morango Porteira Azul 170 g',
    category: 'Laticínios e frios',
    margin: 30,
    quantity: 8,
    minimum: 24,
    lastCost: 1.9,
    price: 2.79,
    supplier: dairy,
  },
  {
    name: 'Sabão em pó Espuma Boa 800 g',
    category: 'Limpeza',
    margin: 35,
    quantity: 7,
    minimum: 12,
    lastCost: 7.2,
    price: 11.09,
    supplier: cleaning,
  },
  {
    name: 'Detergente neutro Espuma Boa 500 ml',
    category: 'Limpeza',
    margin: 35,
    quantity: 22,
    minimum: 24,
    lastCost: 1.65,
    price: 2.59,
    supplier: cleaning,
  },
  {
    name: 'Água sanitária Espuma Boa 1 L',
    category: 'Limpeza',
    margin: 35,
    quantity: 15,
    minimum: 12,
    lastCost: 2.1,
    price: 3.29,
    supplier: cleaning,
  },
  {
    name: 'Biscoito cream cracker Dona Siriema 350 g',
    category: 'Biscoitos e doces',
    margin: 34,
    quantity: 10,
    minimum: 20,
    lastCost: 3.3,
    price: 5.09,
    supplier: snacks,
  },
  {
    name: 'Rosquinha de leite Dona Siriema 300 g',
    category: 'Biscoitos e doces',
    margin: 34,
    quantity: 16,
    minimum: 12,
    lastCost: 2.75,
    price: 4.19,
    supplier: snacks,
  },
];

/**
 * O que a loja já sabe dos fornecedores. O queijo não tem código de barras, então só é reconhecido
 * por aqui; o sabão sempre veio em unidade, e no exemplo chega em uma caixa sem explicação.
 */
const KNOWN_LINKS: readonly SupplierLink[] = [
  knownLink('12', dairy, {
    code: '322',
    description: 'QUEIJO COALHO PORTEIRA AZUL KG',
    unit: 'KG',
  }),
  knownLink('14', cleaning, { code: 'EB-080', description: 'SABAO EM PO 800G', unit: 'UN' }),
];

/** A loja como estava antes das notas de exemplo: já vende, já tem preço e já conhece fornecedor. */
export const SAMPLE_STORE: StoreState = {
  products: STOCK.map(toProduct),
  links: KNOWN_LINKS,
  launchedInvoices: [],
};

function knownLink(
  productCode: string,
  supplier: SampleSupplier,
  item: { code: string; description: string; unit: string },
): SupplierLink {
  return {
    productCode,
    supplierTaxId: supplier.taxId,
    supplier: supplier.tradeName,
    supplierCode: item.code,
    description: item.description,
    invoiceUnit: item.unit,
    stockUnit: item.unit,
    unitsFromInvoice: units(1),
    unitsFromStore: null,
  };
}

function toProduct(line: StockLine, position: number): Product {
  const sequence = position + 1;
  const isSoldByWeight = line.unit === 'KG';
  return {
    code: String(sequence),
    barcode: isSoldByWeight ? null : sampleBarcode(sequence),
    name: line.name,
    category: line.category,
    unit: line.unit ?? 'UN',
    quantity: units(line.quantity),
    minimum: units(line.minimum),
    lastCost: costInReais(line.lastCost),
    averageCost: costInReais(line.averageCost ?? line.lastCost),
    margin: percent(line.margin),
    salePrice: reais(line.price),
    priceOwner: line.isStorePrice ? 'store' : 'conferente',
    labelPrice: reais(line.price),
    supplier: line.supplier.tradeName,
    lastEntry: null,
  };
}
