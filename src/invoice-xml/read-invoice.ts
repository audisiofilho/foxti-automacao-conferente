// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.
import { splitAccessKey } from '../domain/access-key.ts';
import type {
  Invoice,
  InvoiceAuthorization,
  InvoiceIssuer,
  InvoicePayment,
  InvoicePurpose,
  InvoiceTotals,
} from '../domain/invoice.ts';
import { sumMoney } from '../domain/money.ts';
import { InvoiceProblemError } from '../domain/problems.ts';
import { decodeXml } from './decode-xml.ts';
import { identifyDocument } from './document-kind.ts';
import { readItem } from './read-item.ts';
import { parseXml, type XmlNode } from './xml-node.ts';

const CONSUMER_INVOICE_MODEL = '65';
const TEST_ENVIRONMENT = '2';
const ISSUER_ENTRY = '0';
const NOTHING_TO_PAY = '90';
const CANCELLATION_EVENTS = new Set(['110111', '110112']);

const PURPOSE_BY_CODE: Readonly<Record<string, InvoicePurpose>> = {
  '1': 'normal',
  '2': 'complementary',
  '3': 'adjustment',
  '4': 'return',
  '5': 'creditNote',
  '6': 'debitNote',
};

export type FiscalDocument =
  | { kind: 'invoice'; invoice: Invoice }
  /** Aviso de que o fornecedor cancelou uma nota. Importa se ela já entrou no estoque. */
  | { kind: 'cancellation'; key: string; invoiceNumber: number };

/** Lê o arquivo que o fornecedor mandou. O que não for nota vira InvoiceProblemError, explicado. */
export function readFiscalDocument(content: Uint8Array): FiscalDocument {
  const root = parseXml(decodeXml(content));
  const document = identifyDocument(root.name);
  if (document === 'invoice') return { kind: 'invoice', invoice: readInvoice(root) };

  const cancelledKey = document === 'event' ? findCancelledKey(root) : null;
  if (cancelledKey) {
    const invoiceNumber = splitAccessKey(cancelledKey).number;
    return { kind: 'cancellation', key: cancelledKey, invoiceNumber };
  }
  throw new InvoiceProblemError({ kind: 'other-document', document });
}

function findCancelledKey(root: XmlNode): string | null {
  const event = root.find('evento/infEvento') ?? root.find('infEvento');
  return event && CANCELLATION_EVENTS.has(event.text('tpEvento')) ? event.text('chNFe') : null;
}

function readInvoice(root: XmlNode): Invoice {
  const isAlone = root.name.toLowerCase() === 'nfe';
  const info = (isAlone ? root : root.requiredNode('NFe')).requiredNode('infNFe');
  const header = info.requiredNode('ide');
  const model = header.requiredText('mod');
  if (model === CONSUMER_INVOICE_MODEL) {
    throw new InvoiceProblemError({ kind: 'other-document', document: 'consumer' });
  }

  const totals = info.requiredNode('total/ICMSTot');
  const rule = { isDeductedByDefault: deductsExemptedIcms(totals) };
  const recipient = info.requiredNode('dest');
  const isTest = header.text('tpAmb') === TEST_ENVIRONMENT;
  return {
    key: info.attribute('Id').replace(/^NFe/, ''),
    model,
    series: Number(header.requiredText('serie')),
    number: Number(header.requiredText('nNF')),
    issuedOn: header.requiredDate('dhEmi'),
    operation: header.text('natOp'),
    purpose: readPurpose(header),
    isIssuerEntry: header.text('tpNF') === ISSUER_ENTRY,
    isTest,
    issuer: readIssuer(info.requiredNode('emit')),
    // No ambiente de teste, a SEFAZ obriga a trocar o nome do destinatário por um aviso.
    recipient: { taxId: readTaxId(recipient), name: isTest ? '' : recipient.text('xNome') },
    items: info.children('det').map((det) => readItem(det, rule)),
    totals: readTotals(info, totals),
    payment: readPayment(info),
    authorization: isAlone ? null : readAuthorization(root),
  };
}

function readPurpose(header: XmlNode): InvoicePurpose {
  const purpose = PURPOSE_BY_CODE[header.requiredText('finNFe')];
  if (!purpose) throw new InvoiceProblemError({ kind: 'bad-field', field: 'ide/finNFe' });
  return purpose;
}

function readIssuer(issuer: XmlNode): InvoiceIssuer {
  return {
    taxId: readTaxId(issuer),
    name: issuer.requiredText('xNome'),
    tradeName: issuer.text('xFant'),
    city: issuer.text('enderEmit/xMun'),
    state: issuer.text('enderEmit/UF'),
  };
}

function readTaxId(party: XmlNode): string {
  return party.text('CNPJ') || party.text('CPF');
}

function readTotals(info: XmlNode, totals: XmlNode): InvoiceTotals {
  return {
    products: totals.money('vProd'),
    discount: totals.money('vDesc'),
    freight: totals.money('vFrete'),
    insurance: totals.money('vSeg'),
    otherExpenses: totals.money('vOutro'),
    invoice: totals.money('vNF'),
    withNewTaxes: info.find('total/vNFTot') ? info.money('total/vNFTot') : null,
  };
}

function deductsExemptedIcms(totals: XmlNode): boolean {
  const added = ['vProd', 'vST', 'vFCPST', 'vICMSMonoReten', 'vFrete', 'vSeg', 'vOutro', 'vII'];
  const withoutDeduction =
    sumMoney([...added, 'vIPI', 'vIPIDevol'].map((field) => totals.money(field))) -
    totals.money('vDesc');
  const exempted = totals.money('vICMSDeson');
  return exempted > 0 && withoutDeduction - exempted === totals.money('vNF');
}

function readPayment(info: XmlNode): InvoicePayment {
  const issuedOn = info.requiredDate('ide/dhEmi');
  const methods = info.find('pag')?.children('detPag') ?? [];
  return {
    installments: (info.find('cobr')?.children('dup') ?? []).map((installment) => ({
      number: installment.text('nDup'),
      dueOn: installment.date('dVenc') ?? issuedOn,
      amount: installment.money('vDup'),
    })),
    billed: info.find('cobr/fat/vLiq') ? info.money('cobr/fat/vLiq') : null,
    isFree: methods.length > 0 && methods.every((method) => method.text('tPag') === NOTHING_TO_PAY),
  };
}

function readAuthorization(root: XmlNode): InvoiceAuthorization | null {
  const protocol = root.find('protNFe/infProt');
  if (!protocol) return null;
  return {
    status: protocol.text('cStat'),
    reason: protocol.text('xMotivo'),
    protocol: protocol.text('nProt'),
    key: protocol.text('chNFe'),
  };
}
