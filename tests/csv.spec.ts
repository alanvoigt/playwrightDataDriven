import { test, expect } from '@playwright/test';
import { parse } from 'csv-parse/sync';
import fs from 'node:fs';
import path from 'node:path';

// Possibilidade avancada #2: dados vindos de CSV em vez de JSON.
// Util quando QA / PO mantem os cenarios numa planilha (Excel / Sheets ->
// "Salvar como CSV"). O corpo do teste e identico ao de login.spec.ts:
// so muda a ORIGEM dos dados.
const csv = fs.readFileSync(
  path.join(__dirname, '../data/login.data.csv'),
  'utf-8',
);

const casos = parse(csv, {
  columns: true, // primeira linha vira nome das chaves
  skip_empty_lines: true,
  trim: true,
}) as Array<Record<string, string>>;

for (const dados of casos) {
  test(`[CSV] login com ${dados.caso}`, async ({ page }) => {
    await page.goto('/login');

    await page.getByLabel('Username').fill(dados.usuario);
    await page.getByLabel('Password').fill(dados.senha);
    await page.getByRole('button', { name: 'Login' }).click();

    await expect(page.locator('#flash')).toContainText(dados.mensagemEsperada);
  });
}
