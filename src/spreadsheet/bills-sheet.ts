// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.
import { totalsByWeek, type Bill } from '../domain/bills.ts';
import type { IsoDate } from '../domain/calendar.ts';
import { sumMoney, ZERO_MONEY } from '../domain/money.ts';
import { dateCell, formulaCell, moneyCell, textCell, wholeNumberCell } from './cell-inputs.ts';
import { billTotalFormulas, NUMBER_OF_WEEKS, OPEN, PAID } from './formulas.ts';
import type { Workbook } from './ooxml/workbook.ts';
import { SheetTable } from './sheet-table.ts';
import { writeSummary } from './summary-boxes.ts';
import { BILLS, type BillField } from './tables.ts';

export class BillsSheet {
  readonly #table: SheetTable<BillField>;
  readonly #bills: Bill[];

  constructor(workbook: Workbook) {
    this.#table = new SheetTable(workbook, BILLS);
    this.#bills = this.#table.rows.flatMap((row) => readBill(this.#table, row) ?? []);
  }

  get bills(): readonly Bill[] {
    return this.#bills;
  }

  /** Conta já lançada não é tocada: quem diz se foi paga é a loja. */
  append(bills: readonly Bill[]): void {
    for (const bill of bills) {
      this.#table.append({
        dueOn: dateCell(bill.dueOn),
        supplier: textCell(bill.supplier),
        invoiceNumber: wholeNumberCell(bill.invoiceNumber),
        installment: textCell(bill.installment),
        amount: moneyCell(bill.amount),
        status: textCell(OPEN),
      });
    }
    this.#bills.push(...bills);
  }

  refreshFormulas(today: IsoDate): void {
    const totals = totalsByWeek(this.#bills, today, NUMBER_OF_WEEKS).map(({ total }) => total);
    const formulas = billTotalFormulas((field) => this.#table.columnReference(field));
    const values = [...totals, sumMoney(totals)].map((total, index) =>
      formulaCell(formulas[index] ?? '', moneyCell(total)),
    );
    writeSummary(this.#table, values);
  }
}

function readBill(table: SheetTable<BillField>, row: number): Bill | null {
  const dueOn = table.date(row, 'dueOn');
  if (dueOn === null) return null;
  const isPaid = table.text(row, 'status')?.toLowerCase() === PAID.toLowerCase();
  return {
    dueOn,
    supplier: table.text(row, 'supplier') ?? '',
    invoiceNumber: Number(table.text(row, 'invoiceNumber') ?? 0),
    installment: table.text(row, 'installment') ?? '',
    amount: table.money(row, 'amount') ?? ZERO_MONEY,
    status: isPaid ? 'paid' : 'open',
  };
}
