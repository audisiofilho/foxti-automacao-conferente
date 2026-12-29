// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.
import { totalsByWeek, type Bill } from '../../../src/domain/bills.ts';
import {
  addDays,
  formatDayMonth,
  weekdayName,
  type IsoDate,
} from '../../../src/domain/calendar.ts';
import { sumMoney } from '../../../src/domain/money.ts';
import { formatMoney, plural } from '../../../src/messages/formatting.ts';
import './bills-via.css';

const WEEKS_SHOWN = 8;

interface BillsViaProps {
  /** Todas as contas da loja, com as desta nota. */
  bills: readonly Bill[];
  newBills: readonly Bill[];
  today: IsoDate;
}

/** A via rosa: os boletos da nota no calendário de quem vai pagar. */
export function BillsVia({ bills, newBills, today }: BillsViaProps) {
  const [, ...weeks] = totalsByWeek(bills, today, WEEKS_SHOWN);
  const busiest = Math.max(...weeks.map((week) => week.total), 1);
  const total = sumMoney(bills.map((bill) => bill.amount));
  return (
    <section className="via bills paper paper--pink torn" aria-labelledby="bills-title">
      <h2 id="bills-title">Contas a pagar</h2>
      <p className="via__lead">
        {plural(newBills.length, 'boleto entrou', 'boletos entraram')} na lista, com o dia de pagar.
      </p>
      <ol className="bills__list">
        {newBills.map((bill) => (
          <li key={bill.installment}>
            <span className="bills__day">{formatDayMonth(bill.dueOn)}</span>
            <span className="bills__weekday">
              {weekdayName(bill.dueOn)}
              <br />
              parcela {bill.installment}
            </span>
            <span className="bills__amount">{formatMoney(bill.amount)}</span>
          </li>
        ))}
      </ol>
      <figure className="bills__weeks">
        <figcaption>
          Somando tudo o que a loja deve, são <strong>{formatMoney(total)}</strong>. Por semana:
        </figcaption>
        <ol>
          {weeks.map((week, index) => (
            <li key={week.from ?? 'later'} data-empty={week.total === 0}>
              <span className="caption">{weekLabel(week.from, week.to, index)}</span>
              <span
                className="bills__bar"
                style={{ inlineSize: `${(week.total / busiest) * 100}%` }}
              />
              <span className="data">{week.total === 0 ? 'nada' : formatMoney(week.total)}</span>
            </li>
          ))}
        </ol>
      </figure>
    </section>
  );
}

function weekLabel(from: IsoDate | null, to: IsoDate | null, index: number): string {
  if (index === 0) return 'Esta semana';
  if (to === null || from === null) return 'Depois disso';
  return `${formatDayMonth(from)} a ${formatDayMonth(addDays(from, 6))}`;
}
