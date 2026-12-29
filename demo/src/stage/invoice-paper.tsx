// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.
import { useEffect, useRef, type ReactNode } from 'react';
import { formatAccessKey } from '../../../src/domain/access-key.ts';
import { formatDate, weekdayName } from '../../../src/domain/calendar.ts';
import { formatCnpj } from '../../../src/domain/cnpj.ts';
import { amountDue, supplierName, type Invoice } from '../../../src/domain/invoice.ts';
import { cents, costPerUnit, sumMoney } from '../../../src/domain/money.ts';
import type { ReceivedItem } from '../../../src/domain/receipt.ts';
import { formatCost, formatMoney, formatQuantity } from '../../../src/messages/formatting.ts';
import { isClosingDone, isItemDone, type Timeline } from '../engine/timeline.ts';
import { NARROW_SCREEN } from '../engine/use-media.ts';
import { KeyBarcode } from './key-barcode.tsx';
import { PenTick } from './pen-tick.tsx';
import './invoice-paper.css';

interface InvoicePaperProps {
  invoice: Invoice;
  /** O que a conferência achou de cada item. Vazio antes de conferir ou se a nota não entrou. */
  received: readonly ReceivedItem[];
  timeline: Timeline;
  step: number;
  isConferring: boolean;
  stamp: ReactNode;
  children: ReactNode;
}

/** A nota impressa, o DANFE: caixinhas com legenda miúda, código de barras e canhoto. */
export function InvoicePaper(props: InvoicePaperProps) {
  const { invoice, received, timeline, step, isConferring, stamp, children } = props;
  const paper = useFollowPen(isConferring, step);
  const isAccepted = received.length > 0;
  const isTotalDone = isAccepted && isClosingDone(timeline, step, 'total');
  const isBillsDone = isAccepted && isClosingDone(timeline, step, 'bills');
  return (
    <article className="invoice paper" aria-label={`Nota fiscal ${invoice.number}`} ref={paper}>
      <InvoiceHeader invoice={invoice} />
      <section className="invoice__items" aria-label="Itens da nota">
        {invoice.isTest && (
          <p className="invoice__watermark" aria-hidden="true">
            <span>Sem valor fiscal</span>
          </p>
        )}
        <p className="invoice__columns caption" aria-hidden="true">
          <span>Conf.</span>
          <span>Código</span>
          <span>Produto</span>
          <span>Quantidade</span>
          <span>Valor unitário</span>
          <span>Valor total</span>
        </p>
        <ol>
          {invoice.items.map((item, position) => {
            const isDone = isAccepted && isItemDone(step, position);
            return (
              <li key={item.line} className="invoice__item" data-step={position}>
                <PenTick isDone={isDone} variant={position} />
                <span className="invoice__code">{item.supplierCode}</span>
                <span className="invoice__name">{item.description}</span>
                <span className="invoice__measure">
                  <span className="invoice__quantity">
                    {formatQuantity(item.sold.quantity)} {item.sold.unit}
                  </span>
                  <span className="invoice__times"> a </span>
                  <span className="invoice__price">
                    {formatCost(costPerUnit(item.amounts.product, item.sold.quantity))}
                  </span>
                </span>
                <span className="invoice__total">{formatMoney(item.amounts.product)}</span>
                <PenNote received={received[position]} isDone={isDone} />
              </li>
            );
          })}
        </ol>
      </section>
      <InvoiceTotals invoice={invoice} isDone={isTotalDone} />
      <InvoiceBills invoice={invoice} isDone={isBillsDone} />
      <div className="invoice__closing" data-step={invoice.items.length + 2}>
        <Box
          caption="Dados adicionais"
          value={
            invoice.isTest ? 'Nota de exemplo, sem valor fiscal' : 'Sua nota, lida neste aparelho'
          }
        />
        <div className="invoice__stamp-area box">
          <span className="caption">Carimbo da loja</span>
          {stamp}
        </div>
      </div>
      {children}
    </article>
  );
}

/** A folha quase nunca cabe inteira na tela: ela sobe conforme a caneta desce. */
function useFollowPen(isConferring: boolean, step: number) {
  const paper = useRef<HTMLElement>(null);
  useEffect(() => {
    if (!isConferring) return;
    const goesToTop = step === 0 && window.matchMedia(NARROW_SCREEN).matches;
    paper.current
      ?.querySelector(`[data-step="${step}"]`)
      ?.scrollIntoView({ block: goesToTop ? 'start' : 'nearest', behavior: 'smooth' });
  }, [isConferring, step]);
  return paper;
}

