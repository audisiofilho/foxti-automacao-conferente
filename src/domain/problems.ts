// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.
import type { InvoicePurpose } from './invoice.ts';
import type { UnitCost } from './money.ts';
import type { LaunchedInvoice } from './product.ts';

/** Documentos fiscais que chegam junto com as notas, mas não são nota de compra. */
export type OtherDocument =
  'freight' | 'service' | 'consumer' | 'manifest' | 'summary' | 'event' | 'unknown';

export type FileDamage = 'empty' | 'pdf' | 'zip' | 'not-xml' | 'broken';

/** Por que um arquivo não entrou no estoque. Cada caso tem uma explicação em português. */
export type InvoiceProblem =
  | { kind: 'damaged-file'; damage: FileDamage; line: number | null }
  | { kind: 'file-too-large'; megabytes: number; limitInMegabytes: number }
  | { kind: 'unsafe-xml' }
  | { kind: 'bad-field'; field: string }
  | { kind: 'other-document'; document: OtherDocument }
  | { kind: 'cancellation'; invoiceNumber: number; launched: LaunchedInvoice | null }
  | { kind: 'invalid-key'; key: string }
  | { kind: 'key-mismatch' }
  | { kind: 'not-authorized' }
  | { kind: 'denied'; status: string; reason: string }
  | { kind: 'test-invoice' }
  | { kind: 'other-store'; recipientName: string; recipientTaxId: string; isSameCompany: boolean }
  | { kind: 'already-launched'; launched: LaunchedInvoice }
  | { kind: 'needs-review'; purpose: Exclude<InvoicePurpose, 'normal'> }
  | { kind: 'issuer-entry' }
  | { kind: 'not-a-purchase'; cfops: readonly string[]; operation: string }
  | { kind: 'missing-conversion'; items: readonly PendingItem[] };

/** Item que a nota mede de um jeito e a loja de outro, sem conta que ligue os dois. */
export interface PendingItem {
  description: string;
  productCode: string;
  productName: string;
  invoiceUnit: string;
  stockUnit: string;
  /** Preenchido quando existe conversão, mas ela leva a um custo que não parece real. */
  suspiciousCost: { before: UnitCost; after: UnitCost } | null;
  guess: number | null;
}

/** Erro previsto de quem lê o arquivo. Carrega o problema, e a mensagem sai em um lugar só. */
export class InvoiceProblemError extends Error {
  override readonly name = 'InvoiceProblemError';
  readonly problem: InvoiceProblem;

  constructor(problem: InvoiceProblem) {
    super(`Nota não lançada: ${problem.kind}`);
    this.problem = problem;
  }
}
