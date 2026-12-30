// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.
import { mkdir, mkdtemp, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { SAMPLE_SETTINGS, SAMPLE_STORE } from '../sample-store/catalog.ts';
import { sampleNotes, type SampleNoteId } from '../sample-store/sample-notes.ts';
import { StoreWorkbook } from '../spreadsheet/store-workbook.ts';
import { NodeStoreFiles } from '../store-folder/node-store-files.ts';
import { processInbox, type InboxEvent } from './process-inbox.ts';
import { WorkbookBusyError, type StoreFiles } from './store-files.ts';

const TODAY = '2026-12-29';
const SETTINGS = SAMPLE_SETTINGS.store;

let root = '';

beforeEach(async () => {
  root = await mkdtemp(join(tmpdir(), 'conferente-'));
  await mkdir(join(root, 'entrada'));
  await writeFile(
    join(root, 'Estoque.xlsx'),
    StoreWorkbook.create(SETTINGS, SAMPLE_STORE).toBytes(TODAY),
  );
});
afterEach(() => rm(root, { recursive: true, force: true }));

async function deliver(...ids: SampleNoteId[]): Promise<void> {
  for (const note of sampleNotes(TODAY).filter(({ id }) => ids.includes(id))) {
    await writeFile(join(root, 'entrada', note.fileName), note.xml);
  }
}

function newFiles(): StoreFiles {
  let copies = 0;
  const timestamp = (): string => `${TODAY} ${String((copies += 1)).padStart(3, '0')}`;
  return new NodeStoreFiles(root, timestamp, { settlingMilliseconds: 0 });
}

async function run(files: StoreFiles = newFiles()): Promise<InboxEvent[]> {
  const events: InboxEvent[] = [];
  await processInbox({
    files,
    settings: SETTINGS,
    today: TODAY,
    onEvent: (event) => events.push(event),
  });
  return events;
}

async function filesIn(folder: string): Promise<string[]> {
  try {
    const entries = await readdir(join(root, folder), { recursive: true, withFileTypes: true });
    return entries
      .filter((entry) => entry.isFile())
      .map((entry) => entry.name)
      .sort();
  } catch {
    return [];
  }
}

async function readStore() {
  const content = new Uint8Array(await readFile(join(root, 'Estoque.xlsx')));
  const { state, bills } = new StoreWorkbook(content, SETTINGS);
  return { ...state, bills };
}

describe('pasta de entrada', () => {
  it('lança a nota e deixa cada coisa no seu lugar', async () => {
    await deliver('groceries');
    const events = await run();
    expect(events.map((event) => event.kind)).toEqual(['launched']);
    expect(await filesIn('entrada')).toEqual([]);
    expect(await filesIn('processadas/2026/12')).toEqual([
      expect.stringMatching(/^2026-12-28 nota 18342 Atacado Carro Cheio \d{44}\.xml$/) as string,
    ]);
    expect(await filesIn('resumos')).toEqual([
      '2026-12-29 nota 18342 Atacado Carro Cheio.html',
      '2026-12-29 nota 18342 Atacado Carro Cheio.txt',
    ]);
    expect(await filesIn('etiquetas')).toHaveLength(1);
    expect(await filesIn('copias')).toHaveLength(1);
    expect((await readStore()).bills).toHaveLength(3);
  });

  it('põe o arquivo recusado em com-problema, com a explicação ao lado', async () => {
    await deliver('groceries', 'repeated', 'other-store');
    await run();
    expect(await filesIn('com-problema')).toEqual([
      '06 a mesma nota outra vez.xml',
      '06 a mesma nota outra vez.xml.txt',
      '07 nota de outra loja.xml',
      '07 nota de outra loja.xml.txt',
    ]);
    const explanation = await readFile(
      join(root, 'com-problema/06 a mesma nota outra vez.xml.txt'),
      'utf8',
    );
    expect(explanation).toContain('Esta nota já entrou');
    expect((await readStore()).launchedInvoices).toHaveLength(1);
  });

  it('responde também o PDF e o arquivo com nome repetido, sem apagar o antigo', async () => {
    for (let time = 0; time < 2; time += 1) {
      await writeFile(join(root, 'entrada', 'nota.pdf'), '%PDF-1.7');
      await run();
    }
    expect(await filesIn('com-problema')).toEqual([
      'nota (2).pdf',
      'nota (2).pdf.txt',
      'nota.pdf',
      'nota.pdf.txt',
    ]);
  });

  it('não toca em download pela metade nem em arquivo oculto', async () => {
    await writeFile(join(root, 'entrada', 'nota.xml.crdownload'), '<nfe');
    await writeFile(join(root, 'entrada', '.DS_Store'), 'x');
    expect(await run()).toEqual([]);
    expect(await filesIn('entrada')).toHaveLength(2);
  });

  it('cria a planilha quando a loja ainda não tem', async () => {
    await rm(join(root, 'Estoque.xlsx'));
    await deliver('groceries');
    await run();
    const { products } = await readStore();
    expect(products.map(({ code }) => code)).toEqual(['1', '2', '3', '4', '5']);
    expect(await filesIn('copias')).toEqual([]);
  });

  it('abre a linha amarela na De-para, e a nota entra depois da resposta da loja', async () => {
    await deliver('unexplained-box');
    await run();
    const box = (await readStore()).links.find((link) => link.invoiceUnit === 'CX');
    expect(box).toMatchObject({ productCode: '14', unitsFromInvoice: null, unitsFromStore: null });

    const path = join(root, 'Estoque.xlsx');
    const workbook = new StoreWorkbook(new Uint8Array(await readFile(path)), SETTINGS);
    await writeFile(path, workbook.toBytes(TODAY));
    await answerPackSize(path, 20);
    await deliver('unexplained-box');
    expect((await run()).map((event) => event.kind)).toEqual(['launched']);
    // 7 que já tinha + 1 caixa de 20.
    expect((await readStore()).products[13]?.quantity).toBe(27 * 10_000);
  });
});

/** Faz o que a loja faria no Excel: escreve na célula amarela da aba De-para. */
async function answerPackSize(path: string, unitsPerPack: number): Promise<void> {
  const { Workbook } = await import('../spreadsheet/ooxml/workbook.ts');
  const { SheetTable } = await import('../spreadsheet/sheet-table.ts');
  const { LINKS } = await import('../spreadsheet/tables.ts');
  const workbook = Workbook.open(new Uint8Array(await readFile(path)));
  const table = new SheetTable(workbook, LINKS);
  const row = table.rows.find((candidate) => table.text(candidate, 'invoiceUnit') === 'CX');
  if (row === undefined) throw new Error('A linha da caixa devia existir.');
  table.update(row, { unitsFromStore: { kind: 'number', decimal: String(unitsPerPack) } });
  await writeFile(path, workbook.toBytes());
}

describe('queda de energia', () => {
  /** Deixa passar um número de gravações e então "apaga a luz": tudo o que vier depois falha. */
  function filesThatStopAfter(steps: number): StoreFiles {
    let remaining = steps;
    const files = newFiles();
    return new Proxy(files, {
      get(target, name: keyof StoreFiles) {
        const method = target[name].bind(target) as (...values: unknown[]) => Promise<unknown>;
        return (...values: unknown[]) => {
          if (remaining === 0) return Promise.reject(new Error('Acabou a luz.'));
          remaining -= 1;
          return method(...values);
        };
      },
    });
  }

  it('em qualquer passo, basta abrir de novo: o resultado é o mesmo de um dia sem queda', async () => {
    await deliver('groceries', 'unexplained-box');
    await run();
    const expected = {
      store: await readStore(),
      archived: await filesIn('processadas'),
      summaries: await filesIn('resumos'),
      labels: await filesIn('etiquetas'),
      problems: await filesIn('com-problema'),
    };

    let interruptions = 0;
    for (let steps = 0; ; steps += 1) {
      await rm(root, { recursive: true, force: true });
      await mkdir(join(root, 'entrada'), { recursive: true });
      const workbook = StoreWorkbook.create(SETTINGS, SAMPLE_STORE);
      await writeFile(join(root, 'Estoque.xlsx'), workbook.toBytes(TODAY));
      await deliver('groceries', 'unexplained-box');

      const hasFinished = await run(filesThatStopAfter(steps)).then(
        () => true,
        () => false,
      );
      if (hasFinished) break;
      interruptions += 1;
      // Lixo de uma gravação cortada no meio não pode atrapalhar.
      await writeFile(join(root, 'Estoque.xlsx.novo'), 'pedaço de arquivo');
      await run();

      expect({
        store: await readStore(),
        archived: await filesIn('processadas'),
        summaries: await filesIn('resumos'),
        labels: await filesIn('etiquetas'),
        problems: await filesIn('com-problema'),
      }).toEqual(expected);
      expect(await filesIn('entrada'), `queda no passo ${steps}`).toEqual([]);
    }
    expect(interruptions).toBeGreaterThan(10);
  });
});

describe('planilha aberta', () => {
  it('não mexe em nada e guarda a nota para depois', async () => {
    await deliver('groceries');
    await writeFile(join(root, '~$Estoque.xlsx'), 'aberta por Zé');
    if (process.platform !== 'win32') {
      await expect(run()).rejects.toThrow(WorkbookBusyError);
      expect(await filesIn('entrada')).toHaveLength(1);
      expect((await readStore()).launchedInvoices).toEqual([]);
    }
    await rm(join(root, '~$Estoque.xlsx'));
    expect((await run()).map((event) => event.kind)).toEqual(['launched']);
  });

  it('recomeça quando a loja salva a planilha no meio da conferência', async () => {
    await deliver('groceries');
    const files = newFiles();
    const interrupted = new Proxy(files, {
      get(target, name: keyof StoreFiles) {
        const method = target[name].bind(target) as (...values: unknown[]) => Promise<unknown>;
        if (name !== 'savePendingLaunch') return method;
        return async (...values: unknown[]) => {
          await method(...values);
          const path = join(root, 'Estoque.xlsx');
          const store = StoreWorkbook.create(SETTINGS, {
            ...SAMPLE_STORE,
            products: SAMPLE_STORE.products.slice(0, 3),
          });
          await writeFile(path, store.toBytes(TODAY));
        };
      },
    });
    await expect(run(interrupted)).rejects.toThrow(WorkbookBusyError);
    expect((await readStore()).products).toHaveLength(3);
    await run();
    expect((await readStore()).launchedInvoices).toHaveLength(1);
    expect(await filesIn('com-problema')).toEqual([]);
  });
});
