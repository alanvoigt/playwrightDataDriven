# Playwright — Data-Driven Testing

Projeto de estudo mostrando **Data-Driven Testing (DDT)** com Playwright: um único
teste que roda várias vezes, uma para cada linha de um arquivo de dados externo.

---

## O que é Data-Driven Testing

É separar a **lógica do teste** dos **dados do teste**.

Em vez de escrever um teste para cada cenário (copiar/colar mudando só os
valores), você escreve **uma** definição de teste e alimenta ela com uma
**coleção de dados**. Cada item da coleção vira uma execução independente, com
seu próprio resultado no relatório.

### Por que usar

- **Menos código duplicado** — 3, 30 ou 300 cenários usam o mesmo corpo de teste.
- **Manutenção barata** — mudou a regra? Ajusta o `.json`, não o `.ts`.
- **Cobertura de borda fácil** — adicionar caso limite = adicionar uma linha.
- **Dados vindos de qualquer fonte** — JSON, CSV, planilha, `.env`, banco, API.
- **Não-programadores contribuem** — QA/PO editam a planilha de casos.

### Quando NÃO exagerar

- Cenários com **fluxos diferentes** (passos distintos) não são data-driven — são
  testes diferentes. DDT serve para **mesmo fluxo, dados diferentes**.
- Datasets gigantes deixam o relatório poluído e a suíte lenta. Priorize
  classes de equivalência e casos de borda, não todas as combinações.

---

## Como este projeto implementa

### 1. Os dados — [`data/login.data.json`](data/login.data.json)

```json
[
  { "caso": "credenciais validas", "usuario": "tomsmith", "senha": "SuperSecretPassword!", "mensagemEsperada": "You logged into a secure area!" },
  { "caso": "usuario invalido",    "usuario": "usuarioErrado", "senha": "SuperSecretPassword!", "mensagemEsperada": "Your username is invalid!" },
  { "caso": "senha invalida",      "usuario": "tomsmith", "senha": "senhaErrada", "mensagemEsperada": "Your password is invalid!" }
]
```

Um array de objetos. Cada objeto = um cenário. Inclui casos **positivos e
negativos** — DDT brilha em validar mensagens de erro.

### 2. O teste — [`tests/login.spec.ts`](tests/login.spec.ts)

```ts
import { test, expect } from '@playwright/test';
import casos from '../data/login.data.json';

for (const dados of casos) {
  test(`login com ${dados.caso}`, async ({ page }) => {
    await page.goto('/login');

    await page.getByLabel('Username').fill(dados.usuario);
    await page.getByLabel('Password').fill(dados.senha);
    await page.getByRole('button', { name: 'Login' }).click();

    await expect(page.locator('#flash')).toContainText(dados.mensagemEsperada);
  });
}
```

Pontos-chave:

| Detalhe | Por quê |
| --- | --- |
| `for (const dados of casos)` **fora** do `test()` | O laço roda na fase de _coleta_. O Playwright registra 3 testes ANTES de executar qualquer um — por isso aparecem 3 linhas no relatório, rodam em paralelo e podem ser filtrados com `--grep`. |
| Título dinâmico `` `login com ${dados.caso}` `` | Títulos **precisam ser únicos**. Se dois registros gerarem o mesmo título, o Playwright acusa erro de teste duplicado. |
| `import ... from '.json'` | Funciona direto no runner do Playwright. O `tsconfig.json` tem `resolveJsonModule: true` para o TypeScript não reclamar. |
| `baseURL` no config | O `page.goto('/login')` resolve para `https://the-internet.herokuapp.com/login`. |

