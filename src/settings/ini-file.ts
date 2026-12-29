// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.

export interface IniEntry {
  key: string;
  value: string;
  line: number;
}

export interface IniSection {
  name: string;
  line: number;
  entries: IniEntry[];
}

export interface LineIssue {
  line: number | null;
  message: string;
}

export interface IniFile {
  sections: IniSection[];
  issues: LineIssue[];
}

const SECTION = /^\[(.+)\]$/;

/** Lê o arquivo de configuração guardando o número da linha, para o erro dizer onde mexer. */
export function parseIniFile(text: string): IniFile {
  const file: IniFile = { sections: [], issues: [] };
  for (const [index, rawLine] of text
    .replace(/^\uFEFF/, '')
    .split(/\r?\n/)
    .entries()) {
    const content = rawLine.trim();
    const line = index + 1;
    if (content === '' || content.startsWith('#') || content.startsWith(';')) continue;

    const sectionName = SECTION.exec(content)?.[1];
    if (sectionName !== undefined) {
      file.sections.push({ name: sectionName.trim(), line, entries: [] });
      continue;
    }
    const [key = '', ...valueParts] = content.split('=');
    const section = file.sections.at(-1);
    if (valueParts.length === 0) {
      file.issues.push({ line, message: `falta o sinal de igual em "${content}"` });
    } else if (!section) {
      file.issues.push({
        line,
        message: `"${key.trim()}" veio antes da primeira seção, como [loja]`,
      });
    } else {
      section.entries.push({ key: key.trim(), value: valueParts.join('=').trim(), line });
    }
  }
  return file;
}

/** "Preços", "PREÇOS" e "precos" são a mesma palavra para quem digita. */
export function normalizeKey(text: string): string {
  return text
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}
