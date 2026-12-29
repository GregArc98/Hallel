# Identidade visual (Material 3) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Trocar o visual provisório do front-end pela identidade aprovada (Material 3 com o verde da PIBSC), com a casca de navegação (≡, gaveta, abas) e as telas Início, Ministério e de conta no novo padrão.

**Architecture:** Os tokens do M3 viram variáveis CSS em `estilos/tokens.css`. Os componentes visuais novos (Icone, Casca, Folha, Dialogo, MenuAcoes, FiltroFuncoes) ficam em `componentes/`, com o CSS deles em `estilos/componentes.css`. As páginas passam a usá-los. A API não muda; Recusar usa o `DELETE /ministerios/{id}/membros/{membro_id}` que já aceita pendentes.

**Tech Stack:** React 19 + TypeScript, Vite 8, Vitest + Testing Library, `@fontsource-variable/roboto-flex` (OFL-1.1), `@material-symbols/svg-400` (Apache-2.0).

**Spec:** `docs/superpowers/specs/2026-12-18-hallel-mvp-louvor-design.md`, seção 11. Maquetes de referência: `docs/design/inicio-m3.html` e `docs/design/membros-m3.html`.

## Global Constraints

- Corpo de texto em 18px; alvos de toque com pelo menos 48px; contraste AA nos modos claro e escuro.
- Cores do esquema Fidelity com semente `#037751`, exatamente os valores da Task 1. O modo escuro é o neutro do M3.
- O tom da música é só a letra, em vermelho: `#C00002` no claro e `#FF5542` no escuro.
- Fonte Roboto Flex hospedada no app, pelo pacote `@fontsource-variable/roboto-flex` (família `'Roboto Flex Variable'`). Nada carregado do Google Fonts.
- Ícones: Material Symbols arredondados, importados como SVG (`?raw`) do pacote `@material-symbols/svg-400/rounded/`. Só os usados entram no build.
- Toda a interface em português; nenhum endpoint novo na API.
- **Parada obrigatória de checkpoint visual com o usuário** nas tasks marcadas com 👁: mostrar a tela rodando (claro e escuro, largura de celular) e esperar a aprovação antes da task seguinte.
- `prefers-reduced-motion: reduce` desliga as animações de gaveta, folha e diálogo.

## Review Focus

1. **Nomes e e-mails longos** (ex.: "Maria Aparecida dos Santos Oliveira", e-mail de 40 caracteres) devem quebrar ou cortar com reticências na gaveta e nas linhas da lista, sem empurrar o ⋮ para fora da tela. Teste na Task 5: a linha da lista tem o ⋮ mesmo com nome longo (classe `lista__texto` com `min-width: 0`), e verificação visual no checkpoint.
2. **Teclado e leitor de tela nas camadas** (gaveta, folha, diálogo, menu ⋮): Escape fecha, o foco vai para dentro ao abrir e volta para quem abriu ao fechar. Testes nas Tasks 2 e 4.
3. **Toque duplo no botão de confirmar** de um diálogo (Recusar, Remover, Gerar novo) não pode repetir a chamada. Teste na Task 5, reaproveitando a trava `tentar(..., trava)`.
4. **Tela estreita (320px):** Aprovar e Recusar lado a lado e o código do convite cabem sem rolagem lateral. Verificação no checkpoint da Task 5 com a janela em 320px.
5. **App instalado sem internet:** a fonte e os SVGs entram no precache do PWA. Teste na Task 1: `workbox.globPatterns` inclui `woff2` e `svg`.

---

### Task 1: Fundação (tokens, fonte, ícones, botões e campos)

**Files:**
- Modify: `frontend/package.json` (dependências `@fontsource-variable/roboto-flex` e `@material-symbols/svg-400`)
- Modify: `frontend/src/estilos/tokens.css`, `frontend/src/estilos/base.css`
- Create: `frontend/src/estilos/componentes.css` (importado em `main.tsx` depois de `base.css`)
- Create: `frontend/src/componentes/Icone.tsx`, `frontend/src/componentes/Icone.test.tsx`
- Modify: `frontend/src/componentes/Botao.tsx`, `frontend/src/componentes/Campo.tsx`
- Create: `frontend/src/componentes/Botao.test.tsx`
- Modify: `frontend/src/main.tsx`, `frontend/index.html` (theme-color), `frontend/vite.config.ts` (manifest e workbox)
- Create: `frontend/src/vite.config.test.ts`

