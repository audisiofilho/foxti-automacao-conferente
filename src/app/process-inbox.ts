// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.
import type { IsoDate } from '../domain/calendar.ts';
import type { Receipt } from '../domain/receipt.ts';
import type { StoreSettings } from '../domain/settings.ts';
import { explainProblem, explainUnexpected } from '../messages/explain-problem.ts';
import { explanationToText, type Explanation } from '../messages/explanation.ts';
import { formatMoney } from '../messages/formatting.ts';
import { labelsToHtml } from '../reports/labels-html.ts';
import { summarizeForOwner } from '../reports/owner-summary.ts';
import { summaryToHtml } from '../reports/summary-html.ts';
import { summaryToText } from '../reports/summary-text.ts';
import { StoreWorkbook } from '../spreadsheet/store-workbook.ts';
import { WorkbookProblemError } from '../spreadsheet/workbook-problem.ts';
import { archivePath, outputBaseName } from './archive-names.ts';
import { conferNote, type Conference } from './confer-note.ts';
import type { LaunchOutputs, PendingLaunch, StoreFiles } from './store-files.ts';

export type InboxEvent =
  | { kind: 'launched'; fileName: string; receipt: Receipt; outputs: LaunchOutputs }
  | { kind: 'stopped'; fileName: string; explanation: Explanation }
  /** Uma nota que a queda de energia tinha deixado pela metade foi terminada. */
  | { kind: 'finished-pending'; invoiceNumber: number };

export interface InboxContext {
  files: StoreFiles;
  settings: StoreSettings;
  today: IsoDate;
  onEvent: (event: InboxEvent) => void;
}

/**
 * Confere tudo o que está na pasta entrada, uma nota por vez. A planilha é lida de novo antes de
 * cada uma, porque a loja pode ter mudado alguma coisa no meio.
 */
export async function processInbox(context: InboxContext): Promise<void> {
  await finishPendingLaunch(context);
  for (const fileName of await context.files.listInbox()) await processNote(fileName, context);
}

async function processNote(fileName: string, context: InboxContext): Promise<void> {
  const { files, settings, today, onEvent } = context;
  const content = await files.readInvoice(fileName);
  const workbook = await openWorkbook(context);
  const reject = async (explanation: Explanation): Promise<void> => {
    await files.rejectInvoice(fileName, explanationToText(explanation));
    onEvent({ kind: 'stopped', fileName, explanation });
  };

  let conference: Conference;
  try {
    conference = conferNote(content, workbook.state, settings, today);
  } catch (error) {
    if (error instanceof WorkbookProblemError) throw error;
    await reject(explainUnexpected(error));
    return;
  }
  if (conference.status === 'stopped') {
    if (conference.links) {
      workbook.askForPackSizes(conference.links);
      await files.replaceWorkbook(workbook.toBytes(today));
    }
    await reject(explainProblem(conference.problem));
    return;
  }

  const { receipt } = conference;
  const pending: PendingLaunch = {
    invoiceKey: receipt.invoice.key,
    invoiceNumber: receipt.invoice.number,
    inboxName: fileName,
    archivePath: archivePath(receipt.invoice),
    outputs: writeOutputs(receipt, settings),
  };
  workbook.launch(receipt, pending.archivePath);
  await files.savePendingLaunch(pending);
  await files.replaceWorkbook(workbook.toBytes(today));
  await finishLaunch(pending, files);
  onEvent({ kind: 'launched', fileName, receipt, outputs: pending.outputs });
}

/** Daqui para a frente a nota já está na planilha. Repetir estes passos não muda o resultado. */
async function finishLaunch(pending: PendingLaunch, files: StoreFiles): Promise<void> {
  await files.saveOutputs(pending.outputs);
  await files.archiveInvoice(pending.inboxName, pending.archivePath);
  await files.clearPendingLaunch();
}

async function finishPendingLaunch(context: InboxContext): Promise<void> {
  const { files, onEvent } = context;
  const pending = await files.readPendingLaunch();
  if (!pending) return;
  const { launchedInvoices } = (await openWorkbook(context)).state;
  if (launchedInvoices.some(({ key }) => key === pending.invoiceKey)) {
    await finishLaunch(pending, files);
    onEvent({ kind: 'finished-pending', invoiceNumber: pending.invoiceNumber });
  } else {
    // A luz caiu antes da troca: a planilha não mudou e a nota ainda está na entrada.
    await files.clearPendingLaunch();
  }
}

async function openWorkbook({ files, settings }: InboxContext): Promise<StoreWorkbook> {
  const content = await files.readWorkbook();
  return content ? new StoreWorkbook(content, settings) : StoreWorkbook.create(settings);
}

function writeOutputs(receipt: Receipt, settings: StoreSettings): LaunchOutputs {
  const summary = summarizeForOwner(receipt);
  return {
    baseName: outputBaseName(receipt.invoice, receipt.receivedOn),
    subject: `Nota ${summary.invoiceNumber} de ${summary.supplier}, ${formatMoney(summary.total)}`,
    summaryHtml: summaryToHtml(summary, settings.storeName),
    summaryText: summaryToText(summary),
    labelsHtml:
      receipt.labels.length === 0 ? null : labelsToHtml(receipt.labels, receipt.receivedOn),
  };
}
