// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.
import type { IsoDate } from '../domain/calendar.ts';
import { supplierName, type Invoice } from '../domain/invoice.ts';

const LONGEST_SUPPLIER_NAME = 50;

/** "2026-12-29 nota 18342 Atacado Carro Cheio": a pasta fica em ordem de chegada. */
export function outputBaseName(invoice: Invoice, receivedOn: IsoDate): string {
  const series = invoice.series > 1 ? `-${invoice.series}` : '';
  const supplier = safeFileName(supplierName(invoice.issuer)).slice(0, LONGEST_SUPPLIER_NAME);
  return `${receivedOn} nota ${invoice.number}${series} ${supplier}`.trim();
}

/** Guarda pelo mês da emissão, que é o que está impresso na nota e não muda nunca. */
export function archivePath(invoice: Invoice): string {
  const [year, month] = invoice.issuedOn.split('-');
  const name = `${outputBaseName(invoice, invoice.issuedOn)} ${invoice.key}.xml`;
  return `processadas/${year}/${month}/${name}`;
}

/** Tira o que o Windows não aceita em nome de arquivo, e o ponto que o esconderia no Linux. */
export function safeFileName(text: string): string {
  return text
    .replace(/[<>:"/\\|?*\p{Cc}]/gu, ' ')
    .replace(/\s+/g, ' ')
    .replace(/^[. ]+|[. ]+$/g, '')
    .trim();
}
