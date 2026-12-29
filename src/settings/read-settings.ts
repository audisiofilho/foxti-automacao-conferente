// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.
import { percent } from '../domain/money.ts';
import type { CategoryRule, StoreSettings } from '../domain/settings.ts';
import {
  normalizeKey,
  parseIniFile,
  type IniEntry,
  type IniSection,
  type LineIssue,
} from './ini-file.ts';
import {
  readCategory,
  readCnpj,
  readRate,
  readRounding,
  readText,
  readWholeNumber,
  readYesOrNo,
  type Reading,
} from './setting-values.ts';

export interface ConferenteSettings {
  store: StoreSettings;
  watchIntervalSeconds: number;
}

/** Configuração com erro. Junta todos os problemas, para a loja corrigir de uma vez. */
export class SettingsError extends Error {
  override readonly name = 'SettingsError';
  readonly issues: readonly LineIssue[];

  constructor(issues: readonly LineIssue[]) {
    super(issues.map(describeIssue).join('\n'));
    this.issues = issues;
  }
}

const CATEGORIES_SECTION = 'categorias';

export function readSettings(text: string): ConferenteSettings {
  const file = parseIniFile(text);
  const reader = new SettingsReader(file.sections, [...file.issues]);
  const settings: ConferenteSettings = {
    store: {
      storeName: reader.required('loja', 'nome', readText, ''),
      storeTaxId: reader.required('loja', 'cnpj', readCnpj, ''),
      acceptsTestInvoices: reader.optional('loja', 'aceitar notas de teste', readYesOrNo, false),
      pricing: {
        defaultMargin: reader.optional('preços', 'margem padrão', readRate, percent(30)),
        rounding: reader.optional('preços', 'arredondar para terminar em', readRounding, {
          step: 10,
          ending: 9,
        }),
        costIncreaseWarning: reader.optional(
          'preços',
          'avisar aumento de custo acima de',
          readRate,
          percent(5),
        ),
      },
      taxCredits: {
        icms: reader.optional('impostos', 'crédito de icms', readYesOrNo, false),
        pisAndCofins: reader.optional('impostos', 'crédito de pis e cofins', readYesOrNo, false),
        ibsAndCbs: reader.optional('impostos', 'crédito de ibs e cbs', readYesOrNo, false),
      },
      categories: reader.categories(),
      expiryWarningDays: reader.optional(
        'validades',
        'avisar quantos dias antes de vencer',
        readWholeNumber(1, 365),
        30,
      ),
    },
    watchIntervalSeconds: reader.optional(
      'vigia',
      'olhar a pasta a cada quantos segundos',
      readWholeNumber(2, 3600),
      10,
    ),
  };
  reader.finish();
  return settings;
}

class SettingsReader {
  readonly #sections: Map<string, IniSection>;
  readonly #issues: LineIssue[];
  readonly #unusedEntries = new Set<IniEntry>();
  readonly #knownKeys = new Map<string, string[]>();

  constructor(sections: readonly IniSection[], issues: LineIssue[]) {
    this.#sections = new Map(sections.map((section) => [normalizeKey(section.name), section]));
    this.#issues = issues;
    for (const section of sections) {
      for (const entry of section.entries) this.#unusedEntries.add(entry);
    }
  }

  optional<T>(section: string, key: string, read: (text: string) => Reading<T>, fallback: T): T {
    const entry = this.#take(section, key);
    if (!entry) return fallback;
    const reading = read(entry.value);
    if ('value' in reading) return reading.value;
    this.#issues.push({ line: entry.line, message: `em "${entry.key}", ${reading.mistake}` });
    return fallback;
  }

  required<T>(section: string, key: string, read: (text: string) => Reading<T>, fallback: T): T {
    if (!this.#find(section, key)) {
      this.#issues.push({ line: null, message: `falta "${key}" na seção [${section}]` });
    }
    return this.optional(section, key, read, fallback);
  }

  /** Aqui a chave é o nome que a loja quiser dar, então toda linha vale. */
  categories(): CategoryRule[] {
    const entries = this.#sections.get(CATEGORIES_SECTION)?.entries ?? [];
    return entries.flatMap((entry) => {
      this.#unusedEntries.delete(entry);
      const reading = readCategory(entry.key, entry.value);
      if ('value' in reading) return [reading.value];
      this.#issues.push({ line: entry.line, message: `em "${entry.key}", ${reading.mistake}` });
      return [];
    });
  }

  finish(): void {
    for (const section of this.#sections.values()) {
      const known = this.#knownKeys.get(normalizeKey(section.name));
      if (!known && normalizeKey(section.name) !== CATEGORIES_SECTION) {
        this.#issues.push({ line: section.line, message: `não existe a seção [${section.name}]` });
        continue;
      }
      for (const entry of section.entries.filter((unused) => this.#unusedEntries.has(unused))) {
        const options = known?.map((key) => `"${key}"`).join(', ') ?? '';
        this.#issues.push({
          line: entry.line,
          message: `não conheço "${entry.key}". Nesta seção valem: ${options}`,
        });
      }
    }
    if (this.#issues.length > 0) {
      throw new SettingsError(this.#issues.toSorted((a, b) => (a.line ?? 0) - (b.line ?? 0)));
    }
  }

  #take(section: string, key: string): IniEntry | undefined {
    const known = this.#knownKeys.get(normalizeKey(section)) ?? [];
    if (!known.includes(key)) this.#knownKeys.set(normalizeKey(section), [...known, key]);
    const entry = this.#find(section, key);
    if (entry) this.#unusedEntries.delete(entry);
    return entry;
  }

  #find(section: string, key: string): IniEntry | undefined {
    const entries = this.#sections.get(normalizeKey(section))?.entries;
    return entries?.find((entry) => normalizeKey(entry.key) === normalizeKey(key));
  }
}

function describeIssue({ line, message }: LineIssue): string {
  return line === null ? `Configuração: ${message}.` : `Linha ${line}: ${message}.`;
}
