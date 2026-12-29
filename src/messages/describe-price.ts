// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.
import type { PriceRecord } from '../domain/price-review.ts';
import { formatMoney } from './formatting.ts';

/** O que aconteceu com o preço, em uma frase. */
export function describePrice(record: PriceRecord): string {
  const suggested = record.suggested === null ? null : formatMoney(record.suggested);
  switch (record.decision) {
    case 'raised':
      return record.priceBefore === null
        ? 'O Conferente pôs o preço sugerido'
        : 'Subiu para manter a margem';
    case 'kept':
      return 'O preço continua o mesmo';
    case 'store-changed':
      return 'A loja digitou este preço';
    case 'store-kept':
      return `Preço da loja mantido. A margem pede ${suggested ?? 'mais'}`;
    case 'could-drop':
      return `O custo caiu. Dá para baixar até ${suggested ?? 'menos'}`;
    case 'needs-price':
      return suggested === null
        ? 'Falta a loja definir o preço'
        : `Falta a loja definir o preço. Sugestão: ${suggested}`;
  }
}