function InvoiceHeader({ invoice }: { invoice: Invoice }) {
  const { issuer, authorization } = invoice;
  return (
    <header className="invoice__header">
      <div className="invoice__issuer box">
        <p className="invoice__supplier">{supplierName(issuer)}</p>
        <p className="caption">
          {issuer.name}. {issuer.city}, {issuer.state}
          <br />
          CNPJ {formatCnpj(issuer.taxId)}
        </p>
      </div>
      <div className="invoice__number box">
        <span className="caption">NF-e, série {invoice.series}</span>
        <strong>{invoice.number.toLocaleString('pt-BR')}</strong>
      </div>
      <div className="invoice__key box">
        <KeyBarcode accessKey={invoice.key} />
        <span className="caption">Chave de acesso</span>
        <span className="invoice__key-text data">{formatAccessKey(invoice.key)}</span>
      </div>
      <Box caption="Operação" value={invoice.operation} />
      <Box caption="Emitida em" value={formatDate(invoice.issuedOn)} />
      <Box
        className="invoice__protocol"
        caption="Autorização"
        value={authorization?.protocol ?? 'Não tem'}
      />
    </header>
  );
}

/** O que o conferente escreve ao lado do item: a caixa aberta e o custo de cada unidade. */
function PenNote({ received, isDone }: { received: ReceivedItem | undefined; isDone: boolean }) {
  return (
    <span className="invoice__note pen data" data-done={isDone}>
      {received && isDone ? (
        <>
          {formatQuantity(received.conversion.stockQuantity)} {received.stockUnit}
          {received.isBonus
            ? ', de brinde'
            : `, ${formatCost(received.unitCost)} cada${received.cost.additions > 0 ? ' com frete e imposto' : ''}`}
        </>
      ) : (
        ' '
      )}
    </span>
  );
}

function InvoiceTotals({ invoice, isDone }: { invoice: Invoice; isDone: boolean }) {
  const { totals, items } = invoice;
  const substitution = sumMoney(items.map((item) => item.amounts.taxSubstitution));
  const freight = cents(totals.freight + totals.insurance + totals.otherExpenses);
  return (
    <div className="invoice__totals" data-step={invoice.items.length}>
      <Box caption="Produtos" value={formatMoney(totals.products)} />
      <Box caption="Frete e despesas" value={formatMoney(freight)} />
      <Box caption="ICMS-ST" value={formatMoney(substitution)} />
      <Box caption="Desconto" value={formatMoney(totals.discount)} />
      <div className="invoice__grand-total box">
        <span className="caption">Total da nota</span>
        <strong>
          {formatMoney(amountDue(totals))}
          <svg className="circled" data-done={isDone} viewBox="0 0 200 60" aria-hidden="true">
            <path
              pathLength={1}
              preserveAspectRatio="none"
              d="M22 14C62 1 150 0 184 16 204 27 192 46 150 53 100 61 36 58 12 44-4 33 10 14 58 7"
            />
          </svg>
        </strong>
      </div>
    </div>
  );
}

function InvoiceBills({ invoice, isDone }: { invoice: Invoice; isDone: boolean }) {
  const { installments } = invoice.payment;
  if (installments.length === 0) return null;
  return (
    <ul className="invoice__bills" aria-label="Boletos" data-step={invoice.items.length + 1}>
      {installments.map((bill, position) => (
        <li key={bill.number} className="box">
          <span className="caption">
            Boleto {position + 1}, {weekdayName(bill.dueOn)}
          </span>
          <span className="data">{formatDate(bill.dueOn)}</span>
          <span className="data">{formatMoney(bill.amount)}</span>
          <PenTick isDone={isDone} variant={position + 1} />
        </li>
      ))}
    </ul>
  );
}

interface BoxProps {
  caption: string;
  value: string;
  className?: string;
}

function Box({ caption, value, className = '' }: BoxProps) {
  return (
    <div className={`box ${className}`}>
      <span className="caption">{caption}</span>
      <span className="data">{value}</span>
    </div>
  );
}
