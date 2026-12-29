// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.
import { escapeXml, unescapeXml, writeAttribute } from './xml-text.ts';

const STRING_ITEM = /<si\b[^>]*?(?:\/>|>([\s\S]*?)<\/si>)/g;
const TEXT_RUN = /<t\b[^>]*?(?:\/>|>([\s\S]*?)<\/t>)/g;
const PHONETIC_GUIDE = /<rPh\b[\s\S]*?<\/rPh>/g;
const ROOT = /<sst\b([^>]*?)(\/>|>)/;

/** A lista de textos do arquivo: a célula guarda só a posição. Texto novo entra no fim da lista. */
export class SharedStrings {
  readonly #texts: string[];
  readonly #positions = new Map<string, number>();
  readonly #xml: string;
  #added = '';

  constructor(xml: string) {
    this.#xml = xml;
    this.#texts = [...xml.matchAll(STRING_ITEM)].map(([, content = '']) => joinTextRuns(content));
    this.#texts.forEach((text, position) => {
      if (!this.#positions.has(text)) this.#positions.set(text, position);
    });
  }

  at(position: number): string {
    return this.#texts[position] ?? '';
  }

  positionOf(text: string): number {
    const known = this.#positions.get(text);
    if (known !== undefined) return known;
    const position = this.#texts.push(text) - 1;
    this.#positions.set(text, position);
    this.#added += `<si><t xml:space="preserve">${escapeXml(text)}</t></si>`;
    return position;
  }

  toXml(): string {
    if (this.#added === '') return this.#xml;
    const total = String(this.#texts.length);
    return this.#xml
      .replace(ROOT, (_match, attributes: string, end: string) => {
        const counted = writeAttribute(
          writeAttribute(attributes, 'count', total),
          'uniqueCount',
          total,
        );
        return end === '/>' ? `<sst${counted}></sst>` : `<sst${counted}>`;
      })
      .replace('</sst>', `${this.#added}</sst>`);
  }
}

/** Um texto com parte em negrito vem em pedaços. Para ler, juntam-se todos. */
export function joinTextRuns(content: string): string {
  return [...content.replace(PHONETIC_GUIDE, '').matchAll(TEXT_RUN)]
    .map(([, text = '']) => unescapeXml(text))
    .join('');
}