**Interfaces:**
- Produces: `type NomeIcone = "menu" | "close" | "check" | "edit" | "key" | "person_remove" | "share" | "content_copy" | "send" | "logout" | "home" | "groups" | "more_vert" | "visibility" | "visibility_off" | "person_add" | "event_upcoming"`; `Icone({ nome }: { nome: NomeIcone; tamanho?: number }): JSX.Element` (svg com `aria-hidden="true"`, `fill="currentColor"`, tamanho padrão 24).
- Produces: `Botao` com `variante?: "primario" | "contorno" | "tonal" | "texto" | "perigo"` (o antigo `"secundario"` vira `"contorno"`; atualizar quem usa), `icone?: NomeIcone` (desenhado antes do texto) e `bloco?: boolean`.
- Produces: `Campo` com `acao?: ReactNode` (botão dentro do campo, à direita) além das props atuais.

- [ ] **Step 1: Instalar os pacotes**

Run: `npm --prefix frontend i @fontsource-variable/roboto-flex @material-symbols/svg-400`
Expected: os dois aparecem em `dependencies`.

- [ ] **Step 2: Escrever os testes que falham**

```tsx
// Icone.test.tsx
test("Icone desenha o SVG do Material Symbols, escondido do leitor de tela", () => {
  const { container } = render(<Icone nome="check" />);
  const svg = container.querySelector("svg")!;
  expect(svg).toHaveAttribute("aria-hidden", "true");
  expect(svg).toHaveAttribute("width", "24");
  expect(svg.querySelector("path")).not.toBeNull();
});

// Botao.test.tsx
test("Botao aplica a variante e desenha o ícone antes do texto", () => {
  render(<Botao variante="perigo" icone="close">Recusar</Botao>);
  const b = screen.getByRole("button", { name: "Recusar" });
  expect(b).toHaveClass("botao", "botao--perigo");
  expect(b.firstElementChild?.tagName.toLowerCase()).toBe("svg");
});

// vite.config.test.ts
test("O PWA guarda fonte e ícones para funcionar sem internet", async () => {
  const fonte = await import("node:fs").then((fs) => fs.readFileSync("vite.config.ts", "utf8"));
  expect(fonte).toMatch(/globPatterns:\s*\[[^\]]*woff2[^\]]*\]/);
  expect(fonte).toMatch(/theme_color:\s*"#037751"/);
});
```

- [ ] **Step 3: Rodar e ver falhar**

Run: `npm --prefix frontend exec vitest run src/componentes src/vite.config.test.ts`
Expected: FAIL (Icone não existe, variante `perigo` não existe, `globPatterns` ausente).

- [ ] **Step 4: Implementar**

- `Icone.tsx`: um mapa `NomeIcone → string` com `import x from "@material-symbols/svg-400/rounded/<nome>.svg?raw"`. Renderiza um `<svg viewBox="0 -960 960 960">` com o `path` extraído do texto bruto (ou `dangerouslySetInnerHTML` do conteúdo interno), com `width`/`height` = `tamanho`.
- `tokens.css`: substituir as cores atuais por estes papéis. O claro fica em `:root`; o escuro, em `@media (prefers-color-scheme: dark)`.

