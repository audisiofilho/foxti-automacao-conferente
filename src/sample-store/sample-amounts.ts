// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.
import { cents, multiplyMoney, sumMoney, ZERO_MONEY, type Money } from '../domain/money.ts';
import type { SampleInvoice, SampleItem } from './sample-invoice.ts';

type OptionalAmount = 'freight' | 'discount' | 'taxSubstitution' | 'povertyFund';

export function productTotal(item: SampleItem): Money {
  return multiplyMoney(item.packPrice, item.packs);
}

export function sumOf(sample: SampleInvoice, amount: OptionalAmount): Money {
  return sumMoney(sample.items.map((item) => item[amount] ?? ZERO_MONEY));
}

export function invoiceTotal(sample: SampleInvoice): Money {
  return cents(
    sumMoney(sample.items.map(productTotal)) +
      sumOf(sample, 'freight') +
      sumOf(sample, 'taxSubstitution') +
      sumOf(sample, 'povertyFund') -
      sumOf(sample, 'discount'),
  );
}
