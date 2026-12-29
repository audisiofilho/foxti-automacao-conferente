// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.
import { formatDate } from '../domain/calendar.ts';
import { formatChange, formatMoney } from '../messages/formatting.ts';
import type { OwnerSummary, PriceChange } from './owner-summary.ts';

/** O resumo em texto puro: serve para o e-mail e para colar no WhatsApp. */
export function summaryToText(summary: OwnerSummary): string {
  const blocks = [
    `Chegou a nota ${summary.invoiceNumber} de ${summary.supplier}\n${formatMoney(summary.total)}`,
    summary.headline,
    section(
      'Precisa de você',
      summary.decisions.map(({ subject, text }) => `${subject}: ${text}`),
    ),
    section('O que subiu', summary.changes.map(describeChange)),
    section(
      'O que chegou',
      summary.arrivals.map(
        ({ name, packs, units, isBonus }) =>
          `${name}: ${packs === units ? units : `${packs}, ${units}`}${isBonus ? ' (bonificação)' : ''}`,
      ),
    ),
    section(
      'Para pagar',
      summary.bills.map(
        ({ dueOn, amount, installment }) =>
          `${formatDate(dueOn)}: ${formatMoney(amount)} (${installment})`,
      ),
    ),
    section(
      'Vence logo',
      summary.expiring.map(
        ({ name, lot, expiresOn, daysLeft }) =>
          `${name}: lote ${lot} vence em ${formatDate(expiresOn)}, daqui a ${daysLeft} dias`,
      ),
    ),
  ];
  return `${blocks.filter((block) => block !== '').join('\n\n')}\n`;
}

function section(title: string, lines: readonly string[]): string {
  return lines.length === 0 ? '' : `${title}\n${lines.map((line) => `- ${line}`).join('\n')}`;
}

function describeChange({ name, costChange, priceBefore, priceAfter }: PriceChange): string {
  const cost = costChange === null ? '' : `custo ${formatChange(costChange)}, `;
  if (priceAfter === null) return `${name}: ${cost}ainda sem preço`;
  if (priceBefore === null || priceBefore === priceAfter) {
    return `${name}: ${cost}preço mantido em ${formatMoney(priceAfter)}`;
  }
  return `${name}: ${cost}preço de ${formatMoney(priceBefore)} para ${formatMoney(priceAfter)}`;
}