| Variável | Claro | Escuro |
|---|---|---|
| `--cor-primaria` | `#005c3d` | `#7bd9ab` |
| `--cor-sobre-primaria` | `#ffffff` | `#003824` |
| `--cor-recipiente-primario` | `#037751` | `#037751` |
| `--cor-sobre-recipiente-primario` | `#ffffff` | `#ffffff` |
| `--cor-sobre-recipiente-primario-suave` | `#b7f5d6` | `#b7f5d6` |
| `--cor-recipiente-secundario` | `#c3e8d2` | `#2f503f` |
| `--cor-sobre-recipiente-secundario` | `#1d3a2b` | `#c3e8d2` |
| `--cor-fundo` (surface) | `#f6fbf5` | `#101411` |
| `--cor-superficie-baixa` | `#f0f5ef` | `#181d1a` |
| `--cor-superficie-media` | `#ebefe9` | `#1c211d` |
| `--cor-superficie-alta` | `#e5e9e4` | `#262b28` |
| `--cor-superficie-mais-alta` | `#dfe4de` | `#313632` |
| `--cor-texto` | `#181d1a` | `#dfe4de` |
| `--cor-texto-suave` | `#3e4942` | `#bec9c0` |
| `--cor-contorno` | `#6e7a72` | `#88948b` |
| `--cor-contorno-suave` | `#bec9c0` | `#3e4942` |
| `--cor-erro` | `#ba1a1a` | `#ffb4ab` |
| `--cor-sobre-erro` | `#ffffff` | `#690005` |
| `--cor-recipiente-erro` | `#ffdad6` | `#93000a` |
| `--cor-sobre-recipiente-erro` | `#93000a` | `#ffdad6` |
| `--cor-tom` | `#c00002` | `#ff5542` |
| `--cor-sucesso` / `--cor-sucesso-fundo` | `#1d6b3a` / `#e8f5ec` | `#8fd9a8` / `#172a1f` |

  Tipo (tamanho/altura de linha/peso): `--texto-tela` 28/36/400, `--texto-titulo` 22/28/500, `--texto-subtitulo` 18/26/500, `--texto-corpo` 18/26/400, `--texto-apoio` 16/22/400, `--texto-rotulo` 16/22/500, `--texto-pequeno` 13/18/500. Formas: `--raio-p` 8px, `--raio-m` 12px, `--raio-g` 16px, `--raio-xg` 28px. Sombras: `--sombra-1` e `--sombra-3`, iguais às de `docs/design/inicio-m3.html`. `--fonte: 'Roboto Flex Variable', Roboto, system-ui, sans-serif`.
- `base.css`: botões no padrão M3, com altura 48px e raio pílula: preenchido (`primario`), `contorno` (borda `--cor-contorno`, texto `--cor-primaria`), `tonal`, `texto` e `perigo` (borda e texto `--cor-erro`). Estado desativado com 12% e 38% de `--cor-texto`. `Campo` como campo contornado do M3: rótulo acima, borda de 1px `--cor-contorno`, 2px `--cor-primaria` no foco e `--cor-erro` quando inválido, slot `acao` posicionado à direita dentro da borda. Os `.aviso--*` passam a usar os recipientes (erro: `--cor-recipiente-erro`). Seleção de texto, cursor e anel de foco tingidos com `--cor-primaria`.
- `main.tsx`: `import "@fontsource-variable/roboto-flex";` antes dos CSS.
- `vite.config.ts`: `theme_color: "#037751"`, `background_color: "#f6fbf5"`, `workbox.globPatterns: ["**/*.{js,css,html,woff2,svg,png}"]`. Em `index.html`: `theme-color` `#f6fbf5` (claro) e `#101411` (escuro).
- Trocar `variante="secundario"` por `variante="contorno"` em todo o código.

- [ ] **Step 5: Rodar a suíte inteira**

Run: `npm --prefix frontend exec vitest run && npm --prefix frontend run build`
Expected: todos os testes passam e o build termina sem erro.

- [ ] **Step 6: Commit**

```bash
git add frontend docs/superpowers/plans
git commit -m "feat(frontend): tokens do Material 3, Roboto Flex e ícones Material Symbols"
```

### Task 2: Casca de navegação (barra superior, gaveta ≡ e abas)

**Files:**
- Create: `frontend/src/componentes/Casca.tsx`, `frontend/src/componentes/Casca.test.tsx`
- Modify: `frontend/src/componentes/BotaoSair.tsx` (vira item da gaveta: ícone `logout`, texto "Sair")
- Modify: `frontend/src/estilos/componentes.css`

