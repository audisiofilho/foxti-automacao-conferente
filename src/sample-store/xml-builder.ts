// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.

export interface XmlElement {
  name: string;
  content: string | readonly XmlElement[];
  attributes: Readonly<Record<string, string>>;
}

export function tag(
  name: string,
  content: string | number | readonly (XmlElement | null)[],
  attributes: Readonly<Record<string, string>> = {},
): XmlElement {
  const value = typeof content === 'object' ? content.filter((child) => child !== null) : content;
  return { name, content: typeof value === 'number' ? String(value) : value, attributes };
}

/** Escreve o elemento com recuo, para quem abrir a nota no bloco de notas conseguir ler. */
export function renderXml({ name, content, attributes }: XmlElement, depth = 0): string {
  const indent = '  '.repeat(depth);
  const attributeText = Object.entries(attributes)
    .map(([key, value]) => ` ${key}="${escapeXml(value)}"`)
    .join('');
  const body =
    typeof content === 'string'
      ? escapeXml(content)
      : `\n${content.map((child) => renderXml(child, depth + 1)).join('\n')}\n${indent}`;
  return `${indent}<${name}${attributeText}>${body}</${name}>`;
}

function escapeXml(text: string): string {
  return text
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}
