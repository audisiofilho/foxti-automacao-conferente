// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.
import { formatDate } from '../domain/calendar.ts';
import { formatCnpj } from '../domain/cnpj.ts';
import type { FileDamage, InvoiceProblem, OtherDocument, PendingItem } from '../domain/problems.ts';
import type { Explanation } from './explanation.ts';
import { formatCost } from './formatting.ts';

const ASK_AGAIN = 'Baixe o XML de novo, ou peça ao fornecedor, e ponha na pasta entrada.';

/** Erro que ninguém previu. A nota sai da fila, para não travar as outras. */
export function explainUnexpected(error: unknown): Explanation {
  const detail = error instanceof Error ? error.message : String(error);
  return {
    title: 'Não consegui conferir este arquivo',
    reason: `Aconteceu um erro que o Conferente não conhece: ${detail}`,
    action: 'A planilha não mudou. Guarde este arquivo e mostre a quem cuida do sistema.',
  };
}

/** Explica por que o arquivo não entrou no estoque, para quem está com a mercadoria na porta. */
export function explainProblem(problem: InvoiceProblem): Explanation {
  switch (problem.kind) {
    case 'damaged-file':
      return explainDamage(problem.damage, problem.line);
    case 'file-too-large':
      return {
        title: 'Arquivo grande demais',
        reason: `O arquivo tem ${Math.round(problem.megabytes)} MB. Uma nota com centenas de itens não passa de ${problem.limitInMegabytes} MB.`,
        action: 'Confira se é mesmo o XML da nota. Se for, fale com quem cuida do sistema.',
      };
    case 'unsafe-xml':
      return {
        title: 'Arquivo suspeito',
        reason: 'Este XML tenta chamar outro arquivo ou site, coisa que nota fiscal nunca faz.',
        action: 'Apague o arquivo e confirme com o fornecedor se foi ele que mandou.',
      };
    case 'bad-field':
      return {
        title: 'Falta um dado na nota',
        reason: `O campo "${problem.field}" está vazio ou tem um valor que não dá para ler.`,
        action: ASK_AGAIN,
      };
    case 'other-document':
      return OTHER_DOCUMENTS[problem.document];
    case 'cancellation':
      return explainCancellation(problem);
    case 'invalid-key':
      return {
        title: 'A chave de acesso não fecha',
        reason:
          'O último algarismo da chave confere os outros, e aqui ele não bate. O arquivo foi alterado ou digitado errado.',
        action: ASK_AGAIN,
      };
    case 'key-mismatch':
      return {
        title: 'A chave é de outra nota',
        reason:
          'O número, a série ou o CNPJ de dentro do arquivo não são os que a chave de acesso diz.',
        action: 'Não lance. Peça ao fornecedor o XML original, como a SEFAZ autorizou.',
      };
    case 'not-authorized':
      return {
        title: 'Falta a autorização da SEFAZ',
        reason:
          'Este XML não traz o protocolo que prova que a nota foi autorizada. Pode ser um rascunho do sistema do fornecedor.',
        action: 'Peça o XML autorizado. O nome dele costuma terminar em "procNFe".',
      };
    case 'denied':
      return {
        title: 'A SEFAZ não autorizou esta nota',
        reason: `A resposta foi "${problem.reason}" (código ${problem.status}).`,
        action: 'Fale com o fornecedor antes de receber a mercadoria.',
      };
    case 'test-invoice':
      return {
        title: 'Nota de teste',
        reason: 'Ela foi emitida no ambiente de teste da SEFAZ e não tem valor fiscal.',
        action:
          'Peça a nota de verdade. Se você está só experimentando, escreva "aceitar notas de teste = sim" no conferente.ini.',
      };
    case 'other-store':
      return explainOtherStore(problem);
    case 'already-launched': {
      const { number, supplier, launchedOn } = problem.launched;
      return {
        title: 'Esta nota já entrou',
        reason: `A nota ${number} de ${supplier} foi lançada em ${formatDate(launchedOn)}. Nada foi somado de novo.`,
        action: 'Pode apagar este arquivo.',
      };
    }
    case 'needs-review':
      return NOT_A_SALE[problem.purpose];
    case 'issuer-entry':
      return {
        title: 'Nota de entrada do fornecedor',
        reason: 'Nesta nota, quem recebe a mercadoria é o próprio fornecedor, não a loja.',
        action: 'Mostre ao contador. Se a mercadoria ficou na loja, peça a nota de venda.',
      };
    case 'not-a-purchase':
      return {
        title: 'Esta nota não é de compra',
        reason: `A operação é "${problem.operation}" (CFOP ${problem.cfops.join(', ')}). Só entra sozinha no estoque a nota de compra ou de bonificação.`,
        action: 'Se a mercadoria é para vender, some a quantidade à mão na aba Estoque.',
      };
    case 'missing-conversion':
      return explainMissingConversion(problem.items);
  }
}