**Interfaces:**
- Consumes: `Icone`, `useSessao()` (`eu`, `sair`).
- Produces: `Casca({ titulo, children }: { titulo: string; children: ReactNode })`, que renderiza:
  - `<header>` com botão `aria-label="Abrir menu"` (ícone `menu`), `<h1>{titulo}</h1>` e, abaixo, o nome do ministério ativo em caixa alta;
  - gaveta `role="dialog" aria-modal="true" aria-label="Menu"` com nome, e-mail e "Sair";
  - `<nav aria-label="Navegação principal">` com `NavLink`s: "Início" (`/`, ícone `home`) e, só para o líder ativo, "Ministério" (`/lider/membros`, ícone `groups`). A barra só aparece com 2 ou mais itens.

- [ ] **Step 1: Escrever os testes que falham**

```tsx
test("≡ abre o menu com nome e e-mail; Escape fecha e devolve o foco", async () => {
  montarComSessao(<Casca titulo="Olá, Ana">conteúdo</Casca>, comoMembro);
  const abrir = await screen.findByRole("button", { name: "Abrir menu" });
  await userEvent.click(abrir);
  const menu = screen.getByRole("dialog", { name: "Menu" });
  expect(within(menu).getByText("Ana Souza")).toBeInTheDocument();
  expect(within(menu).getByText("ana@x.com")).toBeInTheDocument();
  await userEvent.keyboard("{Escape}");
  expect(screen.queryByRole("dialog", { name: "Menu" })).not.toBeInTheDocument();
  expect(abrir).toHaveFocus();
});

test("Sair no menu encerra a sessão e vai para /entrar", async () => { /* clica em Abrir menu, depois em Sair; espera "local:/entrar" e a chamada POST /auth/sair */ });

test("Líder vê as abas Início e Ministério, com a atual marcada", async () => {
  montarComSessao(<Casca titulo="t">x</Casca>, comoLider, "/");
  const nav = await screen.findByRole("navigation", { name: "Navegação principal" });
  expect(within(nav).getByRole("link", { name: "Início" })).toHaveAttribute("aria-current", "page");
  expect(within(nav).getByRole("link", { name: "Ministério" })).toHaveAttribute("href", "/lider/membros");
});

test("Membro não vê barra de abas (só há um destino)", async () => {
  montarComSessao(<Casca titulo="t">x</Casca>, comoMembro);
  await screen.findByRole("button", { name: "Abrir menu" });
  expect(screen.queryByRole("navigation", { name: "Navegação principal" })).not.toBeInTheDocument();
});
```

`montarComSessao` = `simularApi(() => json(204), eu)` + `montar(pagina, "/", rota)` de `paginas/apoio-teste.tsx`.

- [ ] **Step 2: Rodar e ver falhar.** Run: `npm --prefix frontend exec vitest run src/componentes/Casca.test.tsx`. Expected: FAIL (Casca não existe).
- [ ] **Step 3: Implementar `Casca`.** O véu fecha a gaveta ao ser tocado. O foco vai ao primeiro item quando ela abre. A gaveta desliza da esquerda (200ms, `cubic-bezier(0.2, 0, 0, 1)`). A barra de abas segue o M3: altura 80px, indicador de 64×32 em `--cor-recipiente-secundario` e rótulos em `--texto-pequeno`. O conteúdo ganha `padding-bottom` para não ficar sob a barra.
- [ ] **Step 4: Rodar.** Run: `npm --prefix frontend exec vitest run`. Expected: PASS.
- [ ] **Step 5: Commit.** `git commit -m "feat(frontend): casca com menu lateral e barra de abas"`

### Task 3: Início 👁

**Files:**
- Modify: `frontend/src/paginas/Inicio.tsx`, `frontend/src/paginas/Inicio.test.tsx`, `frontend/src/estilos/componentes.css`

**Interfaces:**
- Consumes: `Casca`, `Icone`.

- [ ] **Step 1: Atualizar os testes**

