// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.
import { modulo11Digit } from './modulo-11.ts';

const CNPJ_PATTERN = /^[A-Z0-9]{12}\d{2}$/;
const COMPANY_LENGTH = 8;
const BASE_LENGTH = 12;

/** Tira pontos, barra e traço. Serve para CNPJ e para CPF. */
export function normalizeTaxId(text: string): string {
  return text.replace(/[\s./-]/g, '').toUpperCase();
}

export function cnpjCheckDigits(base: string): string {
  const first = modulo11Digit(base);
  return first + modulo11Digit(base + first);
}

export function isValidCnpj(text: string): boolean {
  const cnpj = normalizeTaxId(text);
  const isRepeatedCharacter = /^(.)\1+$/.test(cnpj);
  if (!CNPJ_PATTERN.test(cnpj) || isRepeatedCharacter) return false;
  return cnpj.slice(BASE_LENGTH) === cnpjCheckDigits(cnpj.slice(0, BASE_LENGTH));
}

export function formatCnpj(text: string): string {
  const cnpj = normalizeTaxId(text);
  if (!CNPJ_PATTERN.test(cnpj)) return text;
  return cnpj.replace(/^(.{2})(.{3})(.{3})(.{4})(.{2})$/, '$1.$2.$3/$4-$5');
}

/** Matriz e filial têm os mesmos oito primeiros caracteres. */
export function isSameCompany(a: string, b: string): boolean {
  const [first, second] = [normalizeTaxId(a), normalizeTaxId(b)];
  return (
    CNPJ_PATTERN.test(first) && first.slice(0, COMPANY_LENGTH) === second.slice(0, COMPANY_LENGTH)
  );
}
