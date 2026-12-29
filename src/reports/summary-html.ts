// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.
import { formatDate, weekdayName } from '../domain/calendar.ts';
import { formatChange, formatMoney } from '../messages/formatting.ts';
import { COLORS, escapeHtml, FORM_FONT, productNameHtml } from './html.ts';
import type { OwnerSummary, PriceChange } from './owner-summary.ts';

/**
 * O resumo como e-mail. Tabelas e estilo dentro de cada elemento, porque é o que os programas de
 * e-mail entendem. Cada assunto usa a cor da via correspondente na planilha.
 */
export function summaryToHtml(summary: OwnerSummary, storeName: string): string {
  const title = `Nota ${summary.invoiceNumber} de ${summary.supplier}`;
  const body = [
    block(
      'Precisa de você',
      COLORS.yellow,
      summary.decisions.map(({ subject, text }) => row(subject, text)),
    ),
    block('O que subiu', COLORS.blue, summary.changes.map(changeRow)),
    block(
      'O que chegou',
      COLORS.line,
      summary.arrivals.map(({ name, packs, units, isBonus }) =>
        row(name, isBonus ? 'Bonificação' : '', units, packs === units ? '' : packs),
      ),
    ),
    block(
      'Para pagar',
      COLORS.pink,
      summary.bills.map(({ dueOn, amount, installment }) =>
        row(formatDate(dueOn), weekdayName(dueOn), formatMoney(amount), `parcela ${installment}`),
      ),
    ),
    block(
      'Vence logo',
      COLORS.yellow,
      summary.expiring.map(({ name, lot, expiresOn, daysLeft }) =>
        row(name, `Lote ${lot}`, formatDate(expiresOn), `${daysLeft} dias`),
      ),
    ),
  ].join('');

  return `<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="light">
<title>${escapeHtml(title)}</title>
</head>
<body style="margin:0;background:${COLORS.paper};color:${COLORS.ink};font:16px/1.4 ${FORM_FONT}">
<table role="presentation" cellpadding="0" cellspacing="0" style="width:100%;max-width:560px;margin:0 auto;border-collapse:collapse">
<tr><td style="padding:24px 16px 4px">${escapeHtml(storeName)}, ${formatDate(summary.receivedOn)}</td></tr>
<tr><td style="padding:0 16px;font-size:27px;line-height:1.15;font-weight:bold">Chegou a nota ${summary.invoiceNumber} de ${escapeHtml(summary.supplier)}</td></tr>
<tr><td style="padding:10px 16px 0;font-size:34px;line-height:1.1;font-weight:bold">${formatMoney(summary.total)}</td></tr>
<tr><td style="padding:4px 16px 20px">${escapeHtml(summary.headline)}</td></tr>
${body}
<tr><td style="padding:20px 16px 32px;font-size:14px;color:${COLORS.faintInk}">Conferido pelo Conferente. Os detalhes estão na planilha Estoque.xlsx.</td></tr>
</table>
</body>
</html>
`;
}

function block(title: string, color: string, rows: readonly string[]): string {
  if (rows.length === 0) return '';
  return `<tr><td style="padding:0 16px 20px"><table role="presentation" cellpadding="0" cellspacing="0" style="width:100%;border-collapse:collapse;border:1px solid ${COLORS.ink}">
<tr><td colspan="2" style="background:${color};padding:7px 12px;font-weight:bold;border-bottom:1px solid ${COLORS.ink}">${escapeHtml(title)}</td></tr>
${rows.join('')}</table></td></tr>`;
}

function row(subject: string, detail: string, value = '', note = ''): string {
  const cell = `padding:9px 12px;border-bottom:1px solid ${COLORS.line};vertical-align:top`;
  const small = `display:block;font-size:14px;color:${COLORS.faintInk}`;
  const span = value === '' ? ' colspan="2"' : '';
  const left = `<strong>${productNameHtml(subject)}</strong>${detail === '' ? '' : `<span style="${small}">${escapeHtml(detail)}</span>`}`;
  const right =
    value === ''
      ? ''
      : `<td style="${cell};text-align:right;white-space:nowrap">${escapeHtml(value)}${note === '' ? '' : `<span style="${small}">${escapeHtml(note)}</span>`}</td>`;
  return `<tr><td${span} style="${cell}">${left}</td>${right}</tr>\n`;
}

function changeRow({ name, costChange, priceBefore, priceAfter }: PriceChange): string {
  const cost = costChange === null ? '' : `Custo ${formatChange(costChange)}`;
  const price = priceAfter === null ? 'sem preço' : formatMoney(priceAfter);
  const before =
    priceBefore === null || priceBefore === priceAfter
      ? 'preço mantido'
      : `antes ${formatMoney(priceBefore)}`;
  return row(name, cost, price, before);
}