```tsx
test("Inicio cumprimenta pelo primeiro nome e mostra o cartão vazio da próxima escala", async () => {
  simularApi(() => json(500), comoMembro);
  montar(<Inicio />, "/", "/");
  expect(await screen.findByRole("heading", { level: 1, name: "Olá, Ana" })).toBeInTheDocument();
  expect(screen.getByRole("heading", { name: "Sua próxima escala" })).toBeInTheDocument();
  expect(screen.getByText("Suas próximas escalas aparecem aqui em breve.")).toBeInTheDocument();
});

test("Líder com pendentes vê o cartão Esperando aprovação, que leva a Membros", async () => {
  simularApi(() => json(200, [{ id: 1 }, { id: 2 }]), comoLider);
  montar(<Inicio />, "/", "/");
  const cartao = await screen.findByRole("link", { name: /Esperando aprovação/ });
  expect(cartao).toHaveAttribute("href", "/lider/membros");
  expect(within(cartao).getByText("2")).toBeInTheDocument();
});

test("Líder sem pendentes não vê o cartão", async () => { /* json(200, []) → queryByRole("link", { name: /Esperando aprovação/ }) ausente */ });
```

O teste antigo de Sair sai daqui, porque passou para a Task 2.

- [ ] **Step 2: Rodar e ver falhar.** Expected: FAIL nos dois primeiros.
- [ ] **Step 3: Implementar.** Página dentro de `<Casca titulo={`Olá, ${primeiroNome}`}>`.
  - Seção "Sua próxima escala": cartão em `--cor-superficie-baixa` com `--sombra-1` e estado vazio (ícone `event_upcoming` e o texto atual).
  - Para o líder com pendentes: seção "Para você resolver", com um cartão-link que tem o ícone `person_add` numa bolha em `--cor-recipiente-secundario`, o título "Esperando aprovação", o apoio "N pessoas pediram para entrar" (ou "1 pessoa pediu para entrar") e um selo com o número em `--cor-erro`.
- [ ] **Step 4: Rodar.** Run: `npm --prefix frontend exec vitest run`. Expected: PASS.
- [ ] **Step 5: Commit.** `git commit -m "feat(frontend): Início no visual Material 3"`
- [ ] **Step 6: 👁 Checkpoint.** Subir `api` e `frontend` (`.claude/launch.json`), entrar como líder e como membro, e mostrar o Início em 412×915, no claro e no escuro, com a gaveta aberta. Parar até o usuário aprovar.

### Task 4: Camadas (folha, diálogo de confirmação e menu ⋮)

**Files:**
- Create: `frontend/src/componentes/Folha.tsx`, `frontend/src/componentes/Dialogo.tsx`, `frontend/src/componentes/MenuAcoes.tsx`
- Create: `frontend/src/componentes/Camadas.test.tsx`
- Modify: `frontend/src/estilos/componentes.css`

**Interfaces:**
- Produces: `Folha({ titulo, aoFechar, children }: { titulo: string; aoFechar(): void; children: ReactNode })`: renderizada inline (sem portal), `role="dialog" aria-modal="true"` com nome = `titulo`; véu e Escape chamam `aoFechar`.
- Produces: `Dialogo({ titulo, texto, confirmar, aoConfirmar, aoCancelar, ocupado }: { titulo: string; texto: string; confirmar: string; aoConfirmar(): void; aoCancelar(): void; ocupado?: boolean })`: `role="alertdialog"`, com os botões "Cancelar" (`texto`) e `confirmar` (`perigo`, desativado quando `ocupado`). O foco começa em "Cancelar".
- Produces: `MenuAcoes({ rotulo, itens }: { rotulo: string; itens: { texto: string; icone: NomeIcone; perigo?: boolean; aoEscolher(): void }[] })`: botão ⋮ com `aria-label={rotulo}`, `aria-haspopup="menu"` e `aria-expanded`. Abre `role="menu"` com `role="menuitem"`. Escolher, Escape ou clicar fora fecha. Um item `perigo` vem depois de um divisor.

