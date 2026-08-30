import { test, expect } from '@playwright/test';
import casos from '../data/login.data.json';

// Data-Driven Testing: UMA definicao de teste, executada uma vez para cada
// registro do arquivo data/login.data.json. Trocar/adicionar cenarios =
// editar o JSON, sem tocar no codigo do teste.
for (const dados of casos) {
  test(`login com ${dados.caso}`, async ({ page }) => {
    await page.goto('/login');

    await page.getByLabel('Username').fill(dados.usuario);
    await page.getByLabel('Password').fill(dados.senha);
    await page.getByRole('button', { name: 'Login' }).click();

    await expect(page.locator('#flash')).toContainText(dados.mensagemEsperada);
  });
}