function explainDamage(damage: FileDamage, line: number | null): Explanation {
  switch (damage) {
    case 'empty':
      return {
        title: 'Arquivo vazio',
        reason: 'Não há nada dentro do arquivo. O download deve ter parado no começo.',
        action: ASK_AGAIN,
      };
    case 'pdf':
      return {
        title: 'Isto é o PDF, não o XML',
        reason: 'O PDF é só o desenho da nota. Os dados que o Conferente lê estão no XML.',
        action: 'Peça o arquivo XML ao fornecedor. Ele costuma vir no mesmo e-mail do PDF.',
      };
    case 'zip':
      return {
        title: 'Arquivo compactado',
        reason: 'As notas estão dentro de um zip, e o Conferente não abre zip.',
        action: 'Clique no arquivo com o botão direito, extraia e ponha os XML na pasta entrada.',
      };
    case 'not-xml':
      return {
        title: 'Este arquivo não é uma nota',
        reason: 'O conteúdo não é XML, o formato em que a nota fiscal é gravada.',
        action: ASK_AGAIN,
      };
    case 'broken':
      return {
        title: 'Arquivo cortado',
        reason:
          line === null
            ? 'O arquivo para no meio. O download deve ter caído antes do fim.'
            : `O arquivo para de fazer sentido na linha ${line}. O download deve ter caído no meio.`,
        action: ASK_AGAIN,
      };
  }
}

const KEEP_FOR_ACCOUNTANT = 'Guarde para o contador. No estoque entra o XML da nota do fornecedor.';

const OTHER_DOCUMENTS: Readonly<Record<OtherDocument, Explanation>> = {
  freight: {
    title: 'Isto é o CT-e, o documento do frete',
    reason: 'Ele é da transportadora e fala do transporte, não da mercadoria.',
    action: KEEP_FOR_ACCOUNTANT,
  },
  service: {
    title: 'Isto é uma nota de serviço',
    reason: 'A NFS-e cobra um serviço e não traz mercadoria para o estoque.',
    action: 'Guarde para o contador e anote a conta na aba Contas a pagar, se houver.',
  },
  consumer: {
    title: 'Isto é um cupom de consumidor (NFC-e)',
    reason: 'É a nota de quem compra no balcão. Ela não serve de entrada para revenda.',
    action: 'Peça ao vendedor a nota fiscal modelo 55, no CNPJ da loja.',
  },
  manifest: {
    title: 'Isto é o MDF-e, o documento da viagem',
    reason: 'Ele lista as notas que estavam no caminhão, sem os itens.',
    action: KEEP_FOR_ACCOUNTANT,
  },
  summary: {
    title: 'Isto é só o resumo da nota',
    reason: 'O resumo tem o valor e o fornecedor, mas não os itens.',
    action: 'Baixe o XML completo da nota e ponha na pasta entrada.',
  },
  event: {
    title: 'Isto é um aviso sobre uma nota, não a nota',
    reason: 'Pode ser carta de correção ou manifestação. Ele não traz mercadoria.',
    action: KEEP_FOR_ACCOUNTANT,
  },
  unknown: {
    title: 'Este XML não é uma nota fiscal',
    reason: 'O arquivo está inteiro, mas não tem a estrutura de uma NF-e.',
    action: ASK_AGAIN,
  },
};

