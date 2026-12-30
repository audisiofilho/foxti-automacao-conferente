// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.
import { join } from 'node:path';
import { EmailQueue } from './email-queue.ts';
import { readMailPassword } from './mail-password.ts';
import type { MailCredentials, MailSettings } from './mail-settings.ts';
import { MessageHistory } from './message-history.ts';

const SECRETS_NAME = '.env';
const HISTORY_NAME = 'emails-lidos.json';
const QUEUE_NAME = 'resumos-para-enviar';
const MILLISECONDS_IN_MINUTE = 60_000;

interface MailRoutineOptions {
  settings: MailSettings;
  storeFolder: string;
  stateFolder: string;
  now?: () => number;
}

/** Cuida das duas pontas do e-mail: busca as notas de tempos em tempos e esvazia a fila de resumos. */
export class MailRoutine {
  /** Onde entra o resumo que vai para o dono. Nulo se a loja não manda e-mail. */
  readonly queue: EmailQueue | null;
  readonly #settings: MailSettings;
  readonly #credentials: MailCredentials;
  readonly #history: MessageHistory;
  readonly #now: () => number;
  #nextLook = 0;

  private constructor(
    { settings, stateFolder, now = Date.now }: MailRoutineOptions,
    credentials: MailCredentials,
    history: MessageHistory,
  ) {
    this.queue = settings.outgoing && new EmailQueue(join(stateFolder, QUEUE_NAME));
    this.#settings = settings;
    this.#credentials = credentials;
    this.#history = history;
    this.#now = now;
  }

  static async open(options: MailRoutineOptions): Promise<MailRoutine> {
    const { settings, storeFolder, stateFolder } = options;
    const password = await readMailPassword(join(storeFolder, SECRETS_NAME));
    const history = await MessageHistory.open(join(stateFolder, HISTORY_NAME));
    return new MailRoutine(options, { user: settings.user, password }, history);
  }

  /** Baixa os XML novos e diz quantos. Não faz nada se ainda não deu a hora de olhar de novo. */
  async receive(save: (fileName: string, content: Uint8Array) => Promise<void>): Promise<number> {
    const { incoming } = this.#settings;
    if (!incoming || this.#now() < this.#nextLook) return 0;
    this.#nextLook = this.#now() + incoming.intervalMinutes * MILLISECONDS_IN_MINUTE;
    // Só quem usa e-mail espera a biblioteca carregar.
    const { downloadInvoices } = await import('./download-invoices.ts');
    return downloadInvoices(incoming, this.#credentials, this.#history, save);
  }

  /** Manda os resumos da fila e diz quantos foram. */
  async send(): Promise<number> {
    const { outgoing } = this.#settings;
    if (!outgoing || !this.queue) return 0;
    const { sendSummary } = await import('./send-summary.ts');
    return this.queue.sendAll((email, name) =>
      sendSummary(outgoing, this.#credentials, email, name),
    );
  }
}
