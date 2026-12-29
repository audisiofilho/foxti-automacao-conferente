// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.
import { addDays, startOfWeek, type IsoDate } from './calendar.ts';
import { supplierName, type Invoice } from './invoice.ts';
import { sumMoney, type Money } from './money.ts';

export type BillStatus = 'open' | 'paid';

/** Uma linha da aba Contas a pagar. */
export interface Bill {
  supplier: string;
  invoiceNumber: number;
  /** "2/3": a segunda de três parcelas. */
  installment: string;
  dueOn: IsoDate;
  amount: Money;
  status: BillStatus;
}

export function billsFrom(invoice: Invoice): Bill[] {
  const { installments } = invoice.payment;
  return [...installments]
    .sort((a, b) => a.dueOn.localeCompare(b.dueOn))
    .map((installment, position) => ({
      supplier: supplierName(invoice.issuer),
      invoiceNumber: invoice.number,
      installment: `${position + 1}/${installments.length}`,
      dueOn: installment.dueOn,
      amount: installment.amount,
      status: 'open',
    }));
}

export interface WeekTotal {
  /** Falta em "vencidas" e em "depois", que não têm começo ou fim. */
  from: IsoDate | null;
  to: IsoDate | null;
  total: Money;
}

/** Quanto falta pagar: o que venceu, cada uma das próximas semanas e o que vem depois delas. */
export function totalsByWeek(
  bills: readonly Bill[],
  today: IsoDate,
  numberOfWeeks: number,
): WeekTotal[] {
  const openBills = bills.filter((bill) => bill.status === 'open');
  const firstDay = startOfWeek(today);
  const totalBetween = (from: IsoDate | null, to: IsoDate | null): WeekTotal => ({
    from,
    to,
    total: sumMoney(
      openBills
        .filter((bill) => (!from || bill.dueOn >= from) && (!to || bill.dueOn <= to))
        .map((bill) => bill.amount),
    ),
  });

  const weeks = Array.from({ length: numberOfWeeks }, (_, week) => {
    const monday = addDays(firstDay, week * 7);
    return totalBetween(week === 0 ? today : monday, addDays(monday, 6));
  });
  return [
    totalBetween(null, addDays(today, -1)),
    ...weeks,
    totalBetween(addDays(firstDay, numberOfWeeks * 7), null),
  ];
}
