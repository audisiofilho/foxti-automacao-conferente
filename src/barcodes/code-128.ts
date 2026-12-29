// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.
import type { BarWidths } from './bars.ts';

/** Larguras das barras e dos espaços de cada símbolo, pelo valor: a tabela da norma CODE 128. */
const SYMBOLS =
  '212222 222122 222221 121223 121322 131222 122213 122312 132212 221213 221312 231212 112232 ' +
  '122132 122231 113222 123122 123221 223211 221132 221231 213212 223112 312131 311222 321122 ' +
  '321221 312212 322112 322211 212123 212321 232121 111323 131123 131321 112313 132113 132311 ' +
  '211313 231113 231311 112133 112331 132131 113123 113321 133121 313121 211331 231131 213113 ' +
  '213311 213131 311123 311321 331121 312113 312311 332111 314111 221411 431111 111224 111422 ' +
  '121124 121421 141122 141221 112214 112412 122114 122411 142112 142211 241211 221114 413111 ' +
  '241112 134111 111242 121142 121241 114212 124112 124211 411212 421112 421211 212141 214121 ' +
  '412121 111143 111341 131141 114113 114311 411113 411311 113141 114131 311141 411131 211412 ' +
  '211214 211232 2331112';
const WIDTHS_BY_VALUE = SYMBOLS.split(' ');

const START_A = 103;
const START_C = 105;
const SWITCH_TO_C = 99;
const SWITCH_TO_A = 101;
const STOP = 106;
const CHECK_DIVISOR = 103;
const CODE_OF_SPACE = ' '.charCodeAt(0);

/** Trocar de A para C custa um símbolo, então só vale a pena com quatro algarismos ou mais. */
const DIGITS_WORTH_SWITCHING = 4;

/**
 * CODE 128 da chave de acesso. Só com números, vai todo no conjunto C, dois algarismos por símbolo.
 * Com letras no CNPJ, mistura os conjuntos C e A, como pede a nota técnica conjunta 2025.001.
 */
export function encodeCode128(text: string): BarWidths {
  const values = toSymbolValues(text);
  const checksum = values.reduce((sum, value, position) => sum + value * Math.max(1, position), 0);
  return [...values, checksum % CHECK_DIVISOR, STOP].flatMap((value) =>
    Array.from(WIDTHS_BY_VALUE[value] ?? '', Number),
  );
}

function toSymbolValues(text: string): number[] {
  const values: number[] = [];
  let set: 'A' | 'C' | null = null;
  let position = 0;
  while (position < text.length) {
    const digits = /^\d*/.exec(text.slice(position))?.[0].length ?? 0;
    const canPair = digits >= (set === 'C' ? 2 : DIGITS_WORTH_SWITCHING);
    if (canPair && !(set !== 'C' && digits % 2 === 1)) {
      if (set === null) values.push(START_C);
      else if (set === 'A') values.push(SWITCH_TO_C);
      set = 'C';
      values.push(Number(text.slice(position, position + 2)));
      position += 2;
    } else {
      if (set === null) values.push(START_A);
      else if (set === 'C') values.push(SWITCH_TO_A);
      set = 'A';
      values.push(text.charCodeAt(position) - CODE_OF_SPACE);
      position += 1;
    }
  }
  return values;
}
