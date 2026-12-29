// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.
import type { Bill } from '../domain/bills.ts';
import { formatDate, type IsoDate } from '../domain/calendar.ts';
import { supplierName } from '../domain/invoice.ts';
import type { PriceRounding } from '../domain/pricing.ts';
import type { StoreState, SupplierLink } from '../domain/product.ts';
import type { Receipt } from '../domain/receipt.ts';
import type { StoreSettings } from '../domain/settings.ts';
import { BillsSheet } from './bills-sheet.ts';
import {
  appendEntries,
  appendInvoice,
  appendLots,
  appendPrices,
  readLaunchedInvoices,
  refreshDaysLeft,
} from './history-sheets.ts';
import { LinksSheet } from './links-sheet.ts';
import { Workbook } from './ooxml/workbook.ts';
import { StockSheet } from './stock-sheet.ts';
import { writeSubtitle } from './summary-boxes.ts';
import { createWorkbook } from './template/new-workbook.ts';

type WorkbookSettings = Pick<StoreSettings, 'storeName'> & { pricing: { rounding: PriceRounding } };

/** A planilha da loja: lê o que a loja tem hoje e escreve nela o que a nota mudou. */
export class StoreWorkbook {
  readonly #workbook: Workbook;
  readonly #storeName: string;
  readonly #stock: StockSheet;
  readonly #links: LinksSheet;
  readonly #bills: BillsSheet;

  constructor(content: Uint8Array, settings: WorkbookSettings) {
    this.#workbook = Workbook.open(content);
    this.#storeName = settings.storeName;
    this.#stock = new StockSheet(this.#workbook, settings.pricing.rounding);
    this.#links = new LinksSheet(this.#workbook, this.#stock.table);
    this.#bills = new BillsSheet(this.#workbook);
  }

  /** Planilha nova. Com um estado inicial, já nasce com os produtos dele. */
  static create(settings: WorkbookSettings, initial?: StoreState): StoreWorkbook {
    const content = createWorkbook(settings.storeName, settings.pricing.rounding);
    const workbook = new StoreWorkbook(content, settings);
    if (initial) {
      workbook.#stock.save(initial.products);
      workbook.#links.save(initial.links);
    }
    return workbook;
  }

  get state(): StoreState {
    return {
      products: this.#stock.products,
      links: this.#links.links,
      launchedInvoices: readLaunchedInvoices(this.#workbook),
    };
  }

  get bills(): readonly Bill[] {
    return this.#bills.bills;
  }

  launch(receipt: Receipt, storedFile: string): void {
    this.#stock.save(receipt.products);
    this.#links.save(receipt.links);
    this.#bills.append(receipt.bills);
    appendEntries(this.#workbook, receipt);
    appendPrices(this.#workbook, receipt);
    appendLots(this.#workbook, receipt);
    appendInvoice(this.#workbook, receipt, storedFile);
    writeSubtitle(this.#stock.table, this.#storeName, describeUpdate(receipt));
  }

  /** Abre na aba De-para as linhas onde a loja responde quantas unidades vêm na caixa. */
  askForPackSizes(links: readonly SupplierLink[]): void {
    this.#links.save(links);
  }

  /** Refaz as contas do Conferente com a data de hoje e devolve o arquivo pronto para gravar. */
  toBytes(today: IsoDate): Uint8Array {
    this.#stock.refreshFormulas();
    this.#links.refreshFormulas(this.#stock.products);
    this.#bills.refreshFormulas(today);
    refreshDaysLeft(this.#workbook, today);
    return this.#workbook.toBytes();
  }
}

function describeUpdate({ invoice, receivedOn }: Receipt): string {
  return `Atualizado em ${formatDate(receivedOn)}, pela nota ${invoice.number} de ${supplierName(invoice.issuer)}.`;
}
