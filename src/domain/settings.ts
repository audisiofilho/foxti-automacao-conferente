// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.
import type { Rate } from './money.ts';
import type { PriceRounding } from './pricing.ts';

/** As escolhas da loja que mudam as contas. */
export interface StoreSettings {
  storeName: string;
  storeTaxId: string;
  acceptsTestInvoices: boolean;
  pricing: PricingSettings;
  taxCredits: TaxCredits;
  categories: readonly CategoryRule[];
  expiryWarningDays: number;
}

export interface PricingSettings {
  defaultMargin: Rate;
  rounding: PriceRounding;
  /** Aumento de custo a partir do qual o dono quer ser avisado. */
  costIncreaseWarning: Rate;
}

/** Loja no Simples Nacional não toma crédito de imposto: tudo falso. */
export interface TaxCredits {
  icms: boolean;
  pisAndCofins: boolean;
  ibsAndCbs: boolean;
}

export interface CategoryRule {
  name: string;
  margin: Rate;
  /** Começos de NCM que caem nesta categoria. */
  ncmPrefixes: readonly string[];
}
