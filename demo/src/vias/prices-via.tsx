// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.
import type { IsoDate } from '../../../src/domain/calendar.ts';
import { percentageChange, type Money } from '../../../src/domain/money.ts';
import { pricePerMeasure } from '../../../src/domain/pack-size.ts';
import type { PriceRecord } from '../../../src/domain/price-review.ts';
import type { Product } from '../../../src/domain/product.ts';
import type { Receipt } from '../../../src/domain/receipt.ts';
import { describePrice } from '../../../src/messages/describe-price.ts';
import { formatChange, formatMoney, keepSizeTogether } from '../../../src/messages/formatting.ts';
import { labelsToHtml } from '../../../src/reports/labels-html.ts';
import { openPage } from '../engine/save-file.ts';
import './prices-via.css';

interface PricesViaProps {
  receipt: Receipt;
  today: IsoDate;
}

/** A via azul: as etiquetas que mudaram, prontas para a gôndola, e o que ficou para o dono. */
export function PricesVia({ receipt, today }: PricesViaProps) {
  const recordOf = new Map(receipt.prices.map((record) => [record.code, record]));
  const others = receipt.prices.filter(
    (record) => !receipt.labels.some((product) => product.code === record.code),
  );
  const hasLabels = receipt.labels.length > 0;
  return (
    <section className="via prices paper paper--blue torn" aria-labelledby="prices-title">
      <h2 id="prices-title">Preços</h2>
      <p className="via__lead">
        {hasLabels
          ? 'O custo subiu, o preço subiu junto para manter a margem. Só muda a etiqueta que precisa.'
          : 'Nenhum preço mudou, então não há etiqueta para trocar.'}
      </p>
      {hasLabels && (
        <>
          <ul className="prices__labels">
            {receipt.labels.map((product) => (
              <ShelfLabel
                key={product.code}
                product={product}
                record={recordOf.get(product.code)}
              />
            ))}
          </ul>
          <button
            type="button"
            className="button"
            onClick={() => {
              openPage(labelsToHtml(receipt.labels, today));
            }}
          >
            Abrir as etiquetas para imprimir
          </button>
        </>
      )}
      {others.length > 0 && (
        <ul className="prices__others">
          {others.map((record) => (
            <li key={record.code}>
              <strong>{keepSizeTogether(record.name)}</strong>
              <span>{costText(record)}</span>
              <span>{describePrice(record)}.</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function ShelfLabel({ product, record }: { product: Product; record: PriceRecord | undefined }) {
  const price = product.salePrice ?? (0 as Money);
  const [whole = '', fraction = ''] = (price / 100).toFixed(2).split('.');
  const perMeasure = pricePerMeasure(product.name, product.unit, price);
  return (
    <li className="label">
      <h3>{keepSizeTogether(product.name)}</h3>
      <p className="label__price">
        <span className="visually-hidden">{formatMoney(price)}</span>
        <small aria-hidden="true">R$</small>
        <b aria-hidden="true">{whole}</b>
        <sup aria-hidden="true">,{fraction}</sup>
      </p>
      <p className="label__detail">
        {record?.priceBefore != null && <s>antes {formatMoney(record.priceBefore)}</s>}
        {perMeasure && (
          <span>
            {formatMoney(perMeasure.price)} o {perMeasure.measure}
          </span>
        )}
        {record && <span>{costText(record)}</span>}
      </p>
    </li>
  );
}

function costText({ costBefore, costAfter }: PriceRecord): string {
  if (costBefore === null || costAfter === null) return 'Produto novo';
  const change = percentageChange(costBefore, costAfter);
  return change === null || change === 0 ? 'custo igual' : `custo ${formatChange(change)}`;
}
