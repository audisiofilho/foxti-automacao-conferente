// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.

export type ItemEntry = 'purchase' | 'bonus' | 'other';

/** Três últimos algarismos dos CFOP de venda em que a mercadoria vem junto com a nota. */
const PURCHASE_ENDINGS = new Set([
  '101', // venda de produção própria
  '102', // venda de mercadoria de terceiros
  '103', // venda fora do estabelecimento, como a do caminhão de pronta entrega
  '104',
  '105', // venda de mercadoria que não passa pelo depósito do fornecedor
  '106',
  '109', // venda para a Zona Franca de Manaus e áreas de livre comércio
  '110',
  '116', // entrega de compra feita antes para entrega futura
  '117',
  '401', // venda com ICMS por substituição tributária
  '402',
  '403',
  '405',
  '652', // combustível e lubrificante para revenda
  '655',
]);

const BONUS_ENDING = '910';

export function classifyEntry(cfop: string): ItemEntry {
  const ending = cfop.slice(1);
  if (PURCHASE_ENDINGS.has(ending)) return 'purchase';
  return ending === BONUS_ENDING ? 'bonus' : 'other';
}