- [ ] **Step 1: Testes que falham**

```tsx
test("MenuAcoes abre, executa o item e fecha", async () => {
  const editar = vi.fn();
  render(<MenuAcoes rotulo="Ações de Caio" itens={[{ texto: "Editar funções", icone: "edit", aoEscolher: editar }]} />);
  const botao = screen.getByRole("button", { name: "Ações de Caio" });
  expect(botao).toHaveAttribute("aria-expanded", "false");
  await userEvent.click(botao);
  await userEvent.click(screen.getByRole("menuitem", { name: "Editar funções" }));
  expect(editar).toHaveBeenCalledOnce();
  expect(screen.queryByRole("menu")).not.toBeInTheDocument();
});

test("Escape fecha o menu e devolve o foco ao ⋮", async () => { /* ... expect(botao).toHaveFocus() */ });

test("Dialogo começa no Cancelar e o confirmar fica desativado enquanto ocupado", () => {
  render(<Dialogo titulo="Remover Caio?" texto="t" confirmar="Remover" aoConfirmar={vi.fn()} aoCancelar={vi.fn()} ocupado />);
  expect(screen.getByRole("alertdialog", { name: "Remover Caio?" })).toBeInTheDocument();
  expect(screen.getByRole("button", { name: "Cancelar" })).toHaveFocus();
  expect(screen.getByRole("button", { name: "Remover" })).toBeDisabled();
});

test("Folha fecha com Escape e com toque no véu", async () => { /* aoFechar chamado 2 vezes */ });
```

- [ ] **Step 2: Rodar e ver falhar.** Expected: FAIL (componentes inexistentes).
- [ ] **Step 3: Implementar.**
  - **Folha:** fixa embaixo, raio de 28px em cima, alça de 32×4, entra de baixo em 250ms.
  - **Diálogo:** centralizado, raio de 28px, `--cor-superficie-alta`, ícone opcional no topo.
  - **Menu:** `--cor-superficie-media`, `--sombra-3`, itens de 52px, alinhado à direita do ⋮.
  - Os três respeitam `prefers-reduced-motion`.
- [ ] **Step 4: Rodar.** Expected: PASS.
- [ ] **Step 5: Commit.** `git commit -m "feat(frontend): folha, diálogo de confirmação e menu de ações"`

### Task 5: Ministério / Membros 👁

**Files:**
- Create: `frontend/src/componentes/FiltroFuncoes.tsx` (substitui o `Funcoes` interno de `Membros.tsx`)
- Modify: `frontend/src/paginas/lider/Membros.tsx`, `frontend/src/paginas/lider/Membros.test.tsx`, `frontend/src/estilos/componentes.css`

**Interfaces:**
- Consumes: `Casca`, `Folha`, `Dialogo`, `MenuAcoes`, `Botao` (`perigo`, `icone`), `Icone`.
- Produces: `FiltroFuncoes({ legenda, funcoes, marcadas, aoMudar })`, com as mesmas props do `Funcoes` atual: chips de filtro do M3 sobre `<input type="checkbox">` reais (rótulo = nome da função, ✓ quando marcado).

