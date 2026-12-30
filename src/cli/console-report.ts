// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.
import { styleText } from 'node:util';
import type { InboxEvent } from '../app/process-inbox.ts';
import { amountDue, supplierName } from '../domain/invoice.ts';
import type { Explanation } from '../messages/explanation.ts';
import { formatMoney, plural } from '../messages/formatting.ts';
import { summarizeForOwner } from '../reports/owner-summary.ts';

const STATUS_WIDTH = 9;
const INDENT = ' '.repeat(STATUS_WIDTH);

/** O que aparece na janela preta. Quem lê é o dono da loja, não um programador. */
export class ConsoleReport {
  readonly #print: (text: string) => void;
  #launched = 0;
  #stopped = 0;
  readonly #warnings = new Set<string>();

  constructor(print: (text: string) => void = (text) => process.stdout.write(`${text}\n`)) {
    this.#print = print;
  }

  heading(storeName: string, folder: string): void {
    this.#print(`\n${styleText('bold', 'Conferente')}  ${storeName}\n${folder}\n`);
  }

  line(text: string): void {
    this.#print(text);
  }

  event(event: InboxEvent): void {
    this.#warnings.clear();
    switch (event.kind) {
      case 'launched':
        this.#launched += 1;
        this.#reportLaunch(event);
        break;
      case 'stopped':
        this.#stopped += 1;
        this.#block('red', 'PAROU', event.fileName, [
          event.explanation.title,
          ...event.explanation.reason.split('\n'),
          event.explanation.action,
        ]);
        break;
      case 'finished-pending':
        this.line(`A nota ${event.invoiceNumber} tinha ficado pela metade. Terminei agora.\n`);
        break;
    }
  }

  /** Repete um aviso só depois que outra nota passou, para o vigia não encher a tela. */
  warnOnce(text: string): void {
    if (this.#warnings.has(text)) return;
    this.#warnings.add(text);
    this.#print(`${styleText('yellow', text)}\n`);
  }

  explain({ title, reason, action }: Explanation): void {
    this.warnOnce(`${title}\n${reason}\n${action}`);
  }

  totals(): void {
    if (this.#launched + this.#stopped === 0) {
      this.line('A pasta entrada está vazia. Ponha nela o XML da nota e rode de novo.');
      return;
    }
    const launched = plural(this.#launched, 'nota entrou', 'notas entraram');
    const stopped = plural(this.#stopped, 'arquivo parou', 'arquivos pararam');
    this.line(`${launched} e ${stopped}.`);
  }

  #reportLaunch({ fileName, receipt, outputs }: Extract<InboxEvent, { kind: 'launched' }>): void {
    const { invoice } = receipt;
    const { headline, decisions } = summarizeForOwner(receipt);
    this.#block('green', 'ENTROU', fileName, [
      `Nota ${invoice.number} de ${supplierName(invoice.issuer)}, ${formatMoney(amountDue(invoice.totals))}`,
      headline,
      ...decisions.map(({ subject, text }) => `Precisa de você: ${subject}. ${text}`),
      ...(outputs.labelsHtml === null
        ? []
        : [
            `Há ${plural(receipt.labels.length, 'etiqueta nova', 'etiquetas novas')} para imprimir.`,
          ]),
    ]);
  }

  #block(color: 'red' | 'green', status: string, fileName: string, lines: readonly string[]): void {
    this.#print(styleText(['bold', color], status.padEnd(STATUS_WIDTH)) + fileName);
    for (const line of lines) this.#print(INDENT + line);
    this.#print('');
  }
}
