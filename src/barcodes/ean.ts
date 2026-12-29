// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.
import { parseGtin } from '../domain/gtin.ts';
import type { BarWidths } from './bars.ts';

/** Espaço, barra, espaço, barra de cada algarismo no lado esquerdo, conjunto A. */
const DIGIT_WIDTHS = [
  '3211',
  '2221',
  '2122',
  '1411',
  '1132',
  '1231',
  '1114',
  '1312',
  '1213',
  '3112',
];

/** O primeiro algarismo do EAN-13 não é desenhado: ele decide quais dos outros usam o conjunto B. */
const PARITY_BY_FIRST_DIGIT = [
  'AAAAAA',
  'AABABB',
  'AABBAB',
  'AABBBA',
  'ABAABB',
  'ABBAAB',
  'ABBBAA',
  'ABABAB',
  'ABABBA',
  'ABBABA',
];
const EAN_8_PARITY = 'AAAA';

const EDGE_GUARD = [1, 1, 1];
const CENTER_GUARD = [1, 1, 1, 1, 1];

/** EAN-13 e EAN-8, os códigos da embalagem. O GTIN-14, da caixa, não vai na etiqueta: dá null. */
export function encodeEan(barcode: string): BarWidths | null {
  const digits = barcode.length === 12 ? `0${barcode}` : barcode;
  if (parseGtin(digits) === null) return null;
  if (digits.length === 13) {
    const parity = PARITY_BY_FIRST_DIGIT[Number(digits.charAt(0))] ?? '';
    return drawHalves(digits.slice(1, 7), parity, digits.slice(7));
  }
  return digits.length === 8 ? drawHalves(digits.slice(0, 4), EAN_8_PARITY, digits.slice(4)) : null;
}

function drawHalves(left: string, parity: string, right: string): BarWidths {
  const leftBars = Array.from(left, (digit, position) => {
    const widths = widthsOf(digit);
    // O conjunto B é o desenho do A lido de trás para a frente.
    return parity.charAt(position) === 'B' ? widths.reverse() : widths;
  });
  const rightBars = Array.from(right, widthsOf);
  return [...EDGE_GUARD, ...leftBars.flat(), ...CENTER_GUARD, ...rightBars.flat(), ...EDGE_GUARD];
}

function widthsOf(digit: string): number[] {
  return Array.from(DIGIT_WIDTHS[Number(digit)] ?? '', Number);
}
