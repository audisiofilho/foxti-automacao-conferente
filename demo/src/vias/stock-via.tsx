// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.
import type { Product, StoreState } from '../../../src/domain/product.ts';
import type { Receipt } from '../../../src/domain/receipt.ts';
import { suggestPrice } from '../../../src/domain/pricing.ts';
import { productStatus } from '../../../src/domain/product-status.ts';
import {
  formatCost,
  formatMoney,
  formatQuantity,
  keepSizeTogether,
  plural,
} from '../../../src/messages/formatting.ts';
import { SAMPLE_SETTINGS } from '../../../src/sample-store/catalog.ts';
import { STATUS_TEXT } from '../../../src/spreadsheet/formulas.ts';
import './stock-via.css';

interface StockViaProps {
  store: StoreState;
  receipt: Receipt | null;
  /** Quantos itens da nota a caneta já passou. */
  itemsDone: number;
}

interface StockLine {
  product: Product;
  before: Product | null;
  isChanged: boolean;
}

/** A via amarela: a aba Estoque, mudando enquanto a nota é conferida. */
export function StockVia({ store, receipt, itemsDone }: StockViaProps) {
  const lines = stockLines(store, receipt, itemsDone);
  const unchanged = lines.filter((line) => !line.isChanged).length;
  return (
    <section className="via stock paper paper--yellow torn" aria-labelledby="stock-title">
      <h2 id="stock-title">Estoque</h2>
      <p className="via__lead">
        {receipt
          ? 'A caixa virou unidade, e o custo já conta frete e imposto.'
          : 'A planilha da loja, como está agora.'}
      </p>
      <table className="stock__table">
        <thead className="caption">
          <tr>
            <th scope="col">Produto</th>
            <th scope="col">Quantidade</th>
            <th scope="col">Último custo</th>
            <th scope="col">Preço de venda</th>
            <th scope="col">Situação</th>
          </tr>
        </thead>
        <tbody>
          {lines.map((line) => (
            <StockRow key={line.product.code} {...line} />
          ))}
        </tbody>
      </table>
      {receipt && unchanged > 0 && (
        <p className="stock__rest">
          {plural(unchanged, 'produto não veio', 'produtos não vieram')} nesta nota e{' '}
          {unchanged === 1 ? 'continua' : 'continuam'} como {unchanged === 1 ? 'estava' : 'estavam'}
          .
        </p>
      )}
    </section>
  );
}

function StockRow({ product, before, isChanged }: StockLine) {
  const status = productStatus(
    product,
    suggestPrice(product, SAMPLE_SETTINGS.store.pricing.rounding),
  );
  const hasNewCost = isChanged && product.lastCost !== before?.lastCost;
  const hasNewPrice = isChanged && product.salePrice !== before?.salePrice;
  return (
    <tr data-changed={isChanged}>
      <th scope="row">{keepSizeTogether(product.name)}</th>
      <td className="stock__quantity">
        {isChanged && (
          <span className="stock__before">
            {before ? `de ${formatQuantity(before.quantity)} para ` : 'novo: '}
          </span>
        )}
        <span className="stock__value">
          {formatQuantity(product.quantity)} {product.unit}
        </span>
      </td>
      <td data-label="Custo" data-new={hasNewCost}>
        {product.lastCost === null ? '' : formatCost(product.lastCost)}
      </td>
      <td data-label="Preço" data-new={hasNewPrice}>
        {product.salePrice === null ? (
          <span className="stock__blank">em branco</span>
        ) : (
          formatMoney(product.salePrice)
        )}
      </td>
      <td className="stock__status" data-status={status}>
        {STATUS_TEXT[status]}
      </td>
    </tr>
  );
}

/** Mostra cada produto só depois que a caneta passou por ele, como na planilha sendo escrita. */
function stockLines(store: StoreState, receipt: Receipt | null, itemsDone: number): StockLine[] {
  const beforeByCode = new Map(store.products.map((product) => [product.code, product]));
  const doneCodes = new Set(receipt?.items.slice(0, itemsDone).map((item) => item.code));
  const products = receipt?.products ?? store.products;
  return products.flatMap((product): StockLine[] => {
    const before = beforeByCode.get(product.code) ?? null;
    if (doneCodes.has(product.code)) return [{ product, before, isChanged: true }];
    return before ? [{ product: before, before, isChanged: false }] : [];
  });
}
