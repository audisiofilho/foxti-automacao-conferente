// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.
import { conferNote, type Conference } from '../../../src/app/confer-note.ts';
import type { Bill } from '../../../src/domain/bills.ts';
import type { IsoDate } from '../../../src/domain/calendar.ts';
import type { Invoice } from '../../../src/domain/invoice.ts';
import type { StoreState } from '../../../src/domain/product.ts';
import type { StoreSettings } from '../../../src/domain/settings.ts';
import { SAMPLE_SETTINGS, SAMPLE_STORE } from '../../../src/sample-store/catalog.ts';
import { StoreWorkbook } from '../../../src/spreadsheet/store-workbook.ts';

const SETTINGS = SAMPLE_SETTINGS.store;

/** A loja da demonstração: a planilha de verdade, na memória, e o que ela diz agora. */
export interface DemoStore {
  workbook: Uint8Array;
  state: StoreState;
  bills: readonly Bill[];
}

export function openDemoStore(today: IsoDate): DemoStore {
  return readStore(StoreWorkbook.create(SETTINGS, SAMPLE_STORE).toBytes(today));
}

export interface DemoResult {
  conference: Conference;
  /** A mesma loja, se a nota não entrou. */
  storeAfter: DemoStore;
}

/**
 * Confere uma nota com o mesmo código que roda no computador da loja: lê a planilha, confere, lança
 * e grava. A única diferença é que o arquivo mora na memória do navegador.
 */
export function conferInDemo(
  content: Uint8Array,
  store: DemoStore,
  today: IsoDate,
  settings: StoreSettings = SETTINGS,
): DemoResult {
  const conference = conferNote(content, store.state, settings, today);
  if (conference.status === 'stopped') return { conference, storeAfter: store };
  const workbook = new StoreWorkbook(store.workbook, SETTINGS);
  workbook.launch(conference.receipt, 'Lançada pela demonstração');
  return { conference, storeAfter: readStore(workbook.toBytes(today)) };
}

/** Quem solta a própria nota vira a loja: senão, toda nota de verdade seria "de outra loja". */
export function settingsForVisitor(invoice: Invoice): StoreSettings {
  return { ...SETTINGS, storeTaxId: invoice.recipient.taxId };
}

function readStore(content: Uint8Array): DemoStore {
  const workbook = new StoreWorkbook(content, SETTINGS);
  return { workbook: content, state: workbook.state, bills: workbook.bills };
}
