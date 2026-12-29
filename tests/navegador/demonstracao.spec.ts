// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.
import { readFile } from 'node:fs/promises';
import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { SAMPLE_SETTINGS } from '../../src/sample-store/catalog.ts';
import { StoreWorkbook } from '../../src/spreadsheet/store-workbook.ts';

const PHONE = { width: 390, height: 844 };
const COMPUTER = { width: 1366, height: 768 };

let problems: string[] = [];

test.beforeEach(async ({ page, baseURL }) => {
  problems = [];
  page.on('console', (message) => {
    if (message.type() === 'error') problems.push(message.text());
  });
  page.on('pageerror', (error) => problems.push(error.message));
  page.on('request', (request) => {
    const isLocal = request.url().startsWith(new URL(baseURL ?? '').origin);
    if (!isLocal && !/^(data|blob):/.test(request.url())) problems.push(`fora: ${request.url()}`);
  });
  await page.goto('./');
});

test.afterEach(() => {
  expect(problems, 'erros no console ou pedidos para fora').toEqual([]);
});

const conferButton = (page: Page) => page.getByRole('button', { name: 'Conferir a nota' });
const section = (page: Page, name: string) => page.getByRole('region', { name, exact: true });

async function conferWithoutWaiting(page: Page): Promise<void> {
  await conferButton(page).click();
  await page.getByRole('button', { name: 'Pular a animação' }).click();
}

test.describe('no celular', () => {
  test.use({ viewport: PHONE, hasTouch: true });

  test('a nota é conferida item por item, carimbada, e as vias aparecem em sequência', async ({
    page,
  }) => {
    await expect(section(page, 'Estoque')).toBeHidden();
    await conferButton(page).tap();
    await expect(page.getByText('30 UN, R$ 4,35 cada')).toBeInViewport();
    await expect(page.getByRole('img', { name: /Carimbo: conferido/ })).toBeInViewport();
    await expect(section(page, 'Estoque')).toBeInViewport({ timeout: 10_000 });
    await expect(section(page, 'Estoque')).toContainText('de 14 para 44 UN');
    await expect(section(page, 'Contas a pagar')).toContainText('3 boletos entraram');
    await expect(section(page, 'Preços')).toContainText('antes R$ 7,79');
    await expect(section(page, 'Preços')).toContainText('Preço da loja mantido');
  });

  test('o resumo aparece antes de abrir o WhatsApp, e vai o mesmo texto', async ({ page }) => {
    await conferWithoutWaiting(page);
    const summary = page.getByRole('group', { name: 'Texto do resumo' });
    await expect(summary).toContainText('Chegou a nota 18342 de Atacado Carro Cheio');
    const link = page.getByRole('link', { name: 'Mandar este texto no WhatsApp' });
    const address = new URL((await link.getAttribute('href')) ?? '');
    expect(address.origin + address.pathname).toBe('https://wa.me/');
    expect(address.searchParams.get('text')).toContain('Chegou a nota 18342');
  });
});

