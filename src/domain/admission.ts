// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.
import { isValidAccessKey, splitAccessKey } from './access-key.ts';
import { classifyEntry } from './cfop.ts';
import { isSameCompany, normalizeTaxId } from './cnpj.ts';
import type { Invoice } from './invoice.ts';
import type { InvoiceProblem } from './problems.ts';
import type { LaunchedInvoice } from './product.ts';
import type { StoreSettings } from './settings.ts';

/** 100: autorizada. 150: autorizada fora do prazo. Qualquer outro código não vale como nota. */
const AUTHORIZED_STATUSES = new Set(['100', '150']);

type AdmissionSettings = Pick<StoreSettings, 'storeTaxId' | 'acceptsTestInvoices'>;

/**
 * Confere se a nota pode entrar no estoque. As perguntas vão da mais séria para a mais comum: a
 * nota é verdadeira, é desta loja, já entrou, é de compra. Devolve a primeira que falhar.
 */
export function findAdmissionProblem(
  invoice: Invoice,
  launched: readonly LaunchedInvoice[],
  settings: AdmissionSettings,
): InvoiceProblem | null {
  return (
    findKeyProblem(invoice) ??
    findAuthorizationProblem(invoice, settings) ??
    findRecipientProblem(invoice, settings) ??
    findRepetition(invoice, launched) ??
    findPurposeProblem(invoice) ??
    findQuantityProblem(invoice)
  );
}

function findKeyProblem(invoice: Invoice): InvoiceProblem | null {
  if (!isValidAccessKey(invoice.key)) return { kind: 'invalid-key', key: invoice.key };
  const fromKey = splitAccessKey(invoice.key);
  const isSameInvoice =
    fromKey.issuer === normalizeTaxId(invoice.issuer.taxId).padStart(14, '0') &&
    fromKey.number === invoice.number &&
    fromKey.series === invoice.series &&
    fromKey.model === invoice.model;
  return isSameInvoice ? null : { kind: 'key-mismatch' };
}

function findAuthorizationProblem(
  { authorization, isTest, key }: Invoice,
  settings: AdmissionSettings,
): InvoiceProblem | null {
  if (!authorization) return { kind: 'not-authorized' };
  if (!AUTHORIZED_STATUSES.has(authorization.status)) {
    return { kind: 'denied', status: authorization.status, reason: authorization.reason };
  }
  if (authorization.key !== key) return { kind: 'key-mismatch' };
  return isTest && !settings.acceptsTestInvoices ? { kind: 'test-invoice' } : null;
}

function findRecipientProblem(
  { recipient }: Invoice,
  settings: AdmissionSettings,
): InvoiceProblem | null {
  if (normalizeTaxId(recipient.taxId) === normalizeTaxId(settings.storeTaxId)) return null;
  return {
    kind: 'other-store',
    recipientName: recipient.name,
    recipientTaxId: recipient.taxId,
    isSameCompany: isSameCompany(recipient.taxId, settings.storeTaxId),
  };
}

function findRepetition(
  invoice: Invoice,
  launchedInvoices: readonly LaunchedInvoice[],
): InvoiceProblem | null {
  const launched = launchedInvoices.find(({ key }) => key === invoice.key);
  return launched ? { kind: 'already-launched', launched } : null;
}

function findPurposeProblem(invoice: Invoice): InvoiceProblem | null {
  if (invoice.purpose !== 'normal') return { kind: 'needs-review', purpose: invoice.purpose };
  if (invoice.isIssuerEntry) return { kind: 'issuer-entry' };
  const otherCfops = invoice.items
    .map((item) => item.cfop)
    .filter((cfop) => classifyEntry(cfop) === 'other');
  return otherCfops.length > 0
    ? { kind: 'not-a-purchase', cfops: [...new Set(otherCfops)], operation: invoice.operation }
    : null;
}

function findQuantityProblem(invoice: Invoice): InvoiceProblem | null {
  const item = invoice.items.find(({ sold, taxed }) => sold.quantity <= 0 || taxed.quantity <= 0);
  return item ? { kind: 'bad-field', field: `quantidade do item ${item.line}` } : null;
}
