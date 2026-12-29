// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.
import type { Rate } from './money.ts';
import type { StoreSettings } from './settings.ts';

export interface CategoryChoice {
  name: string | null;
  margin: Rate;
}

/** Escolhe a categoria do produto novo pelo NCM. Vence o começo mais comprido, que é o mais exato. */
export function chooseCategory(ncm: string, settings: StoreSettings): CategoryChoice {
  let best: CategoryChoice = { name: null, margin: settings.pricing.defaultMargin };
  let longestMatch = 0;
  for (const category of settings.categories) {
    for (const prefix of category.ncmPrefixes) {
      if (ncm.startsWith(prefix) && prefix.length > longestMatch) {
        best = { name: category.name, margin: category.margin };
        longestMatch = prefix.length;
      }
    }
  }
  return best;
}
