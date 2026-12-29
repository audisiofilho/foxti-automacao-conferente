// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.
import type { IsoDate } from '../domain/calendar.ts';
import { reais, units } from '../domain/money.ts';
import { OTHER_STORE_TAX_ID, SAMPLE_STORE_TAX_ID, sampleBarcode, SUPPLIERS } from './catalog.ts';
import type { SampleInvoice } from './sample-invoice.ts';
import { writeInvoice } from './write-invoice.ts';

export type SampleNoteId =
  | 'groceries'
  | 'drinks'
  | 'dairy'
  | 'snacks'
  | 'unexplained-box'
  | 'repeated'
  | 'other-store'
  | 'return'
  | 'not-authorized'
  | 'damaged';

export interface SampleNote {
  id: SampleNoteId;
  fileName: string;
  xml: string;
}

const GROCERIES: SampleInvoice = {
  number: 18342,
  supplier: SUPPLIERS.groceries,
  recipientTaxId: SAMPLE_STORE_TAX_ID,
  issuedDaysAgo: 1,
  installmentDays: [28, 42, 56],
  items: [
    {
      code: '1001',
      description: 'ARROZ BRANCO T1 SERRA CLARA 1KG',
      ncm: '10063021',
      packUnit: 'FD',
      packs: units(3),
      packPrice: reais(43.5),
      shelf: { unit: 'UN', quantity: units(30) },
      barcode: sampleBarcode(1),
    },
    {
      code: '1002',
      description: 'FEIJAO CARIOCA T1 BOA PANELA 1KG',
      ncm: '07133399',
      packUnit: 'FD',
      packs: units(2),
      packPrice: reais(62),
      shelf: { unit: 'UN', quantity: units(20) },
      barcode: sampleBarcode(2),
    },
    {
      code: '1107',
      description: 'CAFE TORRADO E MOIDO BULE AZUL 250G',
      ncm: '09012100',
      packUnit: 'CX',
      packs: units(1),
      packPrice: reais(219.52),
      shelf: { unit: 'UN', quantity: units(20) },
      barcode: sampleBarcode(3),
    },
    {
      code: '1210',
      description: 'OLEO DE SOJA GIRAPE 900ML',
      ncm: '15079011',
      packUnit: 'CX',
      packs: units(1),
      packPrice: reais(118.72),
      shelf: { unit: 'UN', quantity: units(20) },
      barcode: sampleBarcode(5),
    },
    {
      code: '1033',
      description: 'MILHO DE PIPOCA ESTALA BEM 500G',
      ncm: '10059010',
      packUnit: 'FD',
      packs: units(1),
      packPrice: reais(34.8),
      shelf: { unit: 'UN', quantity: units(12) },
      barcode: sampleBarcode(101),
    },
  ],
};

const DRINKS: SampleInvoice = {
  number: 7719,
  supplier: SUPPLIERS.drinks,
  recipientTaxId: SAMPLE_STORE_TAX_ID,
  issuedDaysAgo: 0,
  installmentDays: [21, 35],
  items: [
    {
      code: 'RC2L',
      description: 'REFRIG CAJU CACIMBA PET 2L',
      ncm: '22021000',
      packUnit: 'FD',
      packs: units(10),
      packPrice: reais(27),
      shelf: { unit: 'UN', quantity: units(60) },
      barcode: sampleBarcode(9),
      freight: reais(12),
      taxSubstitution: reais(24.3),
      povertyFund: reais(5.4),
    },
    {
      code: 'AM500',
      description: 'AGUA MINERAL CACIMBA S/GAS 500ML',
      ncm: '22011000',
      packUnit: 'FD',
      packs: units(10),
      packPrice: reais(9.6),
      shelf: { unit: 'UN', quantity: units(120) },
      barcode: sampleBarcode(10),
      freight: reais(8),
      taxSubstitution: reais(8.16),
    },
  ],
};

const DAIRY: SampleInvoice = {
  number: 2051,
  supplier: SUPPLIERS.dairy,
  recipientTaxId: SAMPLE_STORE_TAX_ID,
  issuedDaysAgo: 0,
  installmentDays: [14],
  items: [
    {
      code: '310',
      description: 'LEITE UHT INTEGRAL PORTEIRA AZUL 1L',
      ncm: '04012010',
      packUnit: 'CX',
      packs: units(4),
      packPrice: reais(52.32),
      shelf: { unit: 'UN', quantity: units(48) },
      barcode: sampleBarcode(11),
      discount: reais(5.28),
      lots: [{ code: 'L340', quantity: units(4), expiresInDays: 118 }],
    },
    {
      code: '322',
      description: 'QUEIJO COALHO PORTEIRA AZUL KG',
      ncm: '04069020',
      packUnit: 'KG',
      packs: units(6.48),
      packPrice: reais(33.5),
      shelf: { unit: 'KG', quantity: units(6.48) },
      barcode: null,
      lots: [{ code: 'Q118', quantity: units(6.48), expiresInDays: 41 }],
    },
    {
      code: '335',
      description: 'IOGURTE MORANGO PORTEIRA AZUL 170G',
      ncm: '04032000',
      packUnit: 'CX',
      packs: units(2),
      packPrice: reais(45.6),
      shelf: { unit: 'UN', quantity: units(48) },
      barcode: sampleBarcode(13),
      lots: [
        { code: 'I207', quantity: units(1), expiresInDays: 22 },
        { code: 'I209', quantity: units(1), expiresInDays: 36 },
      ],
    },
  ],
};

