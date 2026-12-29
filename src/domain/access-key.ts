// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.
import { modulo11Digit } from './modulo-11.ts';

/** Posições 7 a 18 são a raiz e a ordem do CNPJ, que podem ter letras. O resto é só número. */
const ACCESS_KEY_PATTERN = /^\d{6}[A-Z0-9]{12}\d{26}$/;
const CHECK_DIGIT_POSITION = 43;

export interface AccessKeyParts {
  stateCode: string;
  yearMonth: string;
  issuer: string;
  model: string;
  series: number;
  number: number;
  emissionType: string;
  randomCode: string;
}

export function isValidAccessKey(key: string): boolean {
  return (
    ACCESS_KEY_PATTERN.test(key) &&
    key.charAt(CHECK_DIGIT_POSITION) === modulo11Digit(key.slice(0, CHECK_DIGIT_POSITION))
  );
}

export function splitAccessKey(key: string): AccessKeyParts {
  return {
    stateCode: key.slice(0, 2),
    yearMonth: key.slice(2, 6),
    issuer: key.slice(6, 20),
    model: key.slice(20, 22),
    series: Number(key.slice(22, 25)),
    number: Number(key.slice(25, 34)),
    emissionType: key.slice(34, 35),
    randomCode: key.slice(35, CHECK_DIGIT_POSITION),
  };
}

export function buildAccessKey(parts: AccessKeyParts): string {
  const withoutCheckDigit =
    parts.stateCode +
    parts.yearMonth +
    parts.issuer +
    parts.model +
    String(parts.series).padStart(3, '0') +
    String(parts.number).padStart(9, '0') +
    parts.emissionType +
    parts.randomCode;
  return withoutCheckDigit + modulo11Digit(withoutCheckDigit);
}

/** Onze grupos de quatro, como sai impresso no DANFE. */
export function formatAccessKey(key: string): string {
  return key.replace(/(.{4})(?=.)/g, '$1 ');
}
