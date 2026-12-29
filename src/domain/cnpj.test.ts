// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.
import { describe, expect, it } from 'vitest';
import { cnpjCheckDigits, formatCnpj, isSameCompany, isValidCnpj } from './cnpj.ts';

describe('CNPJ', () => {
  it('confere o CNPJ só de números', () => {
    expect(cnpjCheckDigits('991234560001')).toBe('06');
    expect(isValidCnpj('99.123.456/0001-06')).toBe(true);
    expect(isValidCnpj('99.123.456/0001-07')).toBe(false);
  });

  it('confere o CNPJ com letras, pelo exemplo da nota técnica conjunta 2025.001', () => {
    expect(cnpjCheckDigits('12ABC34501DE')).toBe('35');
    expect(isValidCnpj('12.ABC.345/01DE-35')).toBe(true);
    expect(isValidCnpj('12.abc.345/01de-35')).toBe(true);
    expect(isValidCnpj('12.ABD.345/01DE-35')).toBe(false);
  });

  it('recusa caractere repetido, tamanho errado e letra no dígito verificador', () => {
    for (const cnpj of ['00000000000000', '9912345600010', '12ABC34501DE3A', '']) {
      expect(isValidCnpj(cnpj), cnpj).toBe(false);
    }
  });

  it('escreve com pontos, barra e traço', () => {
    expect(formatCnpj('99123456000106')).toBe('99.123.456/0001-06');
    expect(formatCnpj('12ABC34501DE35')).toBe('12.ABC.345/01DE-35');
    expect(formatCnpj('não é CNPJ')).toBe('não é CNPJ');
  });

  it('reconhece a filial da mesma empresa', () => {
    expect(isSameCompany('99.123.456/0001-06', '99123456000297')).toBe(true);
    expect(isSameCompany('99.123.456/0001-06', '99123457000297')).toBe(false);
  });
});
