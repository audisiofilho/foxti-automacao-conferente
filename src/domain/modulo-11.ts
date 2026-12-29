// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.

const FIRST_WEIGHT = 2;
const LAST_WEIGHT = 9;
const CHARACTER_ZERO = '0'.charCodeAt(0);

/**
 * Dígito verificador em módulo 11, usado no CNPJ e na chave de acesso. Desde 2026 os dois aceitam
 * letras: cada caractere vale o código ASCII dele menos 48, e os números continuam valendo o mesmo.
 */
export function modulo11Digit(characters: string): string {
  let sum = 0;
  let weight = FIRST_WEIGHT;
  for (const character of Array.from(characters).reverse()) {
    sum += (character.charCodeAt(0) - CHARACTER_ZERO) * weight;
    weight = weight === LAST_WEIGHT ? FIRST_WEIGHT : weight + 1;
  }
  const remainder = sum % 11;
  return String(remainder < 2 ? 0 : 11 - remainder);
}
