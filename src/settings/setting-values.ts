// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.
import { isValidCnpj, normalizeTaxId } from '../domain/cnpj.ts';
import { parseFixed } from '../domain/fixed-point.ts';
import { RATE_DECIMALS, type Rate } from '../domain/money.ts';
import type { PriceRounding } from '../domain/pricing.ts';
import type { CategoryRule } from '../domain/settings.ts';
import type { MailServer } from '../mail/mail-settings.ts';
import { normalizeKey } from './ini-file.ts';

/** O valor lido, ou a frase que explica o que está errado nele. */
export type Reading<T> = { value: T } | { mistake: string };

const YES_WORDS = new Set(['sim', 's']);
const NO_WORDS = new Set(['nao', 'n']);
const FULL_RATE = 10_000;
const EMAIL_ADDRESS = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const ROUNDINGS: Readonly<Record<string, PriceRounding>> = {
  '9': { step: 10, ending: 9 },
  '90': { step: 100, ending: 90 },
  '99': { step: 100, ending: 99 },
  '5': { step: 5, ending: 0 },
  exato: { step: 1, ending: 0 },
};

export function readText(text: string): Reading<string> {
  return text === '' ? { mistake: 'está em branco' } : { value: text };
}

/** Linha deixada em branco de propósito: a loja não usa aquilo. */
export function readOptionalText(text: string): Reading<string | null> {
  return { value: text === '' ? null : text };
}

/** "imap.exemplo.com" ou "imap.exemplo.com:993". */
export function readServer(defaultPort: number) {
  return (text: string): Reading<MailServer | null> => {
    if (text === '') return { value: null };
    const [, host = '', port] = /^([\w.-]+)(?::(\d{1,5}))?$/.exec(text) ?? [];
    return host === ''
      ? { mistake: `"${text}" não parece o endereço de um servidor, como imap.exemplo.com` }
      : { value: { host, port: Number(port ?? defaultPort) } };
  };
}

export function readRecipients(text: string): Reading<readonly string[]> {
  const addresses = text.split(',').map((address) => address.trim());
  const wrong = addresses.find((address) => address !== '' && !EMAIL_ADDRESS.test(address));
  return wrong === undefined
    ? { value: addresses.filter((address) => address !== '') }
    : { mistake: `"${wrong}" não é um endereço de e-mail` };
}

export function readYesOrNo(text: string): Reading<boolean> {
  const answer = normalizeKey(text);
  if (YES_WORDS.has(answer)) return { value: true };
  if (NO_WORDS.has(answer)) return { value: false };
  return { mistake: `escreva sim ou não, e não "${text}"` };
}

export function readCnpj(text: string): Reading<string> {
  return isValidCnpj(text)
    ? { value: normalizeTaxId(text) }
    : { mistake: `"${text}" não é um CNPJ válido. Confira os números no cartão do CNPJ` };
}

export function readRate(text: string): Reading<Rate> {
  const rate = parseFixed(text.replace('%', '').replace(',', '.'), RATE_DECIMALS);
  return rate !== null && rate >= 0 && rate < FULL_RATE
    ? { value: rate as Rate }
    : { mistake: `"${text}" não é uma porcentagem entre 0% e 99%` };
}

export function readWholeNumber(minimum: number, maximum: number) {
  return (text: string): Reading<number> => {
    const value = /^\d+$/.test(text) ? Number(text) : Number.NaN;
    return value >= minimum && value <= maximum
      ? { value }
      : { mistake: `escreva um número inteiro de ${minimum} a ${maximum}, e não "${text}"` };
  };
}

export function readRounding(text: string): Reading<PriceRounding> {
  const rounding = ROUNDINGS[normalizeKey(text)];
  return rounding
    ? { value: rounding }
    : { mistake: `escolha 9, 90, 99, 5 ou exato, e não "${text}"` };
}

/** "28%, NCM 10 11 1902": a margem da categoria e os começos de NCM que caem nela. */
export function readCategory(name: string, text: string): Reading<CategoryRule> {
  const [marginText = '', ncmText = ''] = text.split(/,?\s*ncm\s*/i);
  const margin = readRate(marginText.replace(/,\s*$/, '').trim());
  if ('mistake' in margin) return margin;
  const ncmPrefixes = ncmText.split(/[\s,]+/).filter((prefix) => prefix !== '');
  const wrong = ncmPrefixes.find((prefix) => !/^\d{2,8}$/.test(prefix));
  return wrong === undefined
    ? { value: { name, margin: margin.value, ncmPrefixes } }
    : { mistake: `"${wrong}" não é começo de NCM, que tem de 2 a 8 algarismos` };
}
