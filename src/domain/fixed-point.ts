// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.

// Dinheiro, quantidade e porcentagem são inteiros com casas fixas. Assim 0,1 + 0,2 é 0,3, e a
// marca de tipo impede somar centavos com unidades.
declare const unitOfMeasure: unique symbol;

export type Fixed<Unit extends string> = number & { readonly [unitOfMeasure]: Unit };

const DECIMAL_NUMBER = /^(-?)(\d+)(?:\.(\d*))?$/;

/** Calcula a × b ÷ divisor e arredonda o meio para cima. BigInt porque o produto passa de 2^53. */
export function multiplyDivide(a: number, b: number, divisor: number): number {
  return Number(divideRoundingHalfUp(BigInt(a) * BigInt(b), BigInt(divisor)));
}

export function divideRoundingHalfUp(dividend: bigint, divisor: bigint): bigint {
  const isNegative = dividend < 0n !== divisor < 0n;
  const numerator = absolute(dividend);
  const denominator = absolute(divisor);
  const quotient = (numerator * 2n + denominator) / (denominator * 2n);
  return isNegative ? -quotient : quotient;
}

/** Lê "12.3456" como inteiro com as casas pedidas. Devolve null se não for um número decimal. */
export function parseFixed(text: string, decimalPlaces: number): number | null {
  const match = DECIMAL_NUMBER.exec(text.trim());
  if (!match) return null;
  const [, sign = '', integerPart = '0', fraction = ''] = match;
  const scaled = divideRoundingHalfUp(
    BigInt(sign + integerPart + fraction) * 10n ** BigInt(decimalPlaces),
    10n ** BigInt(fraction.length),
  );
  const value = Number(scaled);
  return Number.isSafeInteger(value) ? value : null;
}

/** Converte o número de uma célula do Excel, que é ponto flutuante, para inteiro de casas fixas. */
export function fixedFromFloat(value: number, decimalPlaces: number): number | null {
  if (!Number.isFinite(value)) return null;
  const shortestText = String(value);
  const plainText = shortestText.includes('e') ? value.toFixed(decimalPlaces + 2) : shortestText;
  return parseFixed(plainText, decimalPlaces);
}

function absolute(value: bigint): bigint {
  return value < 0n ? -value : value;
}
