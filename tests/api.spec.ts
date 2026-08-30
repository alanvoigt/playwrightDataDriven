import { test, expect } from '@playwright/test';
import casos from '../data/posts.data.json';

// Possibilidade avancada #1: Data-Driven na camada de API.
// Mesmo padrao do teste de UI (laco fora do `test`), mas usando a fixture
// `request` do Playwright -- sem navegador, muito mais rapido. Otimo para
// validar contrato/status de varios recursos a partir de uma tabela de dados.
const BASE_API = 'https://jsonplaceholder.typicode.com';

for (const dados of casos) {
  test(`GET /posts/${dados.postId} - ${dados.caso}`, async ({ request }) => {
    const resposta = await request.get(`${BASE_API}/posts/${dados.postId}`);

    expect(resposta.status()).toBe(dados.statusEsperado);

    if (dados.statusEsperado === 200) {
      const corpo = await resposta.json();
      expect(corpo).toMatchObject({ id: dados.postId });
      expect(typeof corpo.title).toBe('string');
      expect(corpo.title.length).toBeGreaterThan(0);
    }
  });
}
