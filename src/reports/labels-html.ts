// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.
import { barsToPath, totalWidth } from '../barcodes/bars.ts';
import { encodeEan } from '../barcodes/ean.ts';
import { formatDate, type IsoDate } from '../domain/calendar.ts';
import type { Money } from '../domain/money.ts';
import { pricePerMeasure } from '../domain/pack-size.ts';
import type { Product } from '../domain/product.ts';
import { formatMoney } from '../messages/formatting.ts';
import { escapeHtml, FORM_FONT, productNameHtml } from './html.ts';

const BAR_HEIGHT = 34;

/**
 * Folha A4 com as etiquetas de gôndola do que mudou de preço, prontas para recortar. Só preto, para
 * sair bem em qualquer impressora.
 */
export function labelsToHtml(products: readonly Product[], printedOn: IsoDate): string {
  const title = `Etiquetas de ${formatDate(printedOn)}`;
  return `<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title}</title>
<style>${LABEL_STYLES}</style>
</head>
<body>
<header><p>${title}. ${products.length === 1 ? '1 etiqueta' : `${products.length} etiquetas`}, em papel A4.</p><button type="button" onclick="print()">Imprimir as etiquetas</button></header>
<main>${products.map((product) => labelHtml(product, printedOn)).join('\n')}</main>
</body>
</html>
`;
}

const LABEL_STYLES = `
@page { size: A4; margin: 10mm }
* { box-sizing: border-box; margin: 0 }
body { font-family: ${FORM_FONT}; color: #000; background: #fff }
header { display: flex; gap: 16px; align-items: center; padding: 16px; font-size: 16px }
button { font: inherit; font-weight: bold; padding: 12px 18px; border: 0; background: #000; color: #fff; cursor: pointer }
main { display: grid; grid-template-columns: repeat(2, 95mm); padding: 0 10mm 10mm }
article { height: 34mm; padding: 2.5mm 3mm; display: grid; grid-template-columns: 1fr auto; grid-template-rows: 1fr auto; column-gap: 3mm; border: 0.2mm dashed #777; margin: -0.1mm; break-inside: avoid; overflow: hidden }
h1 { font-size: 14pt; line-height: 1.05; font-weight: bold }
.price { grid-row: 1 / 3; grid-column: 2; align-self: center; display: flex; font-weight: bold; line-height: 0.8 }
.price small { font-size: 12pt; align-self: flex-start; margin-right: 1mm; line-height: 1 }
.price b { font-size: 46pt; letter-spacing: -0.03em }
.price sup { font-size: 23pt; align-self: flex-start; line-height: 0.95; vertical-align: baseline }
footer { font-size: 8pt; line-height: 1.25; display: flex; gap: 3mm; align-items: flex-end }
svg { height: 9mm; width: auto; display: block }
@media print { header { display: none } main { padding: 0 } }
@media screen and (max-width: 200mm) { main { grid-template-columns: 95mm; padding: 0 16px 16px } }
`.trim();

function labelHtml(product: Product, printedOn: IsoDate): string {
  const price = product.salePrice ?? (0 as Money);
  const [whole = '', fraction = ''] = (price / 100).toFixed(2).split('.');
  const perMeasure = pricePerMeasure(product.name, product.unit, price);
  const measureText = perMeasure
    ? `${formatMoney(perMeasure.price)} o ${perMeasure.measure}<br>`
    : '';
  return `<article>
<h1>${productNameHtml(product.name)}</h1>
<p class="price"><small>R$</small><b>${Number(whole).toLocaleString('pt-BR')}</b><sup>,${fraction}</sup></p>
<footer>${barcodeSvg(product.barcode)}<span>${measureText}Código ${escapeHtml(product.code)}<br>${formatDate(printedOn)}</span></footer>
</article>`;
}

function barcodeSvg(barcode: string | null): string {
  const widths = barcode === null ? null : encodeEan(barcode);
  if (barcode === null || widths === null) return '';
  return `<svg viewBox="0 0 ${totalWidth(widths)} ${BAR_HEIGHT}" role="img" aria-label="Código de barras ${barcode}"><path d="${barsToPath(widths, BAR_HEIGHT)}"/></svg>`;
}
