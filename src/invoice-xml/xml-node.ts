// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.
import { DOMParser, onWarningStopParsing, ParseError, type Element } from '@xmldom/xmldom';
import { parseIsoDate, type IsoDate } from '../domain/calendar.ts';
import {
  parseMoney,
  parseQuantity,
  ZERO_MONEY,
  type Money,
  type Quantity,
} from '../domain/money.ts';
import { InvoiceProblemError } from '../domain/problems.ts';

const ELEMENT_NODE = 1;
const DOCTYPE_OR_ENTITY = /<!(?:DOCTYPE|ENTITY)/i;

/**
 * Um elemento do XML, com leitura por caminho: `det.text('prod/xProd')`. Procura pelo nome sem
 * prefixo, porque há sistema que inventa um.
 */
export class XmlNode {
  readonly name: string;
  readonly #element: Element;

  constructor(element: Element) {
    this.#element = element;
    this.name = element.localName ?? element.nodeName;
  }

  attribute(name: string): string {
    return this.#element.getAttribute(name) ?? '';
  }

  children(name?: string): XmlNode[] {
    const found: XmlNode[] = [];
    for (let node = this.#element.firstChild; node; node = node.nextSibling) {
      if (node.nodeType !== ELEMENT_NODE) continue;
      const child = new XmlNode(node as Element);
      if (name === undefined || child.name === name) found.push(child);
    }
    return found;
  }

  find(path: string): XmlNode | null {
    const [first = '', ...rest] = path.split('/');
    const child = this.children(first)[0] ?? null;
    return rest.length === 0 ? child : (child?.find(rest.join('/')) ?? null);
  }

  text(path: string): string {
    return this.find(path)?.content ?? '';
  }

  requiredNode(path: string): XmlNode {
    const node = this.find(path);
    if (!node) throw badField(path);
    return node;
  }

  requiredText(path: string): string {
    const text = this.text(path);
    if (text === '') throw badField(path);
    return text;
  }

  /** Valor que falta na nota é zero. Valor que não dá para ler é problema. */
  money(path: string): Money {
    const text = this.text(path);
    if (text === '') return ZERO_MONEY;
    return parseMoney(text) ?? fail(path);
  }

  quantity(path: string): Quantity {
    return parseQuantity(this.requiredText(path)) ?? fail(path);
  }

  date(path: string): IsoDate | null {
    return parseIsoDate(this.text(path));
  }

  requiredDate(path: string): IsoDate {
    return this.date(path) ?? fail(path);
  }

  private get content(): string {
    return (this.#element.textContent ?? '').replace(/\s+/g, ' ').trim();
  }
}

/** Lê o XML com rigor. Entidade e DOCTYPE não existem em nota fiscal: são tentativa de ataque. */
export function parseXml(text: string): XmlNode {
  if (DOCTYPE_OR_ENTITY.test(text)) throw new InvoiceProblemError({ kind: 'unsafe-xml' });
  try {
    const parser = new DOMParser({ onError: onWarningStopParsing });
    const root = parser.parseFromString(text, 'text/xml').documentElement;
    if (root) return new XmlNode(root);
  } catch (error) {
    if (!(error instanceof ParseError)) throw error;
    throw brokenAt(lineOf(error));
  }
  throw brokenAt(null);
}

function lineOf(error: ParseError): number | null {
  const locator = error.locator as { lineNumber?: number } | undefined;
  return locator?.lineNumber ?? null;
}

function brokenAt(line: number | null): InvoiceProblemError {
  return new InvoiceProblemError({ kind: 'damaged-file', damage: 'broken', line });
}

function badField(field: string): InvoiceProblemError {
  return new InvoiceProblemError({ kind: 'bad-field', field });
}

function fail(field: string): never {
  throw badField(field);
}