const CRACKER = {
  code: '77',
  description: 'BISC CREAM CRACKER DONA SIRIEMA 350G',
  ncm: '19053100',
  packUnit: 'CX',
  packPrice: reais(66),
  barcode: sampleBarcode(17),
};

const SNACKS: SampleInvoice = {
  number: 5530,
  supplier: SUPPLIERS.snacks,
  recipientTaxId: SAMPLE_STORE_TAX_ID,
  issuedDaysAgo: 2,
  installmentDays: [28, 56],
  billDiscount: reais(66),
  items: [
    { ...CRACKER, packs: units(5), shelf: { unit: 'UN', quantity: units(100) } },
    { ...CRACKER, packs: units(1), shelf: { unit: 'UN', quantity: units(20) }, isBonus: true },
    {
      code: '81',
      description: 'ROSQUINHA LEITE DONA SIRIEMA 300G',
      ncm: '19053100',
      packUnit: 'CX',
      packs: units(2),
      packPrice: reais(84.48),
      shelf: { unit: 'UN', quantity: units(60) },
      barcode: sampleBarcode(18),
    },
  ],
};

const UNEXPLAINED_BOX: SampleInvoice = {
  number: 904,
  supplier: SUPPLIERS.cleaning,
  recipientTaxId: SAMPLE_STORE_TAX_ID,
  issuedDaysAgo: 0,
  installmentDays: [28],
  items: [
    {
      code: 'EB-080',
      description: 'SABAO EM PO ESPUMA BOA 800G C/20',
      ncm: '34025000',
      packUnit: 'CX',
      packs: units(1),
      packPrice: reais(147),
      shelf: null,
      barcode: null,
    },
    {
      code: 'EB-050',
      description: 'DETERGENTE NEUTRO ESPUMA BOA 500ML',
      ncm: '34025000',
      packUnit: 'CX',
      packs: units(2),
      packPrice: reais(39.6),
      shelf: { unit: 'UN', quantity: units(48) },
      barcode: sampleBarcode(15),
    },
  ],
};

const OTHER_STORE: SampleInvoice = {
  ...GROCERIES,
  number: 18343,
  recipientTaxId: OTHER_STORE_TAX_ID,
};

const RETURN: SampleInvoice = {
  ...DRINKS,
  number: 7724,
  installmentDays: [],
  isReturn: true,
};

const NOT_AUTHORIZED: SampleInvoice = { ...SNACKS, number: 5531, isAuthorized: false };

const WHERE_THE_DOWNLOAD_STOPPED = 0.6;

/** As notas do dia a dia de uma loja, com as datas contadas a partir de hoje. */
export function sampleNotes(today: IsoDate): SampleNote[] {
  const write = (sample: SampleInvoice): string => writeInvoice(sample, today).xml;
  const groceries = write(GROCERIES);
  return [
    { id: 'groceries', fileName: '01 compra da semana.xml', xml: groceries },
    { id: 'drinks', fileName: '02 bebidas com frete e ST.xml', xml: write(DRINKS) },
    { id: 'dairy', fileName: '03 laticinios com validade.xml', xml: write(DAIRY) },
    { id: 'snacks', fileName: '04 biscoitos com bonificacao.xml', xml: write(SNACKS) },
    { id: 'unexplained-box', fileName: '05 caixa sem explicacao.xml', xml: write(UNEXPLAINED_BOX) },
    { id: 'repeated', fileName: '06 a mesma nota outra vez.xml', xml: groceries },
    { id: 'other-store', fileName: '07 nota de outra loja.xml', xml: write(OTHER_STORE) },
    { id: 'return', fileName: '08 devolucao.xml', xml: write(RETURN) },
    { id: 'not-authorized', fileName: '09 nota sem autorizacao.xml', xml: write(NOT_AUTHORIZED) },
    {
      id: 'damaged',
      fileName: '10 arquivo cortado.xml',
      xml: groceries.slice(0, groceries.length * WHERE_THE_DOWNLOAD_STOPPED),
    },
  ];
}
