// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.
import { describe, expect, it } from 'vitest';
import {
  buildAccessKey,
  formatAccessKey,
  isValidAccessKey,
  splitAccessKey,
  type AccessKeyParts,
} from './access-key.ts';

/** Chave de exemplo da Nota Técnica Conjunta 2025.001, com CNPJ de letras. */
const OFFICIAL_EXAMPLE = '35250412ABC34501DE35550010000012341123456788';

const PARTS: AccessKeyParts = {
  stateCode: '35',
  yearMonth: '2504',
  issuer: '12ABC34501DE35',
  model: '55',
  series: 1,
  number: 1234,
  emissionType: '1',
  randomCode: '12345678',
};

describe('chave de acesso', () => {
  it('monta a chave do exemplo oficial, com o dígito verificador certo', () => {
    expect(buildAccessKey(PARTS)).toBe(OFFICIAL_EXAMPLE);
  });

  it('aceita chave com letras e chave só de números', () => {
    expect(isValidAccessKey(OFFICIAL_EXAMPLE)).toBe(true);
    expect(isValidAccessKey(buildAccessKey({ ...PARTS, issuer: '99123456000106' }))).toBe(true);
  });

  it('percebe um caractere trocado', () => {
    for (const position of [0, 9, 12, 30, 43]) {
      const digit = OFFICIAL_EXAMPLE.charAt(position) === '1' ? '2' : '1';
      const changed =
        OFFICIAL_EXAMPLE.slice(0, position) + digit + OFFICIAL_EXAMPLE.slice(position + 1);
      expect(isValidAccessKey(changed), `posição ${position}`).toBe(false);
    }
  });

  it('só aceita letra onde fica o CNPJ', () => {
    expect(isValidAccessKey(`A${OFFICIAL_EXAMPLE.slice(1)}`)).toBe(false);
    expect(isValidAccessKey(OFFICIAL_EXAMPLE.toLowerCase())).toBe(false);
    expect(isValidAccessKey(OFFICIAL_EXAMPLE.slice(1))).toBe(false);
  });

  it('separa a chave nas partes que a formam', () => {
    expect(splitAccessKey(OFFICIAL_EXAMPLE)).toEqual(PARTS);
  });

  it('escreve em grupos de quatro, como no DANFE', () => {
    expect(formatAccessKey(OFFICIAL_EXAMPLE)).toBe(
      '3525 0412 ABC3 4501 DE35 5500 1000 0012 3411 2345 6788',
    );
  });
});
