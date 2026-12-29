// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.

const GTIN_LENGTHS = new Set([8, 12, 13, 14]);
const LONGEST_GTIN = 14;

export function gtinCheckDigit(digitsWithoutCheck: string): string {
  const sum = Array.from(digitsWithoutCheck)
    .reverse()
    .reduce((total, digit, position) => total + Number(digit) * (position % 2 === 0 ? 3 : 1), 0);
  return String((10 - (sum % 10)) % 10);
}

/** Devolve o código de barras, ou null para "SEM GTIN", vazio e dígito verificador errado. */
export function parseGtin(text: string): string | null {
  const digits = text.trim();
  if (!/^\d+$/.test(digits) || !GTIN_LENGTHS.has(digits.length)) return null;
  return gtinCheckDigit(digits.slice(0, -1)) === digits.slice(-1) ? digits : null;
}

/** O Excel come o zero da frente e o fornecedor às vezes o acrescenta: 14 casas acabam com a dúvida. */
export function isSameGtin(a: string, b: string): boolean {
  return a.padStart(LONGEST_GTIN, '0') === b.padStart(LONGEST_GTIN, '0');
}
