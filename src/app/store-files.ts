// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.

/** O que uma nota lançada deixa pronto para gravar nas pastas da loja. */
export interface LaunchOutputs {
  /** Nome comum dos arquivos: "2026-12-29 nota 18342 Atacado Carro Cheio". */
  baseName: string;
  /** Assunto do e-mail: "Nota 18342 de Atacado Carro Cheio, R$ 627,54". */
  subject: string;
  summaryHtml: string;
  summaryText: string;
  /** Nulo quando nenhum preço mudou. */
  labelsHtml: string | null;
}

/**
 * Anotação feita antes de trocar a planilha. Se a luz cair logo depois, é ela que diz o que faltava
 * terminar, sem confundir a nota lançada pela metade com uma nota repetida.
 */
export interface PendingLaunch {
  invoiceKey: string;
  invoiceNumber: number;
  inboxName: string;
  archivePath: string;
  outputs: LaunchOutputs;
}

/** As pastas da loja, do ponto de vista de quem confere. */
export interface StoreFiles {
  /** Nomes dos arquivos prontos na pasta entrada, em ordem. Tudo o que cai ali tem resposta. */
  listInbox(): Promise<string[]>;
  readInvoice(inboxName: string): Promise<Uint8Array>;
  /** Nulo quando a loja ainda não tem planilha. */
  readWorkbook(): Promise<Uint8Array | null>;
  /** Guarda uma cópia da atual e troca o arquivo de uma vez. */
  replaceWorkbook(content: Uint8Array): Promise<void>;
  savePendingLaunch(pending: PendingLaunch): Promise<void>;
  readPendingLaunch(): Promise<PendingLaunch | null>;
  clearPendingLaunch(): Promise<void>;
  saveOutputs(outputs: LaunchOutputs): Promise<void>;
  /** Não reclama se o arquivo já tiver sido guardado antes. */
  archiveInvoice(inboxName: string, archivePath: string): Promise<void>;
  rejectInvoice(inboxName: string, explanation: string): Promise<void>;
}

/** A planilha está aberta no Excel, ou mudou enquanto a nota era conferida. */
export class WorkbookBusyError extends Error {
  override readonly name = 'WorkbookBusyError';
}
