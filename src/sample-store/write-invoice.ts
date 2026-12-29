// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.
import { buildAccessKey } from '../domain/access-key.ts';
import { apportion } from '../domain/apportionment.ts';
import { addDays, type IsoDate } from '../domain/calendar.ts';
import { divideRoundingHalfUp } from '../domain/fixed-point.ts';
import {
  cents,
  MONEY_DECIMALS,
  QUANTITY_DECIMALS,
  sumMoney,
  ZERO_MONEY,
  type Money,
  type Quantity,
} from '../domain/money.ts';
import { invoiceTotal, productTotal, sumOf } from './sample-amounts.ts';
import type { SampleInvoice, SampleItem } from './sample-invoice.ts';
import { renderXml, tag, type XmlElement } from './xml-builder.ts';

const CEARA_CODE = '23';
const INVOICE_MODEL = '55';
const SERIES = 1;
const TEST_ENVIRONMENT = '2';
const NORMAL_EMISSION = '1';
const UNIT_PRICE_DECIMALS = 10;
const TEST_RECIPIENT = 'NF-E EMITIDA EM AMBIENTE DE HOMOLOGACAO - SEM VALOR FISCAL';

const CFOP = { sale: '5102', saleWithSubstitution: '5405', bonus: '5910', return: '5202' };
const PURPOSE = { normal: '1', return: '4' };
const PAYMENT = { bankSlip: '15', nothing: '90' };

export interface WrittenInvoice {
  key: string;
  xml: string;
}

/**
 * Escreve uma nota completa no leiaute 4.00, no ambiente de teste da SEFAZ (tpAmb 2), para nunca
 * ser confundida com uma de verdade. As somas saem dos itens, como no sistema de um fornecedor.
 */
export function writeInvoice(sample: SampleInvoice, today: IsoDate): WrittenInvoice {
  const issuedOn = addDays(today, -sample.issuedDaysAgo);
  const key = buildAccessKey({
    stateCode: CEARA_CODE,
    yearMonth: issuedOn.slice(2, 4) + issuedOn.slice(5, 7),
    issuer: sample.supplier.taxId,
    model: INVOICE_MODEL,
    series: SERIES,
    number: sample.number,
    emissionType: NORMAL_EMISSION,
    randomCode: String((sample.number * 7919) % 100_000_000).padStart(8, '0'),
  });

  const invoice = tag('NFe', [writeInfo(sample, key, issuedOn)]);
  const xmlns = { xmlns: 'http://www.portalfiscal.inf.br/nfe' };
  const root =
    sample.isAuthorized === false
      ? { ...invoice, attributes: xmlns }
      : tag('nfeProc', [invoice, writeProtocol(key, issuedOn)], { ...xmlns, versao: '4.00' });
  return { key, xml: `<?xml version="1.0" encoding="UTF-8"?>\n${renderXml(root)}\n` };
}

function writeInfo(sample: SampleInvoice, key: string, issuedOn: IsoDate): XmlElement {
  const { supplier } = sample;
  return tag(
    'infNFe',
    [
      tag('ide', [
        tag('cUF', CEARA_CODE),
        tag('cNF', key.slice(35, 43)),
        tag('natOp', sample.isReturn ? 'Devolução de compra' : 'Venda de mercadoria'),
        tag('mod', INVOICE_MODEL),
        tag('serie', SERIES),
        tag('nNF', sample.number),
        tag('dhEmi', `${issuedOn}T09:15:00-03:00`),
        tag('tpNF', 1),
        tag('idDest', 1),
        tag('cMunFG', `${CEARA_CODE}99999`),
        tag('tpImp', 1),
        tag('tpEmis', NORMAL_EMISSION),
        tag('cDV', key.slice(-1)),
        tag('tpAmb', TEST_ENVIRONMENT),
        tag('finNFe', sample.isReturn ? PURPOSE.return : PURPOSE.normal),
        tag('indFinal', 0),
        tag('indPres', 9),
        tag('procEmi', 0),
        tag('verProc', 'exemplo'),
      ]),
      tag('emit', [
        tag('CNPJ', supplier.taxId),
        tag('xNome', supplier.name),
        tag('xFant', supplier.tradeName),
        tag('enderEmit', [
          tag('xLgr', supplier.street),
          tag('nro', 'S/N'),
          tag('xBairro', 'Centro'),
          tag('cMun', `${CEARA_CODE}99999`),
          tag('xMun', supplier.city),
          tag('UF', 'CE'),
          tag('CEP', '63999999'),
        ]),
        tag('IE', '000000000'),
        tag('CRT', 1),
      ]),
      tag('dest', [tag('CNPJ', sample.recipientTaxId), tag('xNome', TEST_RECIPIENT)]),
      ...sample.items.map((item, position) => writeItem(item, position + 1, sample, issuedOn)),
      writeTotals(sample),
      tag('transp', [tag('modFrete', sumOf(sample, 'freight') > 0 ? 0 : 9)]),
      sample.installmentDays.length > 0 ? writeBilling(sample, issuedOn) : null,
      tag('pag', [writePayment(sample)]),
    ],
    { versao: '4.00', Id: `NFe${key}` },
  );
}

