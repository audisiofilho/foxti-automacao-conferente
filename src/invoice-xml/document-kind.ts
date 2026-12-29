// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.
import type { OtherDocument } from '../domain/problems.ts';

/** Nome do primeiro elemento de cada documento fiscal que costuma chegar no mesmo e-mail. */
const DOCUMENT_BY_ROOT: Readonly<Record<string, OtherDocument>> = {
  cteproc: 'freight',
  cte: 'freight',
  cteosproc: 'freight',
  cteos: 'freight',
  proceventocte: 'freight',
  mdfeproc: 'manifest',
  mdfe: 'manifest',
  compnfse: 'service',
  nfse: 'service',
  dps: 'service',
  consultarnfseresposta: 'service',
  gerarnfseresposta: 'service',
  proceventonfe: 'event',
  evento: 'event',
  envevento: 'event',
  resevento: 'event',
  resnfe: 'summary',
};

const INVOICE_ROOTS = new Set(['nfeproc', 'nfe']);

export function identifyDocument(rootName: string): 'invoice' | OtherDocument {
  const name = rootName.toLowerCase();
  if (INVOICE_ROOTS.has(name)) return 'invoice';
  return DOCUMENT_BY_ROOT[name] ?? 'unknown';
}
