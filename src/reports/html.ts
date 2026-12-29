// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.

import { keepSizeTogether } from '../messages/formatting.ts';

/** As cores das vias, iguais às da planilha e da demonstração. */
export const COLORS = {
  ink: '#12296B',
  faintInk: '#55659A',
  line: '#C5CEE6',
  paper: '#FFFFFF',
  yellow: '#FFE047',
  pink: '#FFB3CB',
  blue: '#A5DAF7',
  red: '#C8102E',
} as const;

/** Estreita e presente em todo Windows com Office. As outras cobrem celular, Mac e Linux. */
export const FORM_FONT =
  "'Arial Narrow', 'Liberation Sans Narrow', 'Roboto Condensed', Arial, sans-serif";

/** Nome de produto pronto para a página. */
export const productNameHtml = (name: string): string => escapeHtml(keepSizeTogether(name));

export function escapeHtml(text: string): string {
  return text
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}
