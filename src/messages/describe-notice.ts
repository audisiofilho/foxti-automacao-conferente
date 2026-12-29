// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.
import { formatDate } from '../domain/calendar.ts';
import type { Notice } from '../domain/receipt.ts';
import { formatMoney, formatQuantity, formatRate } from './formatting.ts';

/** Algo que só o dono resolve: sobre o que é e o que decidir. */
export interface Decision {
  subject: string;
  text: string;
}

/** Transforma o aviso em um pedido de decisão. Aviso que é só notícia devolve null. */
export function describeDecision(notice: Notice): Decision | null {
  switch (notice.kind) {
    case 'new-product': {
      const similar =
        notice.similar === null
          ? ''
          : ` Parece com "${notice.similar}". Se for o mesmo, junte os dois na aba De-para.`;
      return {
        subject: notice.name,
        text: `Produto novo, sem preço. ${suggestion(notice.suggested)}${similar}`,
      };
    }
    case 'without-price':
      return { subject: notice.name, text: `Continua sem preço. ${suggestion(notice.suggested)}` };
    case 'store-price-kept':
      return {
        subject: notice.name,
        text: `O custo subiu e a margem caiu para ${formatRate(notice.margin)}. Seu preço é ${formatMoney(notice.price)}. Para voltar à margem, seria ${formatMoney(notice.suggested)}.`,
      };
    case 'price-could-drop':
      return {
        subject: notice.name,
        text: `O custo caiu. Dá para baixar de ${formatMoney(notice.price)} para ${formatMoney(notice.suggested)}.`,
      };
    case 'sold-by-package': {
      const hint = notice.guess === null ? '' : ` Pela descrição, parecem vir ${notice.guess}.`;
      return {
        subject: notice.name,
        text: `Entrou em ${notice.unit}, porque a nota não diz quantas unidades vêm.${hint} Se você vende solto, acerte a unidade no Estoque.`,
      };
    }
    case 'pack-size-changed':
      return {
        subject: notice.name,
        text: `A embalagem mudou: cada ${notice.unit} vinha com ${formatQuantity(notice.before)} e agora vem com ${formatQuantity(notice.after)}.`,
      };
    case 'barcode-conflict':
      return {
        subject: notice.name,
        text: `O código de barras é deste produto, mas a aba De-para aponta para o código ${notice.linkedCode}. Fiquei com o código de barras.`,
      };
    case 'items-mismatch':
      return {
        subject: 'Soma dos itens',
        text: `Os itens somam ${formatMoney(notice.found)}, e a nota diz ${formatMoney(notice.stated)}. Confira com o fornecedor.`,
      };
    case 'installments-mismatch':
      return {
        subject: 'Soma das parcelas',
        text: `As parcelas somam ${formatMoney(notice.found)}, e a cobrança é de ${formatMoney(notice.stated)}. Confira os boletos.`,
      };
    case 'no-installments':
      return {
        subject: 'Pagamento',
        text: `A nota não traz parcelas. São ${formatMoney(notice.amount)}: se ficou algo a pagar, anote na aba Contas a pagar.`,
      };
    case 'expired':
      return {
        subject: notice.name,
        text: `O lote ${notice.lot} chegou vencido em ${formatDate(notice.expiresOn)}. Não ponha à venda e fale com o fornecedor.`,
      };
    case 'cost-increase':
    case 'expires-soon':
      return null;
  }
}

function suggestion(suggested: Parameters<typeof formatMoney>[0] | null): string {
  return suggested === null
    ? 'Defina o preço na aba Estoque.'
    : `Sugestão: ${formatMoney(suggested)}.`;
}