> Alvo de teste: [the-internet.herokuapp.com](https://the-internet.herokuapp.com/login),
> site público e estável mantido para praticar automação. Exige rede.

---

## Variações avançadas incluídas

Além do teste base, o projeto traz três specs que mostram outras possibilidades
do padrão data-driven. Todos usam a mesma ideia — **laço fora do `test()`** —
mudando a origem dos dados ou a camada testada.

### `tests/api.spec.ts` — DDT na camada de API

Usa a fixture **`request`** do Playwright (sem navegador) para validar
`status` e contrato de vários posts a partir de [`data/posts.data.json`](data/posts.data.json).
Muito mais rápido que UI; ideal para varrer endpoints/IDs numa tabela.

```ts
for (const dados of casos) {
  test(`GET /posts/${dados.postId} - ${dados.caso}`, async ({ request }) => {
    const resposta = await request.get(`${BASE_API}/posts/${dados.postId}`);
    expect(resposta.status()).toBe(dados.statusEsperado);
  });
}
```

### `tests/csv.spec.ts` — dados vindos de CSV

Mesmo fluxo de login do teste base, mas os cenários vêm de
[`data/login.data.csv`](data/login.data.csv), lido com `csv-parse/sync`.
Útil quando QA/PO mantém os casos numa planilha (Excel/Sheets → salvar como CSV).
Só a **origem** dos dados muda; o corpo do teste é idêntico.

```ts
const casos = parse(fs.readFileSync('.../login.data.csv', 'utf-8'), {
  columns: true, skip_empty_lines: true, trim: true,
});
```

### `tests/matrix.spec.ts` — matriz combinatória (produto cartesiano)

Os dados são **gerados em código** a partir de duas dimensões
(`recursos × ids` → 3 × 3 = 9 testes). Padrão de _combinatorial testing_:
browser × locale, plano × cupom, endpoint × id.

```ts
const combinacoes = recursos.flatMap((recurso) =>
  ids.map((id) => ({ recurso, id })),
);
for (const { recurso, id } of combinacoes) {
  test(`GET /${recurso}/${id} ...`, async ({ request }) => { /* ... */ });
}
```

> API pública usada nos dois specs de API:
> [jsonplaceholder.typicode.com](https://jsonplaceholder.typicode.com) (sem auth).

---

## Rodando

```bash
npm install
npx playwright install chromium
npm test
```

Saída esperada: **18 passed** — 3 (login JSON) + 3 (API JSON) + 3 (CSV) + 9 (matriz).

```bash
npm run test:headed                           # ver o navegador
npx playwright test tests/api.spec.ts         # rodar só um arquivo
npx playwright test --grep "senha invalida"   # rodar só um cenário
npm run report                                # abrir o relatório HTML
```

---

## Estrutura

```
playwrightDataDriven/
├── data/
│   ├── login.data.json      # cenários do teste base (UI)
│   ├── login.data.csv       # mesmos cenários em CSV (csv.spec.ts)
│   └── posts.data.json      # cenários de API (api.spec.ts)
├── tests/
│   ├── login.spec.ts        # base: DDT de UI, dados em JSON
│   ├── api.spec.ts          # DDT na camada de API (fixture `request`)
│   ├── csv.spec.ts          # DDT com dados vindos de CSV
│   └── matrix.spec.ts       # DDT combinatório (produto cartesiano em código)
├── playwright.config.ts     # baseURL, reporter, trace, retries em CI
├── tsconfig.json            # resolveJsonModule para importar o .json
└── package.json
```

Para adicionar um cenário aos testes de arquivo, **não toque no `.ts`** — só
acrescente uma linha em `data/`.

---

## Ainda mais possibilidades (não implementadas aqui)

### `test.describe` parametrizado (agrupa os cenários no relatório)

```ts
for (const dados of casos) {
  test.describe(dados.caso, () => {
    test('deve exibir a mensagem esperada', async ({ page }) => { /* ... */ });
  });
}
```

### Fixture customizada que injeta o dataset

Quando a origem é banco de dados ou uma API interna: uma fixture busca os dados
uma vez (em `beforeAll`) e entrega prontos para o teste (ver aula de _POM e
Fixtures_).

### Matriz de projetos no config

`playwright.config.ts` com vários `projects` (browsers, ambientes, idiomas) —
cada teste roda em todas as combinações. É data-driven no nível da suíte.

### Dados gerados com biblioteca (faker) ou por análise de valor-limite

Uma função que produz o array de casos programaticamente — por exemplo,
gerando os limites de um campo (`min-1`, `min`, `max`, `max+1`).

---

## Cuidados

- **Títulos únicos e descritivos** — o campo usado no título (`caso`) tem que
  identificar o cenário sem ambiguidade.
- **Dados sensíveis** (senhas reais, tokens) vão em `.env` / secrets do CI, nunca
  versionados no `.json`. Aqui as credenciais são públicas de propósito.
- **Isolamento** — cada execução recebe um `page`/contexto novo do Playwright;
  não compartilhe estado entre iterações do laço.
- **Falha isolada** — um cenário quebrado não derruba os outros; cada um é um
  teste independente no relatório.
