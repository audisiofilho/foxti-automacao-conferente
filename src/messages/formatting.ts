// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.
import type { Money, Quantity, Rate, UnitCost } from '../domain/money.ts';

const money = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
const cost = new Intl.NumberFormat('pt-BR', {
  style: 'currency',
  currency: 'BRL',
  maximumFractionDigits: 4,
});
const quantity = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 4 });
const rate = new Intl.NumberFormat('pt-BR', { style: 'percent', maximumFractionDigits: 1 });
const change = new Intl.NumberFormat('pt-BR', {
  style: 'percent',
  maximumFractionDigits: 1,
  signDisplay: 'exceptZero',
});

/** Números como se escreve no Brasil: R$ 1.234,56, 9,73 e 12,5%. */
export const formatMoney = (value: Money): string => money.format(value / 100);
export const formatCost = (value: UnitCost): string => cost.format(value / 10_000);
export const formatQuantity = (value: Quantity): string => quantity.format(value / 10_000);
export const formatRate = (value: Rate): string => rate.format(value / 10_000);
export const formatChange = (value: Rate): string => change.format(value / 10_000);

export function plural(count: number, singular: string, pluralForm: string): string {
  return `${count} ${count === 1 ? singular : pluralForm}`;
}
