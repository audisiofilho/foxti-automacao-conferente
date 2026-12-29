// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.
import { InvoiceProblemError, type FileDamage } from '../domain/problems.ts';

const BYTES_IN_MEGABYTE = 1024 * 1024;

/** Uma nota com 990 itens, o máximo do leiaute, tem perto de 2 MB. */
const SIZE_LIMIT_IN_MEGABYTES = 5;

const PDF_SIGNATURE = '%PDF';
const ZIP_SIGNATURE = 'PK\u0003\u0004';

/** Transforma os bytes do arquivo em texto, recusando o que não pode ser uma nota. */
export function decodeXml(content: Uint8Array): string {
  const megabytes = content.byteLength / BYTES_IN_MEGABYTE;
  if (megabytes > SIZE_LIMIT_IN_MEGABYTES) {
    throw new InvoiceProblemError({
      kind: 'file-too-large',
      megabytes,
      limitInMegabytes: SIZE_LIMIT_IN_MEGABYTES,
    });
  }
  const text = decodeText(content).trim();
  if (text === '') throw damaged('empty');
  if (text.startsWith(PDF_SIGNATURE)) throw damaged('pdf');
  if (text.startsWith(ZIP_SIGNATURE)) throw damaged('zip');
  if (!text.startsWith('<')) throw damaged('not-xml');
  return text;
}

/** A nota é UTF-8, mas há sistema antigo que grava em Windows-1252 sem avisar. */
function decodeText(content: Uint8Array): string {
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(content);
  } catch {
    return new TextDecoder('windows-1252').decode(content);
  }
}

function damaged(damage: FileDamage): InvoiceProblemError {
  return new InvoiceProblemError({ kind: 'damaged-file', damage, line: null });
}
