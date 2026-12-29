// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.
import { findAdmissionProblem } from '../domain/admission.ts';
import type { IsoDate } from '../domain/calendar.ts';
import type { Invoice } from '../domain/invoice.ts';
import { InvoiceProblemError, type InvoiceProblem } from '../domain/problems.ts';
import type { StoreState, SupplierLink } from '../domain/product.ts';
import type { Receipt } from '../domain/receipt.ts';
import { receiveInvoice } from '../domain/receiving.ts';
import type { StoreSettings } from '../domain/settings.ts';
import { readFiscalDocument, type FiscalDocument } from '../invoice-xml/read-invoice.ts';

export type Conference =
  | { status: 'accepted'; receipt: Receipt }
  | {
      status: 'stopped';
      problem: InvoiceProblem;
      /** Nula quando o arquivo nem chegou a ser lido como nota. */
      invoice: Invoice | null;
      /** Linhas para a aba De-para, quando falta a loja dizer quanto vem na caixa. */
      links: SupplierLink[] | null;
    };

/**
 * O Conferente inteiro em uma função pura: recebe o arquivo, a loja como está e o dia de hoje, e
 * diz tudo o que muda. A linha de comando e a demonstração no navegador chamam esta mesma função.
 */
export function conferNote(
  content: Uint8Array,
  store: StoreState,
  settings: StoreSettings,
  today: IsoDate,
): Conference {
  let document: FiscalDocument;
  try {
    document = readFiscalDocument(content);
  } catch (error) {
    if (error instanceof InvoiceProblemError) return stop(error.problem, null);
    throw error;
  }
  if (document.kind === 'cancellation') {
    const { key, invoiceNumber } = document;
    const launched = store.launchedInvoices.find((invoice) => invoice.key === key) ?? null;
    return stop({ kind: 'cancellation', invoiceNumber, launched }, null);
  }

  const { invoice } = document;
  const problem = findAdmissionProblem(invoice, store.launchedInvoices, settings);
  if (problem) return stop(problem, invoice);

  const receiving = receiveInvoice({ invoice, store, settings, today });
  return receiving.status === 'accepted'
    ? receiving
    : { status: 'stopped', problem: receiving.problem, invoice, links: receiving.links };
}

function stop(problem: InvoiceProblem, invoice: Invoice | null): Conference {
  return { status: 'stopped', problem, invoice, links: null };
}
