// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.
import { parseGtin } from '../domain/gtin.ts';
import type { InvoiceItem, ItemAmounts, ItemLot, Measure } from '../domain/invoice.ts';
import { sumMoney, ZERO_MONEY, type Money } from '../domain/money.ts';
import { XmlNode } from './xml-node.ts';

const YES = '1';

/** O leiaute permite não informar se o ICMS desonerado abate o total. Aí quem diz é o total. */
export interface ExemptedIcmsRule {
  isDeductedByDefault: boolean;
}

export function readItem(det: XmlNode, rule: ExemptedIcmsRule): InvoiceItem {
  const product = det.requiredNode('prod');
  return {
    line: Number(det.attribute('nItem')),
    supplierCode: product.requiredText('cProd'),
    description: product.requiredText('xProd'),
    ncm: product.text('NCM'),
    cfop: product.requiredText('CFOP'),
    sold: readMeasure(product, { unit: 'uCom', quantity: 'qCom', barcode: 'cEAN' }),
    taxed: readMeasure(product, { unit: 'uTrib', quantity: 'qTrib', barcode: 'cEANTrib' }),
    countsInTotal: product.text('indTot') !== '0',
    amounts: readAmounts(product, det, rule),
    lots: product.children('rastro').map(readLot),
  };
}

function readMeasure(
  product: XmlNode,
  fields: { unit: string; quantity: string; barcode: string },
): Measure {
  return {
    unit: product.requiredText(fields.unit),
    quantity: product.quantity(fields.quantity),
    barcode: parseGtin(product.text(fields.barcode)),
  };
}

function readLot(lot: XmlNode): ItemLot {
  return {
    code: lot.requiredText('nLote'),
    quantity: lot.quantity('qLote'),
    expiresOn: lot.date('dVal'),
  };
}

function readAmounts(product: XmlNode, det: XmlNode, rule: ExemptedIcmsRule): ItemAmounts {
  const icms = det.find('imposto/ICMS')?.children()[0];
  const icmsValue = (field: string): Money => icms?.money(field) ?? ZERO_MONEY;
  return {
    product: product.money('vProd'),
    discount: product.money('vDesc'),
    freight: product.money('vFrete'),
    insurance: product.money('vSeg'),
    otherExpenses: product.money('vOutro'),
    ipi: det.money('imposto/IPI/IPITrib/vIPI'),
    importTax: det.money('imposto/II/vII'),
    taxSubstitution: sumMoney([
      icmsValue('vICMSST'),
      icmsValue('vFCPST'),
      icmsValue('vICMSMonoReten'),
      addedToTotal(det, 'imposto/PISST', 'vPIS', 'indSomaPISST'),
      addedToTotal(det, 'imposto/COFINSST', 'vCOFINS', 'indSomaCOFINSST'),
    ]),
    exemptedIcms: isExemptionDeducted(icms, rule) ? icmsValue('vICMSDeson') : ZERO_MONEY,
    selectiveTax: det.money('imposto/IS/vIS'),
    ibsAndCbs: sumMoney([
      det.money('imposto/IBSCBS/gIBSCBS/vIBS'),
      det.money('imposto/IBSCBS/gIBSCBS/gCBS/vCBS'),
      det.money('imposto/IBSCBS/gIBSCBSMono/vTotIBSMonoItem'),
      det.money('imposto/IBSCBS/gIBSCBSMono/vTotCBSMonoItem'),
    ]),
    recoverable: {
      // Fornecedor do Simples não destaca ICMS: informa quanto a loja pode aproveitar.
      icms: sumMoney([icmsValue('vICMS'), icmsValue('vCredICMSSN')]),
      pisAndCofins: sumMoney([
        det.find('imposto/PIS')?.children()[0]?.money('vPIS') ?? ZERO_MONEY,
        det.find('imposto/COFINS')?.children()[0]?.money('vCOFINS') ?? ZERO_MONEY,
      ]),
    },
  };
}

/** PIS e COFINS por substituição só somam no total quando a nota marca que somam. */
function addedToTotal(det: XmlNode, group: string, field: string, flag: string): Money {
  return det.text(`${group}/${flag}`) === YES ? det.money(`${group}/${field}`) : ZERO_MONEY;
}

function isExemptionDeducted(icms: XmlNode | undefined, rule: ExemptedIcmsRule): boolean {
  const flag = icms?.text('indDeduzDeson') ?? '';
  return flag === '' ? rule.isDeductedByDefault : flag === YES;
}
