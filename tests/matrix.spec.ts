import { test, expect } from '@playwright/test';

// Possibilidade avancada #3: matriz combinatoria (produto cartesiano).
// Em vez de manter uma linha por cenario, os dados sao gerados em codigo a
// partir de DUAS dimensoes -> N x M testes. Padrao classico de "combinatorial
// testing" (ex.: browser x locale, plano x cupom, endpoint x id).
const recursos = ['posts', 'comments', 'albums'] as const;
const ids = [1, 2, 3] as const;

const combinacoes = recursos.flatMap((recurso) =>
  ids.map((id) => ({ recurso, id })),
);

console.log(combinacoes);

const BASE_API = 'https://jsonplaceholder.typicode.com';

for (const { recurso, id } of combinacoes) {
  test(`GET /${recurso}/${id} responde 200 com id correto`, async ({ request }) => {
    const resposta = await request.get(`${BASE_API}/${recurso}/${id}`);

    expect(resposta.status()).toBe(200);
    const corpo = await resposta.json();
    expect(corpo.id).toBe(id);
  });
}