test.describe('no computador', () => {
  test.use({ viewport: COMPUTER });

  test('a planilha muda na tela, e o Excel baixado tem os mesmos números', async ({ page }) => {
    const stock = section(page, 'Estoque');
    await expect(stock.getByRole('row', { name: /Feijão carioca/ })).toContainText('9 UN');
    for (const note of ['Mercearia', 'Bebidas', 'Laticínios', 'Biscoitos']) {
      await page.getByRole('button', { name: note }).click();
      await conferWithoutWaiting(page);
    }
    await expect(stock.getByRole('row', { name: /cream cracker/ })).toContainText(
      'de 10 para 130 UN',
    );

    const download = page.waitForEvent('download');
    await page.getByRole('button', { name: 'Baixar o Estoque.xlsx' }).click();
    const file = await download;
    expect(file.suggestedFilename()).toBe('Estoque.xlsx');
    const content = new Uint8Array(await readFile(await file.path()));
    const { state, bills } = new StoreWorkbook(content, SAMPLE_SETTINGS.store);
    expect(state.launchedInvoices.map(({ number }) => number)).toEqual([18342, 7719, 2051, 5530]);
    expect(state.products.find(({ code }) => code === '17')?.quantity).toBe(130 * 10_000);
    expect(bills).toHaveLength(8);
  });

  test('conferir de novo a mesma nota não soma duas vezes', async ({ page }) => {
    await conferWithoutWaiting(page);
    await page.getByRole('button', { name: 'Bebidas' }).click();
    await page.getByRole('button', { name: /^Mercearia/ }).click();
    await conferButton(page).click();
    await expect(page.getByRole('status')).toContainText('Esta nota já entrou');
    await page.getByRole('button', { name: 'Começar de novo' }).click();
    await conferWithoutWaiting(page);
    await expect(section(page, 'Estoque')).toContainText('de 14 para 44 UN');
  });

  test('as etiquetas abrem prontas para imprimir', async ({ page }) => {
    await conferWithoutWaiting(page);
    const popup = page.waitForEvent('popup');
    await page.getByRole('button', { name: 'Abrir as etiquetas para imprimir' }).click();
    const labels = await popup;
    await expect(labels.getByRole('article')).toHaveCount(2);
    await expect(labels.getByRole('heading', { name: /Óleo de soja/ })).toBeVisible();
  });

  test('cada caso difícil mostra a explicação do programa', async ({ page }) => {
    const answers = {
      'A nota é de outra loja': 'Esta nota é de outra loja',
      'A caixa não diz quantas unidades traz': 'parecem ser 20',
      'É devolução, não é compra': 'Nota de devolução',
      'A nota não tem autorização': 'Falta a autorização da SEFAZ',
      'O arquivo veio cortado': 'Arquivo cortado',
      'A planilha está aberta no Excel': 'O Conferente espera',
    };
    for (const [question, answer] of Object.entries(answers)) {
      await page.getByRole('button', { name: question }).click();
      await expect(page.locator('.cases__answer:visible')).toContainText(answer);
    }
  });

  test('aceita a nota da pessoa, emitida para outro CNPJ, e explica o que não é nota', async ({
    page,
  }) => {
    const note = await readFile('src/invoice-xml/fixtures/nota-completa.xml');
    const input = page.getByLabel('Escolher o XML de uma nota');
    await input.setInputFiles({ name: 'minha.xml', mimeType: 'text/xml', buffer: note });
    await conferWithoutWaiting(page);
    await expect(section(page, 'Estoque')).toContainText('REFRIGERANTE DE CAJU 2L');
    await expect(section(page, 'Contas a pagar')).toContainText('02/04');

    const pdf = { name: 'nota.pdf', mimeType: 'application/pdf', buffer: Buffer.from('%PDF-1.7') };
    await input.setInputFiles(pdf);
    await expect(page.getByRole('status')).toContainText('Isto é o PDF, não o XML');
  });

  test('dá para fazer tudo pelo teclado', async ({ page }) => {
    await page.getByRole('button', { name: 'Biscoitos' }).focus();
    await page.keyboard.press('Enter');
    await page.keyboard.press('Tab');
    await expect(conferButton(page)).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(section(page, 'Preços')).toBeVisible({ timeout: 10_000 });
  });

  test('endereço errado abre a demonstração', async ({ page }) => {
    await page.goto('./404.html');
    await expect(conferButton(page)).toBeVisible();
  });
});

test('com movimento reduzido, tudo aparece pronto', async ({ browser }) => {
  const page = await browser.newPage({ reducedMotion: 'reduce' });
  await page.goto('http://localhost:4320/foxti-automacao-conferente/');
  await conferButton(page).click();
  await expect(section(page, 'Preços')).toBeVisible({ timeout: 1000 });
  await page.close();
});

for (const width of [360, 390, 430, 768, 1280, 1440]) {
  test(`não sobra página para o lado em ${width} px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await conferWithoutWaiting(page);
    await page.getByRole('button', { name: 'A nota é de outra loja' }).click();
    const scrollWidth = await page.locator('html').evaluate((html) => html.scrollWidth);
    expect(scrollWidth).toBe(width);
  });
}

for (const viewport of [PHONE, COMPUTER]) {
  test(`acessibilidade sem falha em ${viewport.width} px`, async ({ page }) => {
    await page.setViewportSize(viewport);
    const check = async (): Promise<string[]> => {
      const { violations } = await new AxeBuilder({ page }).analyze();
      return violations.map(({ id, nodes }) => `${id}: ${nodes[0]?.html ?? ''}`);
    };
    expect(await check()).toEqual([]);
    await conferWithoutWaiting(page);
    await page.getByRole('button', { name: 'A mesma nota chega duas vezes' }).click();
    await page.waitForTimeout(1200);
    expect(await check()).toEqual([]);
  });
}
