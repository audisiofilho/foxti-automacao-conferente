// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.
import { spawn } from 'node:child_process';
import { access, mkdir, readdir, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { setTimeout as wait } from 'node:timers/promises';
import { processInbox } from '../app/process-inbox.ts';
import { WorkbookBusyError } from '../app/store-files.ts';
import { describeMailError } from '../mail/describe-mail-error.ts';
import { explainWorkbookProblem } from '../messages/explain-workbook.ts';
import { plural } from '../messages/formatting.ts';
import { SAMPLE_SETTINGS, SAMPLE_SETTINGS_TEXT, SAMPLE_STORE } from '../sample-store/catalog.ts';
import { sampleNotes } from '../sample-store/sample-notes.ts';
import { StoreWorkbook } from '../spreadsheet/store-workbook.ts';
import { WorkbookProblemError } from '../spreadsheet/workbook-problem.ts';
import { STORE_FOLDERS, WORKBOOK_NAME } from '../store-folder/node-store-files.ts';
import { today } from '../app/clock.ts';
import type { ConsoleReport } from './console-report.ts';
import { lockStore } from './instance-lock.ts';
import { createFolders, openStore, SETTINGS_NAME, type OpenStore } from './store.ts';

const RETRY_MILLISECONDS = 5_000;
const LONGEST_WAIT_MILLISECONDS = 10 * 60_000;
const SAMPLE_MARK = 'loja-de-exemplo.txt';

const WORKBOOK_OPEN =
  'A planilha está aberta. Salve e feche para eu continuar. As notas esperam na pasta entrada.';

type Round = 'finished' | 'workbook-busy' | 'workbook-problem';

/** Confere o que há na pasta e termina. Se a planilha estiver aberta, espera um pouco por ela. */
export async function confer(folder: string, report: ConsoleReport): Promise<void> {
  const store = await startStore(folder, report);
  const givesUpAt = Date.now() + LONGEST_WAIT_MILLISECONDS;
  let round = await runRound(store, report);
  while (round === 'workbook-busy' && Date.now() < givesUpAt) {
    await wait(RETRY_MILLISECONDS);
    round = await runRound(store, report);
  }
  report.totals();
  report.line(`Planilha: ${join(folder, WORKBOOK_NAME)}`);
  if (round !== 'finished') process.exitCode = 1;
}

/** Fica de olho na pasta até alguém fechar a janela. */
export async function watch(folder: string, report: ConsoleReport): Promise<void> {
  const store = await startStore(folder, report);
  report.line('De olho na pasta entrada. Pode deixar esta janela aberta.');
  report.line('Para parar, feche a janela ou aperte Ctrl+C.\n');
  for (;;) {
    await runRound(store, report);
    await wait(store.settings.watchIntervalSeconds * 1000);
  }
}

/** Monta uma loja de teste com notas na entrada. Nunca por cima de uma loja de verdade. */
export async function createSample(folder: string, report: ConsoleReport): Promise<void> {
  const mark = join(folder, STORE_FOLDERS.state, SAMPLE_MARK);
  if ((await isInUse(folder)) && !(await exists(mark))) {
    report.line(`Já existe uma loja em ${folder}, e não mexi nela.`);
    report.line('Para montar o exemplo em outra pasta: npm run exemplo -- --loja=loja-exemplo');
    process.exitCode = 1;
    return;
  }
  await rm(folder, { recursive: true, force: true });
  await mkdir(folder, { recursive: true });
  await createFolders(folder);
  await writeFile(mark, 'Pasta criada por "npm run exemplo". Pode ser apagada.\n');
  await writeFile(join(folder, SETTINGS_NAME), SAMPLE_SETTINGS_TEXT);
  const workbook = StoreWorkbook.create(SAMPLE_SETTINGS.store, SAMPLE_STORE);
  await writeFile(join(folder, WORKBOOK_NAME), workbook.toBytes(today()));
  const notes = sampleNotes(today());
  for (const { fileName, xml } of notes) {
    await writeFile(join(folder, STORE_FOLDERS.inbox, fileName), xml);
  }
  report.heading(SAMPLE_SETTINGS.store.storeName, folder);
  report.line(`Loja de exemplo pronta, com ${notes.length} arquivos na pasta entrada.`);
  report.line('Agora rode: npm run conferir');
}

/** Abre a pasta da loja no Explorador de Arquivos, no Finder ou no gerenciador do Linux. */
export function openFolder(folder: string): void {
  const program =
    process.platform === 'win32' ? 'explorer' : process.platform === 'darwin' ? 'open' : 'xdg-open';
  spawn(program, [folder], { detached: true, stdio: 'ignore' }).unref();
}

async function startStore(folder: string, report: ConsoleReport): Promise<OpenStore> {
  const store = await openStore(folder);
  lockStore(folder);
  report.heading(store.settings.store.storeName, folder);
  return store;
}

/** Uma volta completa: busca as notas no e-mail, confere a pasta e manda os resumos. */
async function runRound(store: OpenStore, report: ConsoleReport): Promise<Round> {
  const { mail, files } = store;
  if (mail) {
    await tryMail(report, async () => {
      const count = await mail.receive((name, content) => files.addToInbox(name, content));
      return count === 0 ? null : `${plural(count, 'nota chegou', 'notas chegaram')} por e-mail.`;
    });
  }
  const round = await conferInbox(store, report);
  if (mail) {
    await tryMail(report, async () => {
      const count = await mail.send();
      return count === 0 ? null : `${plural(count, 'resumo saiu', 'resumos saíram')} por e-mail.`;
    });
  }
  return round;
}

/** O e-mail é um extra: se ele falhar, as notas da pasta seguem. */
async function tryMail(report: ConsoleReport, step: () => Promise<string | null>): Promise<void> {
  try {
    const news = await step();
    if (news !== null) report.line(`${news}\n`);
  } catch (error) {
    report.warnOnce(describeMailError(error));
  }
}

async function conferInbox(store: OpenStore, report: ConsoleReport): Promise<Round> {
  try {
    await processInbox({
      files: store.files,
      settings: store.settings.store,
      today: today(),
      onEvent: (event) => {
        report.event(event);
      },
    });
    return 'finished';
  } catch (error) {
    if (error instanceof WorkbookBusyError) {
      report.warnOnce(WORKBOOK_OPEN);
      return 'workbook-busy';
    }
    if (error instanceof WorkbookProblemError) {
      report.explain(explainWorkbookProblem(error.problem));
      return 'workbook-problem';
    }
    throw error;
  }
}

async function isInUse(folder: string): Promise<boolean> {
  try {
    return (await readdir(folder)).length > 0;
  } catch {
    return false;
  }
}

async function exists(path: string): Promise<boolean> {
  try {
    await access(path);
    return true;
  } catch {
    return false;
  }
}