Estrutura da tela (`<Casca titulo="Ministério">`):
- Região "Esperando aprovação": um cartão por pendente, com iniciais, nome, e-mail · nascimento, `FiltroFuncoes`, e os botões **Aprovar** (`primario`, ícone `check`, `aria-label="Aprovar {nome}"`) à esquerda e **Recusar** (`perigo`, ícone `close`, `aria-label="Recusar {nome}"`) à direita. Com nenhuma função marcada, o Aprovar fica desativado e aparece a dica "Para aprovar, escolha ao menos uma função".
- Região "Membros": uma lista (`li` com `aria-label={nome}`) com iniciais, nome (+ "você" na própria linha), funções e `MenuAcoes` (`rotulo="Ações de {nome}"`). Os itens são "Editar funções" (`edit`) e "Gerar link de nova senha" (`key`) e, fora da própria linha, "Remover do ministério" (`person_remove`, perigo).
- "Editar funções" abre uma `Folha` "Funções de {nome}" dentro do `li`, com `FiltroFuncoes`, Cancelar e Salvar.
- "Gerar link de nova senha" abre uma `Folha` "Link de nova senha" dentro do `li`, com o texto "Para {primeiro nome} criar uma senha nova. Vale por 24 horas.", o link, **Copiar** (`tonal`) e o link **Enviar pelo WhatsApp** (mesmo `href`/`target`/`rel` de hoje).
- Região "Convite": o código grande, o texto "Quem entrar com o código fica esperando sua aprovação.", o link completo, **Compartilhar convite** (`primario`, ícone `share`) e **Gerar novo código** (`texto`).
- Confirmações com `Dialogo` em vez de `window.confirm`:
  - Recusar: título "Recusar {nome}?", texto "O pedido é apagado. Para tentar de novo, a pessoa precisa usar o convite outra vez.", confirmar "Recusar".
  - Remover: título "Remover {nome}?", texto "A pessoa deixa de ver as escalas e as músicas. Para voltar, precisa entrar com o convite e passar pela aprovação de novo.", confirmar "Remover".
  - Gerar novo código: título "Gerar novo código?", texto "O código atual vai parar de funcionar.", confirmar "Gerar novo".
- Os avisos continuam junto de quem os causou (chaves `geral`, `convite`, `membro-{id}`), e a trava contra clique duplo continua em todas as ações.

- [ ] **Step 1: Reescrever os testes afetados e adicionar os novos**

Regiões: `"Pendentes"` → `"Esperando aprovação"` e `"Ativos"` → `"Membros"`. Ações da linha: abrir `getByRole("button", { name: "Ações de Caio Dias" })` e escolher o `menuitem`. Confirmações: no lugar de `vi.spyOn(window, "confirm")`, clicar no botão do `alertdialog`. Novos:

```tsx
test("Recusar pede confirmação e só chama DELETE do pendente após confirmar", async () => {
  const chamadas = abrir();
  const sec = await secao("Esperando aprovação");
  await userEvent.click(await sec.findByRole("button", { name: "Recusar Bruno Alves" }));
  const dialogo = screen.getByRole("alertdialog", { name: "Recusar Bruno Alves?" });
  await userEvent.click(within(dialogo).getByRole("button", { name: "Cancelar" }));
  expect(chamadas.some((c) => c.metodo === "DELETE")).toBe(false);
  await userEvent.click(sec.getByRole("button", { name: "Recusar Bruno Alves" }));
  await userEvent.click(within(screen.getByRole("alertdialog")).getByRole("button", { name: "Recusar" }));
  await waitFor(() => expect(sec.queryByText("Bruno Alves")).not.toBeInTheDocument());
  expect(chamadas.filter((c) => c.metodo === "DELETE")).toEqual([
    { caminho: "/ministerios/7/membros/21", metodo: "DELETE", corpo: undefined },
  ]);
});

test("Toque duplo no Remover do diálogo chama DELETE uma vez só", async () => { /* com `segurar`, clicar 2× no "Remover" do alertdialog → 1 DELETE */ });

test("O líder não tem Remover no menu da própria linha", async () => {
  abrir();
  await userEvent.click(await screen.findByRole("button", { name: "Ações de Lia Líder" }));
  expect(screen.queryByRole("menuitem", { name: /Remover/ })).not.toBeInTheDocument();
});

test("Nome longo mantém o ⋮ na linha", async () => { /* ativo com nome de 40+ caracteres: o li tem o botão "Ações de {nome}" */ });
```

O simulador `api()` do teste passa a aceitar `DELETE /ministerios/7/membros/21` (remove de `pendentes`, retorna 204).