type OtherPurpose = Extract<InvoiceProblem, { kind: 'needs-review' }>['purpose'];

const NOT_A_SALE: Readonly<Record<OtherPurpose, Explanation>> = {
  return: {
    title: 'Nota de devolução',
    reason: 'Ela desfaz outra nota. Somar no estoque seria contar a mercadoria ao contrário.',
    action: 'Confira o que voltou e acerte a quantidade na aba Estoque.',
  },
  complementary: {
    title: 'Nota complementar',
    reason: 'Ela corrige o valor ou o imposto de outra nota e não traz mercadoria.',
    action: 'Mostre ao contador. Se mudou o que você paga, acerte a aba Contas a pagar.',
  },
  adjustment: {
    title: 'Nota de ajuste',
    reason: 'Ela serve só para acertar imposto e não traz mercadoria.',
    action: 'Guarde para o contador.',
  },
  creditNote: {
    title: 'Nota de crédito',
    reason: 'Ela diminui o que foi cobrado em outra nota e não traz mercadoria.',
    action: 'Mostre ao contador e acerte a aba Contas a pagar.',
  },
  debitNote: {
    title: 'Nota de débito',
    reason: 'Ela cobra algo a mais de outra nota, como multa ou juros, e não traz mercadoria.',
    action: 'Mostre ao contador e acerte a aba Contas a pagar.',
  },
};

function explainCancellation({
  invoiceNumber,
  launched,
}: Extract<InvoiceProblem, { kind: 'cancellation' }>): Explanation {
  const title = `O fornecedor cancelou a nota ${invoiceNumber}`;
  return launched
    ? {
        title,
        reason: `Ela já entrou no estoque em ${formatDate(launched.launchedOn)}.`,
        action:
          'Se a mercadoria voltou, tire a quantidade na aba Estoque e as parcelas na aba Contas a pagar. Se ficou, peça a nota nova.',
      }
    : {
        title,
        reason: 'Ela não tinha entrado no estoque, então não há nada para desfazer.',
        action: 'Se a mercadoria chegou, peça a nota nova ao fornecedor.',
      };
}

function explainOtherStore({
  recipientName,
  recipientTaxId,
  isSameCompany,
}: Extract<InvoiceProblem, { kind: 'other-store' }>): Explanation {
  const taxId = `o CNPJ ${formatCnpj(recipientTaxId)}`;
  const recipient =
    recipientName === '' ? taxId : `${recipientName}, CNPJ ${formatCnpj(recipientTaxId)}`;
  return isSameCompany
    ? {
        title: 'Esta nota é de outra filial',
        reason: `Ela foi emitida para ${recipient}. É da mesma empresa, mas de outro endereço.`,
        action: 'Leve o arquivo para o Conferente da filial certa.',
      }
    : {
        title: 'Esta nota é de outra loja',
        reason: `Ela foi emitida para ${recipient}.`,
        action: 'Confira a mercadoria com o entregador antes de assinar o canhoto.',
      };
}

function explainMissingConversion(items: readonly PendingItem[]): Explanation {
  return {
    title: 'Falta dizer quantas unidades vêm na embalagem',
    reason: items.map(describePendingItem).join('\n'),
    action:
      'Abra a planilha na aba De-para, escreva a quantidade na célula amarela, salve e feche. Depois ponha este XML de volta na pasta entrada.',
  };
}

function describePendingItem(item: PendingItem): string {
  const { suspiciousCost, guess } = item;
  if (suspiciousCost) {
    return `${item.description}: o custo da unidade iria de ${formatCost(suspiciousCost.before)} para ${formatCost(suspiciousCost.after)}. Parece caixa lançada como unidade.`;
  }
  const hint = guess === null ? '' : ` Pela descrição, parecem ser ${guess}.`;
  return `${item.description}: a nota vende em ${item.invoiceUnit} e a loja controla em ${item.stockUnit}.${hint}`;
}