function writeItem(
  item: SampleItem,
  line: number,
  sample: SampleInvoice,
  issuedOn: IsoDate,
): XmlElement {
  const total = productTotal(item);
  const shelf = item.shelf ?? { unit: item.packUnit, quantity: item.packs };
  const barcode = item.barcode ?? 'SEM GTIN';
  const isSamePack = shelf.quantity === item.packs;
  return tag(
    'det',
    [
      tag('prod', [
        tag('cProd', item.code),
        tag('cEAN', isSamePack ? barcode : 'SEM GTIN'),
        tag('xProd', item.description),
        tag('NCM', item.ncm),
        tag('CFOP', cfopOf(item, sample)),
        tag('uCom', item.packUnit),
        tag('qCom', decimal(item.packs, QUANTITY_DECIMALS)),
        tag('vUnCom', unitPrice(total, item.packs)),
        tag('vProd', money(total)),
        tag('cEANTrib', barcode),
        tag('uTrib', shelf.unit),
        tag('qTrib', decimal(shelf.quantity, QUANTITY_DECIMALS)),
        tag('vUnTrib', unitPrice(total, shelf.quantity)),
        item.freight ? tag('vFrete', money(item.freight)) : null,
        item.discount ? tag('vDesc', money(item.discount)) : null,
        tag('indTot', 1),
        ...(item.lots ?? []).map((lot) =>
          tag('rastro', [
            tag('nLote', lot.code),
            tag('qLote', decimal(lot.quantity, QUANTITY_DECIMALS)),
            tag('dFab', addDays(issuedOn, -10)),
            tag('dVal', addDays(issuedOn, sample.issuedDaysAgo + lot.expiresInDays)),
          ]),
        ),
      ]),
      tag('imposto', [tag('ICMS', [writeIcms(item)])]),
    ],
    { nItem: String(line) },
  );
}

function writeIcms(item: SampleItem): XmlElement {
  if (!item.taxSubstitution) return tag('ICMSSN102', [tag('orig', 0), tag('CSOSN', 102)]);
  return tag('ICMSSN202', [
    tag('orig', 0),
    tag('CSOSN', 202),
    tag('vICMSST', money(item.taxSubstitution)),
    item.povertyFund ? tag('vFCPST', money(item.povertyFund)) : null,
  ]);
}

function writeTotals(sample: SampleInvoice): XmlElement {
  return tag('total', [
    tag('ICMSTot', [
      tag('vST', money(sumOf(sample, 'taxSubstitution'))),
      tag('vFCPST', money(sumOf(sample, 'povertyFund'))),
      tag('vProd', money(sumMoney(sample.items.map(productTotal)))),
      tag('vFrete', money(sumOf(sample, 'freight'))),
      tag('vSeg', money(ZERO_MONEY)),
      tag('vDesc', money(sumOf(sample, 'discount'))),
      tag('vIPI', money(ZERO_MONEY)),
      tag('vOutro', money(ZERO_MONEY)),
      tag('vNF', money(invoiceTotal(sample))),
    ]),
  ]);
}

function writeBilling(sample: SampleInvoice, issuedOn: IsoDate): XmlElement {
  const discount = sample.billDiscount ?? ZERO_MONEY;
  const billed = cents(invoiceTotal(sample) - discount);
  const amounts = apportion(
    billed,
    sample.installmentDays.map(() => 1),
  );
  return tag('cobr', [
    tag('fat', [
      tag('nFat', sample.number),
      tag('vOrig', money(invoiceTotal(sample))),
      tag('vDesc', money(discount)),
      tag('vLiq', money(billed)),
    ]),
    ...sample.installmentDays.map((days, position) =>
      tag('dup', [
        tag('nDup', String(position + 1).padStart(3, '0')),
        tag('dVenc', addDays(issuedOn, days)),
        tag('vDup', money(amounts[position] ?? ZERO_MONEY)),
      ]),
    ),
  ]);
}

function writePayment(sample: SampleInvoice): XmlElement {
  const hasBill = sample.installmentDays.length > 0;
  return tag('detPag', [
    tag('indPag', 1),
    tag('tPag', hasBill ? PAYMENT.bankSlip : PAYMENT.nothing),
    tag('vPag', money(hasBill ? invoiceTotal(sample) : ZERO_MONEY)),
  ]);
}

function writeProtocol(key: string, issuedOn: IsoDate): XmlElement {
  const protocol = [
    tag('tpAmb', TEST_ENVIRONMENT),
    tag('chNFe', key),
    tag('dhRecbto', `${issuedOn}T09:15:08-03:00`),
    tag('nProt', `1${CEARA_CODE}${key.slice(2, 4)}${key.slice(25, 35)}`),
    tag('cStat', 100),
    tag('xMotivo', 'Autorizado o uso da NF-e'),
  ];
  return tag('protNFe', [tag('infProt', protocol)], { versao: '4.00' });
}

function cfopOf(item: SampleItem, sample: SampleInvoice): string {
  if (sample.isReturn) return CFOP.return;
  if (item.isBonus) return CFOP.bonus;
  return item.taxSubstitution ? CFOP.saleWithSubstitution : CFOP.sale;
}

const money = (value: Money): string => decimal(value, MONEY_DECIMALS);

function decimal(value: number, decimalPlaces: number): string {
  const digits = String(value).padStart(decimalPlaces + 1, '0');
  return `${digits.slice(0, -decimalPlaces)}.${digits.slice(-decimalPlaces)}`;
}

function unitPrice(total: Money, quantity: Quantity): string {
  const scale = 10n ** BigInt(UNIT_PRICE_DECIMALS + QUANTITY_DECIMALS - MONEY_DECIMALS);
  const price = divideRoundingHalfUp(BigInt(total) * scale, BigInt(quantity));
  return decimal(Number(price), UNIT_PRICE_DECIMALS);
}