- [ ] **Step 2: Rodar e ver falhar.** Run: `npm --prefix frontend exec vitest run src/paginas/lider`. Expected: FAIL.
- [ ] **Step 3: Implementar conforme a estrutura acima.** Estilos: cartão do pendente em `--cor-superficie-media`, lista em `--cor-superficie-baixa` com divisórias `--cor-contorno-suave`, `.lista__texto { min-width: 0 }` e nome/e-mail com `overflow-wrap: anywhere`.
- [ ] **Step 4: Rodar a suíte e o build.** Run: `npm --prefix frontend exec vitest run && npm --prefix frontend run build`. Expected: PASS.
- [ ] **Step 5: Commit.** `git commit -m "feat(frontend): Ministério no Material 3, com menu de ações e Recusar"`
- [ ] **Step 6: 👁 Checkpoint.** Mostrar Ministério em 412×915 e em 320 de largura, no claro e no escuro, com o ⋮ aberto, a folha de funções, a folha de link e o diálogo de Recusar. Parar até o usuário aprovar.

### Task 6: Telas de conta 👁

**Files:**
- Create: `frontend/src/componentes/TelaConta.tsx`
- Modify: `frontend/src/paginas/{Entrar,Cadastro,EsqueciSenha,RedefinirSenha,Convite,EntrarMinisterio,AguardandoAprovacao}.tsx` e o teste de `EntrarMinisterio`
- Modify: `frontend/src/estilos/componentes.css`

**Interfaces:**
- Consumes: `Campo` (`acao`), `Botao`, `Icone`, `BotaoSair`.
- Produces: `TelaConta({ titulo, children }: { titulo: string; children: ReactNode })`: coluna centralizada de no máximo 28rem, com a marca "Hallel" (palavra em `--texto-titulo`, cor `--cor-recipiente-primario`), o `<h1>{titulo}</h1>` em `--texto-tela` e o conteúdo.

- [ ] **Step 1: Teste novo (usabilidade anotada: faltava Sair em /ministerio/entrar)**

```tsx
test("Entrar no ministério tem Sair", async () => {
  simularApi(() => json(204), semMinisterio);
  montar(<EntrarMinisterio />, "/ministerio/entrar", "/ministerio/entrar");
  expect(await screen.findByRole("button", { name: "Sair" })).toBeInTheDocument();
});
```

- [ ] **Step 2: Rodar e ver falhar.** Expected: FAIL.
- [ ] **Step 3: Implementar.**
  - As sete páginas passam a usar `TelaConta`.
  - Em `RedefinirSenha`, "Mostrar senha" vira o `acao` do campo "Nova senha": botão de ícone `visibility`/`visibility_off`, com `aria-label="Mostrar senha"` e `aria-pressed`. Isso resolve o botão colado no campo seguinte.
  - Os links secundários ("Esqueci minha senha", "Criar conta", "Já tenho conta") viram botões de `texto` com estilo de link.
  - `EntrarMinisterio` ganha `BotaoSair` no rodapé. Nessas telas ele aparece como botão `texto`: o `BotaoSair` recebe uma prop `comoItemDeMenu?: boolean`, e a gaveta da Task 2 passa `true`.
  - Os textos e rótulos atuais ficam iguais, porque os testes dependem deles.
- [ ] **Step 4: Rodar a suíte e o build.** Expected: PASS.
- [ ] **Step 5: Commit.** `git commit -m "feat(frontend): telas de conta no Material 3"`
- [ ] **Step 6: 👁 Checkpoint.** Mostrar Entrar, Cadastro, Nova senha e Aguardando aprovação no claro e no escuro. Parar até o usuário aprovar.

### Task 7: Fechamento

- [ ] **Step 1:** Run: `npm --prefix frontend exec vitest run && npm --prefix frontend run lint && npm --prefix frontend run build`. Expected: tudo verde.
- [ ] **Step 2:** Atualizar o `estado.md` do Hallel no vault: rodada de design concluída, links para a seção 11 e este plano, e o que ficou para os planos seguintes (abas Escalas, Repertório e Avisos; itens da gaveta; e-mail inválido mostrado como "Algo deu errado"; líder criado pelo terminal sem funções).
- [ ] **Step 3: Commit.** `git commit -m "docs: maquetes e seção de identidade visual"` (inclui `docs/design/*.html` exceto `docs/design/local/`, `PRODUCT.md` e a spec).
