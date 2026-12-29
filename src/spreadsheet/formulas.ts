// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.
import type { PriceRounding } from '../domain/pricing.ts';
import type { BillField, LinkField, StockField } from './tables.ts';

/** Como a fórmula aponta para um campo da mesma linha. */
export type FieldReference<Field extends string> = (field: Field) => string;

/** Textos da coluna Situação do Estoque, na ordem em que valem. */
export const STATUS_TEXT = {
  'needs-price': 'Definir preço',
  restock: 'Repor',
  'wrong-label': 'Trocar etiqueta',
  'below-suggested': 'Abaixo do sugerido',
  ok: 'Em dia',
} as const;

export const PAID = 'Paga';
export const OPEN = 'Em aberto';

/**
 * A mesma conta de pricing.ts, escrita para o Excel: quando a loja muda a margem, o sugerido muda
 * na hora. Os ROUND do meio tiram o ruído do ponto flutuante antes de subir para a terminação.
 */
export function suggestedPriceFormula(
  ref: FieldReference<StockField>,
  { step, ending }: PriceRounding,
): string {
  const cost = `MAX(${ref('lastCost')},${ref('averageCost')})`;
  const margin = ref('margin');
  const priceInCents = `ROUND(${cost}/(1-${margin}),2)*100`;
  const steps = `ROUNDUP(ROUND((${priceInCents}-${ending})/${step},4),0)`;
  const price = `ROUND((MAX(0,${steps})*${step}+${ending})/100,2)`;
  return `IF(OR(${margin}="",${margin}>=1,${cost}=0),"",${price})`;
}

export function statusFormula(ref: FieldReference<StockField>): string {
  const price = ref('salePrice');
  const suggested = ref('suggestedPrice');
  const minimum = ref('minimum');
  return (
    `IF(${price}="","${STATUS_TEXT['needs-price']}",` +
    `IF(AND(${minimum}<>"",${ref('quantity')}<=${minimum}),"${STATUS_TEXT.restock}",` +
    `IF(${price}<>${ref('labelPrice')},"${STATUS_TEXT['wrong-label']}",` +
    `IF(AND(${suggested}<>"",${price}<${suggested}),"${STATUS_TEXT['below-suggested']}",` +
    `"${STATUS_TEXT.ok}"))))`
  );
}

export function linkedProductFormula(
  ref: FieldReference<LinkField>,
  stockColumn: FieldReference<StockField>,
): string {
  const position = `MATCH(${ref('productCode')},${stockColumn('code')},0)`;
  return `IFERROR(INDEX(${stockColumn('name')},${position}),"Não achei este código no Estoque")`;
}

export function daysLeftFormula(expiresOn: string): string {
  return `${expiresOn}-TODAY()`;
}

export const NUMBER_OF_WEEKS = 4;

const MONDAY = 'TODAY()-WEEKDAY(TODAY(),2)+1';

/** Um total por quadro do alto da aba: vencidas, cada semana, depois e tudo o que está aberto. */
export function billTotalFormulas(column: FieldReference<BillField>): string[] {
  const total = (...conditions: string[]): string => {
    const dates = conditions.map((condition) => `,${column('dueOn')},${condition}`).join('');
    return `SUMIFS(${column('amount')},${column('status')},"<>${PAID}"${dates})`;
  };
  const weeks = Array.from({ length: NUMBER_OF_WEEKS }, (_, week) => {
    const from = week === 0 ? 'TODAY()' : `${MONDAY}+${week * 7}`;
    return total(`">="&${from}`, `"<="&${MONDAY}+${week * 7 + 6}`);
  });
  return [total('"<"&TODAY()'), ...weeks, total(`">="&${MONDAY}+${NUMBER_OF_WEEKS * 7}`), total()];
}
