// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.

const ENTITIES: Readonly<Record<string, string>> = {
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  apos: "'",
};

/** Caracteres de controle que o XML não aceita e o Excel acusa como arquivo corrompido. */
// eslint-disable-next-line no-control-regex -- é exatamente o que se quer tirar
const FORBIDDEN_CHARACTERS = /[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g;

export function escapeXml(text: string): string {
  return text
    .replace(FORBIDDEN_CHARACTERS, '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

export function unescapeXml(text: string): string {
  return text.replace(/&(#x[\da-f]+|#\d+|\w+);/gi, (entity, name: string) => {
    if (name.startsWith('#x')) return String.fromCodePoint(Number.parseInt(name.slice(2), 16));
    if (name.startsWith('#')) return String.fromCodePoint(Number(name.slice(1)));
    return ENTITIES[name] ?? entity;
  });
}

const attributePatterns = new Map<string, RegExp>();

/** Uma planilha tem centenas de milhares de células: vale guardar a expressão já montada. */
function attributePattern(name: string): RegExp {
  let pattern = attributePatterns.get(name);
  if (!pattern) {
    pattern = new RegExp(`(^|\\s)${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)')`);
    attributePatterns.set(name, pattern);
  }
  return pattern;
}

export function readAttribute(attributes: string, name: string): string | null {
  const found = attributePattern(name).exec(attributes);
  return found ? unescapeXml(found[2] ?? found[3] ?? '') : null;
}

/** Troca o valor de um atributo, ou o acrescenta no fim, sem mexer nos outros. */
export function writeAttribute(attributes: string, name: string, value: string): string {
  const written = `${name}="${escapeXml(value)}"`;
  const existing = attributePattern(name);
  return existing.test(attributes)
    ? attributes.replace(existing, (_match, space: string) => space + written)
    : `${attributes.trimEnd()} ${written}`;
}
