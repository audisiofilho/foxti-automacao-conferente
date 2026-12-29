// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.
import type { IsoDate } from '../../../src/domain/calendar.ts';
import type { Invoice } from '../../../src/domain/invoice.ts';
import { InvoiceProblemError } from '../../../src/domain/problems.ts';
import { readFiscalDocument } from '../../../src/invoice-xml/read-invoice.ts';
import { sampleNotes, type SampleNoteId } from '../../../src/sample-store/sample-notes.ts';

/** Uma nota em cima da mesa: a de exemplo, ou a que a pessoa trouxe. */
export interface DemoNote {
  id: string;
  title: string;
  content: Uint8Array;
  /** Nula quando o arquivo não dá para ler como nota. */
  invoice: Invoice | null;
  isFromVisitor: boolean;
}

const PURCHASES: readonly { id: SampleNoteId; title: string }[] = [
  { id: 'groceries', title: 'Mercearia' },
  { id: 'drinks', title: 'Bebidas' },
  { id: 'dairy', title: 'Laticínios' },
  { id: 'snacks', title: 'Biscoitos' },
];

export function purchaseNotes(today: IsoDate): DemoNote[] {
  return PURCHASES.map(({ id, title }) => {
    const content = sampleContent(id, today);
    return { id, title, content, invoice: tryToRead(content), isFromVisitor: false };
  });
}

export function sampleContent(id: SampleNoteId, today: IsoDate): Uint8Array {
  const xml = sampleNotes(today).find((note) => note.id === id)?.xml ?? '';
  return new TextEncoder().encode(xml);
}

export async function noteFromFile(file: File): Promise<DemoNote> {
  const content = new Uint8Array(await file.arrayBuffer());
  const invoice = tryToRead(content);
  return {
    id: `visitante-${file.name}`,
    title: 'A sua nota',
    content,
    invoice,
    isFromVisitor: true,
  };
}

function tryToRead(content: Uint8Array): Invoice | null {
  try {
    const document = readFiscalDocument(content);
    return document.kind === 'invoice' ? document.invoice : null;
  } catch (error) {
    if (error instanceof InvoiceProblemError) return null;
    throw error;
  }
}
