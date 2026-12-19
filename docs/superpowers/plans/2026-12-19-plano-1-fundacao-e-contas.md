# Plano 1: Fundação e contas (implementação)

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Ao fim deste plano, a fundação do app está no ar. Cada pessoa consegue:
- criar conta, entrar e recuperar a senha;
- entrar no ministério de louvor por código de convite.

O líder consegue:
- aprovar membros e definir as funções de cada um;
- remover membros;
- gerar um link de nova senha;
- trocar o código de convite.

Tudo isso funciona publicado: API no Cloud Run, banco no Neon e site no Cloudflare Pages.

**Architecture:** Monorepo com duas pastas:
- `backend/`: API em FastAPI, com SQLAlchemy 2 (síncrono, psycopg 3) e migrações em Alembic. Sessão por cookie httpOnly, com token opaco guardado como hash no Postgres. E-mail enviado por SMTP do Gmail.
- `frontend/`: PWA em React + TypeScript, feita com Vite.

O site e a API ficam na **mesma origem**. Todas as rotas da API começam com `/api`:
- em desenvolvimento, o proxy do Vite repassa `/api` para a API;
- em produção, uma Pages Function do Cloudflare repassa `/api/*` para o Cloud Run.

**Tech Stack:**
- Back-end: Python 3.12, FastAPI, SQLAlchemy 2, Alembic, psycopg 3, pydantic-settings, `pydantic[email]`, `pwdlib[argon2]`, pytest e ruff.
- Front-end: Node 24, Vite, React, TypeScript, react-router-dom, vite-plugin-pwa, Vitest e Testing Library.
- Banco: Postgres 17 (Docker local e Neon em produção).

**Spec:** `docs/superpowers/specs/2026-12-18-hallel-mvp-louvor-design.md` (seções 1 a 4.1, 5, 7 e 8). Este é o primeiro de 6 planos: (1) fundação e contas, (2) repertório e cifras, (3) cultos e escalas, (4) trocas e avisos, (5) áudio, (6) lançamento.

## Global Constraints

**Infraestrutura e custo:**
- Custo mensal: **R$ 0**. Nenhuma etapa pode exigir plano pago.
- O repositório é **público**. Nenhum segredo vai para o código: `.env` fica no `.gitignore` e só o `.env.exemplo` é commitado.

**API:**
- Todas as rotas começam com `/api`. A API só aceita e devolve JSON.
- Fuso horário: `America/Sao_Paulo`. As datas e horas são gravadas em UTC (`timestamptz`).
- Na API, os identificadores ficam em português e sem acento (`pessoa`, `ministerio`, `funcao`).
- Mensagens ao usuário em pt-BR, com estes textos exatos:
  - **401:** "Entre na sua conta para continuar."
  - **Login inválido:** "E-mail ou senha incorretos."
  - **429:** "Muitas tentativas. Tente de novo em 15 minutos."
  - **E-mail repetido (409):** "Já existe uma conta com este e-mail."
  - **Código inválido (404):** "Código de convite não encontrado."
  - **Link de senha inválido (400):** "Este link já foi usado ou expirou. Peça um novo."
  - **Não é líder (403):** "Só o líder do ministério pode fazer isso."

**Contas e acesso:**
- Papéis: só `lider` e `membro`. Status do membro: `pendente`, `ativo` ou `removido`.
- Funções padrão do louvor: `Baixo`, `Violão`, `Teclado`, `Bateria`, `Vocal` e `Ministração`.
- Senha com no mínimo 8 e no máximo 128 caracteres. O e-mail é salvo sem espaços nas pontas e em minúsculas.
- Sessão: cookie `hallel_sessao` (httpOnly, SameSite=Lax, Secure configurável) que vale por 180 dias.
- Link de nova senha:
  - por e-mail, vale 60 minutos;
  - gerado pelo líder, vale 24 horas;
  - em qualquer caso, só pode ser usado uma vez.
- Limite de login: depois de 5 falhas para o mesmo e-mail em 15 minutos, o login responde 429.

**Acessibilidade (anti-objetivo da spec: o app não pode ficar difícil para os mais velhos):**
- fonte base de 18px;
- botões e campos com pelo menos 48px de altura;
- contraste AA;
- um objetivo principal por tela.

## Review Focus

Estes são os casos que a spec implica, mas que nenhum outro teste cobre. Cada um ganhou um teste na tarefa responsável:

1. **E-mail com maiúsculas ou espaços:** "  Joao@Gmail.com " no cadastro e "joao@gmail.com" no login são a mesma conta (Tarefa 4).
2. **Código de convite digitado "do jeito do celular":** minúsculas, espaços ou hífen, como "ab3k-9xq2", são aceitos (Tarefa 6).
3. **Pessoa que já é do ministério e usa o código de novo:**
   - quem está pendente continua pendente;
   - quem está ativo continua ativo;
   - quem foi removido volta para pendente.

   Em nenhum caso o app cria um segundo vínculo (Tarefa 7).
4. **Link de nova senha usado duas vezes** (clique duplo ou link antigo no WhatsApp): o segundo uso dá 400 com a mensagem certa, e a senha continua a do primeiro uso (Tarefa 5).
5. **Líder agindo fora do que pode:** remover a si mesmo, mexer num membro de outro ministério ou aprovar alguém que não está pendente são recusados (Tarefa 7).

---

## Estrutura de arquivos

```
docker-compose.yml                  Postgres 17 local (dev e testes), porta 5433
docker/initdb/criar-teste.sql       cria o banco hallel_test
.github/workflows/ci.yml            testes de backend e frontend
docs/deploy.md                      passo a passo do deploy e das contas
backend/
  pyproject.toml  alembic.ini  Dockerfile  .env.exemplo
  migrations/env.py  migrations/versions/0001_contas_e_ministerios.py
  src/hallel/
    config.py          Settings (pydantic-settings)
    db.py              engine, Base, get_db
    relogio.py         agora() — único ponto de leitura do relógio
    main.py            create_app(), /api/saude
    email/mailer.py    Mailer (Protocol), SmtpMailer, MailerMemoria, get_mailer
    contas/            modelos, seguranca, esquemas, servico, dependencias, rotas
    ministerios/       modelos, codigo, esquemas, servico, permissoes, rotas
    cli.py             criar-ministerio
  tests/
    conftest.py
    contas/  ministerios/  test_cli.py  test_saude.py
frontend/
  vite.config.ts  index.html  package.json
  functions/api/[[path]].ts         proxy da Pages Function
  public/                           ícones da PWA
  src/
    main.tsx  App.tsx
    estilos/tokens.css  estilos/base.css
    api/cliente.ts
    sessao/SessaoContexto.tsx  sessao/RotaProtegida.tsx
    paginas/  Entrar, Cadastro, EsqueciSenha, RedefinirSenha,
              EntrarMinisterio, AguardandoAprovacao, Inicio, lider/Membros
    componentes/  Campo, Botao, Aviso
  src/**/*.test.tsx
```

---

### Tarefa 1: Esqueleto do backend com banco de testes

**Files:**
- Create: `docker-compose.yml`, `docker/initdb/criar-teste.sql`, `.gitignore`
- Create: `backend/pyproject.toml`, `backend/.env.exemplo`, `backend/src/hallel/{__init__,config,db,relogio,main}.py`
- Test: `backend/tests/conftest.py`, `backend/tests/test_saude.py`

**Interfaces:**
- Produces:
  - `hallel.config.Settings` e `get_settings() -> Settings` (com `lru_cache`). Campos e valores padrão:
    - `database_url: str`
    - `app_url: str = "http://localhost:5173"`
    - `cookie_seguro: bool = True`
    - `smtp_host: str = "smtp.gmail.com"`
    - `smtp_porta: int = 587`
    - `smtp_usuario: str = ""`
    - `smtp_senha: str = ""`
    - `email_remetente: str = ""`
  - `hallel.db`:
    - `Base` (DeclarativeBase);
    - `engine`;
    - `SessionLocal`;
    - `get_db() -> Iterator[Session]`.
  - `hallel.relogio.agora() -> datetime`: devolve UTC com fuso. O código de serviço sempre chama `relogio.agora()` pelo módulo, para que os testes possam fazer monkeypatch.
  - `hallel.main.create_app() -> FastAPI` e `app = create_app()`.
  - Fixtures do `tests/conftest.py`:
    - `db: Session` (cada teste roda numa transação que é desfeita no final);
    - `client: TestClient` (com `get_db` sobrescrito);
    - `mailer: MailerMemoria` (fica pronto na Tarefa 5).

- [ ] **Step 1: Infra local.**
  - O `docker-compose.yml` sobe o serviço `postgres` com a imagem `postgres:17`, porta `5433:5432`, `POSTGRES_USER=hallel`, `POSTGRES_PASSWORD=hallel` e `POSTGRES_DB=hallel`.
  - O volume `./docker/initdb` é montado em `/docker-entrypoint-initdb.d`, e o `criar-teste.sql` contém `CREATE DATABASE hallel_test;`.
  - O `.gitignore` cobre `.env`, `.venv/`, `__pycache__/`, `node_modules/`, `dist/`, `*.docx`, `*.mp3` e `*.m4a`. Áudio e cifra nunca entram no repositório.

  Run: `docker compose up -d postgres && docker compose exec postgres psql -U hallel -lqt | cut -d'|' -f1`
  Expected: a lista mostra `hallel` e `hallel_test`.

- [ ] **Step 2: Projeto Python.**
  - O `pyproject.toml` usa layout `src/`. Dependências: `fastapi`, `uvicorn[standard]`, `sqlalchemy>=2`, `alembic`, `psycopg[binary]>=3.2`, `pydantic-settings`, `pydantic[email]` e `pwdlib[argon2]`.
  - Extra `dev`: `pytest`, `httpx` e `ruff`.
  - Configuração do ruff com `line-length = 100`.
  - O `.env.exemplo` lista todos os campos de `Settings`, com valores de mentira.

  Run: `cd backend && python3 -m venv .venv && . .venv/bin/activate && pip install -e '.[dev]'`
  Expected: termina sem erro.

- [ ] **Step 3: Escrever o teste que falha.**

```python
# tests/test_saude.py
def test_saude_responde_ok_e_banco_acessivel(client):
    r = client.get("/api/saude")
    assert r.status_code == 200
    assert r.json() == {"status": "ok", "banco": "ok"}
```

  O `conftest.py` faz o seguinte:
  - define `DATABASE_URL` como `postgresql+psycopg://hallel:hallel@localhost:5433/hallel_test`, ou como o valor de `DATABASE_URL_TESTE` se ele existir;
  - no início da sessão de testes, roda `alembic upgrade head` (ainda não há migração, então isso só cria a `alembic_version`);
  - a fixture `db` abre uma conexão e uma transação, e cria a `Session(bind=conn, join_transaction_mode="create_savepoint")`;
  - no final de cada teste, faz rollback.

- [ ] **Step 4: Rodar e ver falhar.** Run: `pytest tests/test_saude.py -v`. Expected: FAIL (a rota ou o app ainda não existem).

- [ ] **Step 5: Implementar.**
  - Implementar `config.py`, `db.py`, `relogio.py`, `main.py` e o `alembic.ini` com `migrations/env.py`. O `env.py` lê `get_settings().database_url` e usa `Base.metadata`.
  - `GET /api/saude` executa `SELECT 1` pela `get_db` e devolve `{"status": "ok", "banco": "ok"}`.

- [ ] **Step 6: Rodar e ver passar.** Run: `pytest -v && ruff check .`. Expected: PASS, e o ruff sem erros.

- [ ] **Step 7: Commit.** `git add docker-compose.yml docker .gitignore backend && git commit -m "feat(backend): esqueleto FastAPI com Postgres e testes"`

---

### Tarefa 2: Modelos e migração de contas e ministérios

**Files:**
- Create: `backend/src/hallel/contas/modelos.py`, `backend/src/hallel/ministerios/modelos.py`
- Create: `backend/migrations/versions/0001_contas_e_ministerios.py` (gerada com `alembic revision --autogenerate` e revisada à mão)
- Test: `backend/tests/test_modelos.py`

**Interfaces:**
- Produces: modelos SQLAlchemy, com estas tabelas e colunas.

  **Tabelas de contas:**

  | Modelo | Tabela | Colunas e restrições |
  |---|---|---|
  | `Pessoa` | `pessoas` | `id` (int, chave), `nome` (str 120), `email` (str 254, **único**), `senha_hash` (str), `nascimento` (date), `criado_em` (timestamptz, padrão now) |
  | `Sessao` | `sessoes` | `id`, `pessoa_id` (FK com `ON DELETE CASCADE`), `token_hash` (str 64, **único**), `criado_em`, `expira_em` |
  | `TokenSenha` | `tokens_senha` | `id`, `pessoa_id` (FK com cascade), `token_hash` (**único**), `expira_em`, `usado_em` (pode ser nulo), `origem` (str: `email` ou `lider`) |
  | `TentativaLogin` | `tentativas_login` | `id`, `email` (com índice), `sucesso` (bool), `criado_em` (com índice) |

  **Tabelas de ministérios:**

  | Modelo | Tabela | Colunas e restrições |
  |---|---|---|
  | `Ministerio` | `ministerios` | `id`, `nome`, `codigo_convite` (str 8, **único**) |
  | `Membro` | `membros` | `id`, `pessoa_id` (FK), `ministerio_id` (FK), `papel` (enum `lider`/`membro`), `status` (enum `pendente`/`ativo`/`removido`), `criado_em`. Restrição de unicidade em (`pessoa_id`, `ministerio_id`) |
  | `Funcao` | `funcoes` | `id`, `ministerio_id` (FK), `nome` (str 60). Unicidade em (`ministerio_id`, `nome`) |
  | `MembroFuncao` | `membro_funcoes` | chave composta (`membro_id`, `funcao_id`), ambos com cascade |

  **Relacionamentos:**
  - `Membro.funcoes: list[Funcao]`, pela tabela `membro_funcoes`;
  - `Membro.pessoa`;
  - `Ministerio.funcoes`.

  **Enums Python:**
  - `Papel(StrEnum)`: `LIDER = "lider"`, `MEMBRO = "membro"`;
  - `StatusMembro(StrEnum)`: `PENDENTE`, `ATIVO`, `REMOVIDO`.

- [ ] **Step 1: Escrever os testes que falham.**

```python
def test_email_unico(db): ...          # 2ª Pessoa com mesmo email → IntegrityError no flush
def test_membro_unico_por_ministerio(db): ...   # mesmo (pessoa, ministerio) 2x → IntegrityError
def test_funcao_unica_por_ministerio(db): ...   # mesmo nome no mesmo ministério → IntegrityError;
                                                # mesmo nome em outro ministério → ok
def test_membro_com_varias_funcoes(db): ...     # membro.funcoes = [baixo, vocal]; recarregado → 2 funções
```

- [ ] **Step 2: Rodar e ver falhar.** Run: `pytest tests/test_modelos.py -v`. Expected: FAIL (import error).

- [ ] **Step 3: Implementar.** Escrever os modelos e gerar a migração 0001. Revisar a migração à mão: os enums do Postgres precisam ser criados e, no `downgrade`, removidos.

- [ ] **Step 4: Rodar e ver passar.**
  - Run: `pytest -v`. Expected: PASS.
  - Run: `alembic downgrade base && alembic upgrade head`, apontando para o `hallel_test`. Expected: sem erro.

- [ ] **Step 5: Commit.** `git commit -m "feat(backend): modelos e migração de contas e ministérios"`

---

### Tarefa 3: Senhas e tokens

**Files:**
- Create: `backend/src/hallel/contas/seguranca.py`
- Test: `backend/tests/contas/test_seguranca.py`

**Interfaces:**
- Produces:
  - `hash_senha(senha: str) -> str`: usa `PasswordHash.recommended()` do pwdlib (argon2).
  - `verificar_senha(senha: str, senha_hash: str) -> bool`.
  - `verificar_senha_ficticia(senha: str) -> None`: verifica contra um hash fixo, para que o login de um e-mail inexistente leve o mesmo tempo que o de um e-mail existente.
  - `novo_token() -> str`: `secrets.token_urlsafe(32)`.
  - `hash_token(token: str) -> str`: sha256 em hexadecimal, com 64 caracteres.

- [ ] **Step 1: Escrever os testes que falham.**

```python
def test_hash_e_verificacao():
    h = hash_senha("louvor123")
    assert h.startswith("$argon2") and verificar_senha("louvor123", h)
    assert not verificar_senha("louvor124", h)

def test_tokens_sao_unicos_e_hash_deterministico():
    a, b = novo_token(), novo_token()
    assert a != b and len(a) >= 43
    assert hash_token(a) == hash_token(a) and len(hash_token(a)) == 64 and hash_token(a) != a
```

- [ ] **Step 2: Rodar e ver falhar.** Run: `pytest tests/contas/test_seguranca.py -v`. Expected: FAIL.
- [ ] **Step 3: Implementar** em `seguranca.py`.
- [ ] **Step 4: Rodar e ver passar.** Expected: PASS.
- [ ] **Step 5: Commit.** `git commit -m "feat(contas): hash de senha e tokens"`

---

### Tarefa 4: Cadastro, login, logout, `/api/eu` e limite de tentativas

**Files:**
- Create: `backend/src/hallel/contas/{esquemas,servico,dependencias,rotas}.py`
- Modify: `backend/src/hallel/main.py` (incluir o router)
- Test: `backend/tests/contas/test_auth.py`

**Interfaces:**
- Consumes: Tarefas 2 e 3.
- Produces:

  **Esquemas:**
  - `CadastroEntrada`: `nome` (2 a 120 caracteres, sem espaços nas pontas), `email: EmailStr`, `senha` (8 a 128), `nascimento: date`. A data precisa estar entre 1900-01-01 e hoje; fora disso, responde 422.
  - `LoginEntrada`: `email`, `senha`.
  - `PessoaSaida`: `id`, `nome`, `email`, `nascimento`.
  - `MinisterioDoUsuario`: `id`, `nome`, `papel`, `status`, `funcoes: list[FuncaoSaida]`. O status `removido` nunca aparece.
  - `FuncaoSaida`: `id`, `nome`.
  - `EuSaida`: `pessoa: PessoaSaida`, `ministerios: list[MinisterioDoUsuario]`.

  **Serviço:**
  - `normalizar_email(email: str) -> str`;
  - `cadastrar(db, dados: CadastroEntrada) -> Pessoa`: levanta `EmailJaCadastrado`;
  - `autenticar(db, email, senha) -> Pessoa`: levanta `CredenciaisInvalidas` ou `MuitasTentativas`;
  - `criar_sessao(db, pessoa) -> str`: devolve o token puro;
  - `encerrar_sessao(db, token) -> None`;
  - `pessoa_da_sessao(db, token) -> Pessoa | None`: ignora sessões expiradas.

  **Dependências:**
  - `pessoa_atual(request, db) -> Pessoa`: lê o cookie `hallel_sessao` e responde 401 com a mensagem padrão se não houver sessão válida.

  **Ajudantes de teste** no `tests/conftest.py`, usados nas Tarefas 4 a 7:
  - `cadastro(client, **campos) -> Response`: usa como padrão nome "Ana", e-mail "ana@x.com", senha "louvor123" e nascimento "1960-05-02";
  - `login(client, email, senha) -> Response`.

  **Rotas:**

  | Rota | Resposta | O que faz |
  |---|---|---|
  | `POST /api/auth/cadastro` | 201 com `PessoaSaida` | já deixa a pessoa logada (define o cookie) |
  | `POST /api/auth/login` | 200 com `PessoaSaida` | define o cookie |
  | `POST /api/auth/sair` | 204 | apaga a sessão e o cookie |
  | `GET /api/eu` | 200 com `EuSaida` | dados da pessoa logada |

- [ ] **Step 1: Escrever os testes que falham.**

```python
def test_cadastro_loga_e_eu_retorna_pessoa_sem_ministerios(client):
    r = client.post("/api/auth/cadastro", json={"nome": "Ana", "email": "ana@x.com",
                    "senha": "louvor123", "nascimento": "1960-05-02"})
    assert r.status_code == 201 and "hallel_sessao" in r.cookies
    eu = client.get("/api/eu").json()
    assert eu["pessoa"]["email"] == "ana@x.com" and eu["ministerios"] == []

def test_email_normalizado_no_cadastro_e_no_login(client):        # Review Focus 1
    cadastro(client, email="  Joao@Gmail.com ")
    client.post("/api/auth/sair")
    assert client.post("/api/auth/login", json={"email": "joao@gmail.com", "senha": "louvor123"}).status_code == 200

def test_cadastro_email_repetido_409(client): ...   # detail == "Já existe uma conta com este e-mail."
def test_validacoes_cadastro_422(client): ...       # senha "1234567"; nascimento amanhã; nascimento 1899-12-31
def test_login_errado_401_mensagem_generica(client): ...  # email inexistente e senha errada → mesmo detail
def test_bloqueio_apos_5_falhas_em_15_min(client, monkeypatch):
    # 5 falhas → 6ª tentativa (mesmo com senha certa) = 429 "Muitas tentativas. Tente de novo em 15 minutos."
    # avançar relogio.agora em 16 min → login certo = 200
def test_sair_invalida_sessao(client): ...          # depois de sair, GET /api/eu → 401
def test_sessao_expirada_401(client, monkeypatch): ...   # relogio +181 dias → 401
def test_eu_sem_cookie_401(client): ...             # detail == "Entre na sua conta para continuar."
```

- [ ] **Step 2: Rodar e ver falhar.** Run: `pytest tests/contas/test_auth.py -v`. Expected: FAIL.

- [ ] **Step 3: Implementar.**
  - **Limite de tentativas:** contar as linhas de `TentativaLogin` com `sucesso=False` para o e-mail desde `agora - 15min`. Se forem 5 ou mais, levantar `MuitasTentativas` antes de verificar a senha. Toda tentativa grava uma linha.
  - **E-mail inexistente:** chamar `verificar_senha_ficticia`, para o tempo de resposta não revelar se a conta existe.
  - **Cookie:** `max_age = 180 * 24 * 3600`, `secure = settings.cookie_seguro`, `httponly = True`, `samesite = "lax"` e `path = "/"`.

- [ ] **Step 4: Rodar e ver passar.** Run: `pytest -v`. Expected: PASS.
- [ ] **Step 5: Commit.** `git commit -m "feat(contas): cadastro, login, sessão e limite de tentativas"`

---

### Tarefa 5: E-mail e recuperação de senha

**Files:**
- Create: `backend/src/hallel/email/mailer.py`
- Modify: `backend/src/hallel/contas/{servico,rotas,esquemas}.py`, `backend/tests/conftest.py` (fixture `mailer`)
- Test: `backend/tests/contas/test_redefinicao.py`, `backend/tests/test_mailer.py`

**Interfaces:**
- Produces:

  **E-mail:**
  - `class Mailer(Protocol)`: `def enviar(self, para: str, assunto: str, texto: str) -> None`.
  - `SmtpMailer(settings)`: usa `smtplib.SMTP(host, porta)` com `starttls()`, `login(usuario, senha)` e `send_message`.
  - `MailerMemoria`: guarda as mensagens enviadas em `enviados: list[tuple[str, str, str]]`.
  - `get_mailer() -> Mailer`: dependência do FastAPI. Os testes sobrescrevem com `MailerMemoria`.

  **Serviço:**
  - `gerar_token_senha(db, pessoa, origem: Literal["email", "lider"]) -> tuple[str, datetime]`: devolve o token puro e quando ele expira. O token vale 60 minutos quando a origem é `email` e 24 horas quando é `lider`.
  - `solicitar_redefinicao(db, mailer, email) -> None`: não faz nada se o e-mail não existir.
  - `redefinir_senha(db, token, nova_senha) -> None`: levanta `TokenInvalido`. Marca o token como usado e apaga **todas** as sessões da pessoa.
  - `url_redefinicao(token) -> str`: devolve `f"{settings.app_url}/redefinir-senha?token={token}"`.

  **Rotas:**

  | Rota | Resposta | Corpo |
  |---|---|---|
  | `POST /api/auth/esqueci-senha` | sempre 202 | `{email}` |
  | `POST /api/auth/redefinir-senha` | 204 | `{token, senha}` (senha de 8 a 128 caracteres) |

  O e-mail é enviado em `BackgroundTasks`. O assunto é exatamente "Hallel: redefinir sua senha". O texto contém a URL e a frase "O link vale por 60 minutos."

- [ ] **Step 1: Escrever os testes que falham.**

```python
def test_esqueci_email_inexistente_202_sem_envio(client, mailer):
    assert client.post("/api/auth/esqueci-senha", json={"email": "nao@x.com"}).status_code == 202
    assert mailer.enviados == []

def test_fluxo_completo_redefinicao(client, mailer):
    cadastro(client, email="ana@x.com"); client.post("/api/auth/esqueci-senha", json={"email": "ANA@x.com"})
    para, assunto, texto = mailer.enviados[0]
    assert para == "ana@x.com" and assunto == "Hallel: redefinir sua senha" and "60 minutos" in texto
    token = extrair_token(texto)
    assert client.post("/api/auth/redefinir-senha", json={"token": token, "senha": "novaSenha9"}).status_code == 204
    assert client.get("/api/eu").status_code == 401                      # sessões derrubadas
    assert login(client, "ana@x.com", "novaSenha9").status_code == 200

def test_link_usado_duas_vezes(client, mailer):                          # Review Focus 4
    # 1º uso 204 com "senhaUm123"; 2º uso com "senhaDois123" → 400
    # detail == "Este link já foi usado ou expirou. Peça um novo."; login com "senhaUm123" → 200

def test_link_expirado_400(client, mailer, monkeypatch): ...             # relogio +61 min → 400
# extrair_token(texto) é um ajudante local deste arquivo: pega o valor de token= na URL do e-mail
def test_smtp_mailer_monta_mensagem(monkeypatch): ...                    # smtplib.SMTP falso: starttls, login e send_message chamados; From=email_remetente
```

- [ ] **Step 2: Rodar e ver falhar.** Expected: FAIL.
- [ ] **Step 3: Implementar.**
- [ ] **Step 4: Rodar e ver passar.** Run: `pytest -v`. Expected: PASS.
- [ ] **Step 5: Commit.** `git commit -m "feat(contas): recuperação de senha por e-mail"`

---

### Tarefa 6: Código de convite, criação do ministério e CLI

**Files:**
- Create: `backend/src/hallel/ministerios/codigo.py`, `backend/src/hallel/ministerios/servico.py`, `backend/src/hallel/cli.py`
- Test: `backend/tests/ministerios/test_codigo.py`, `backend/tests/test_cli.py`

**Interfaces:**
- Produces:
  - `ALFABETO = "ABCDEFGHJKMNPQRSTUVWXYZ23456789"`: sem 0, O, 1, I e L, para não confundir quem digita.
  - `gerar_codigo() -> str`: 8 caracteres de `ALFABETO`, gerados com `secrets.choice`.
  - `normalizar_codigo(texto: str) -> str`: passa para maiúsculas e remove tudo que não for letra ou número.
  - `FUNCOES_PADRAO = ["Baixo", "Violão", "Teclado", "Bateria", "Vocal", "Ministração"]`.
  - `criar_ministerio(db, nome: str, lider: Pessoa) -> Ministerio`:
    - gera um código único (tenta de novo se houver colisão);
    - cria as funções padrão;
    - cria o `Membro` do líder com `papel=lider` e `status=ativo`.
  - CLI: `python -m hallel.cli criar-ministerio --nome "Louvor" --lider-email EMAIL`. Mostra `Ministério criado. Código de convite: XXXXXXXX`. Se não existir pessoa com esse e-mail, sai com código 1 e a mensagem "Crie a conta do líder no app antes."

- [ ] **Step 1: Escrever os testes que falham.**

```python
def test_codigo_tem_8_do_alfabeto():
    c = gerar_codigo(); assert len(c) == 8 and set(c) <= set(ALFABETO)

def test_normalizar_codigo_aceita_jeito_do_celular():     # Review Focus 2
    assert normalizar_codigo(" ab3k-9xq2 ") == "AB3K9XQ2"

def test_criar_ministerio_com_lider_e_funcoes(db): ...   # 6 funções padrão; líder ativo
def test_cli_cria_e_imprime_codigo(db, capsys): ...      # chama main(["criar-ministerio", ...]) com a sessão de teste
def test_cli_sem_pessoa_sai_com_erro(db, capsys): ...    # SystemExit(1) + mensagem exata
```

  O `cli.main(argv: list[str], db: Session | None = None) -> None` aceita uma sessão injetada para os testes.

- [ ] **Step 2: Rodar e ver falhar.** Expected: FAIL.
- [ ] **Step 3: Implementar.**
- [ ] **Step 4: Rodar e ver passar.** Expected: PASS.
- [ ] **Step 5: Commit.** `git commit -m "feat(ministerios): código de convite, criação e CLI"`

---

### Tarefa 7: Entrada por convite e gestão de membros pelo líder

**Files:**
- Create: `backend/src/hallel/ministerios/{esquemas,permissoes,rotas}.py`
- Modify: `backend/src/hallel/ministerios/servico.py`, `backend/src/hallel/main.py`
- Test: `backend/tests/ministerios/test_entrada.py`, `backend/tests/ministerios/test_gestao.py`

**Interfaces:**
- Consumes:
  - `pessoa_atual` (Tarefa 4);
  - `gerar_token_senha` e `url_redefinicao` (Tarefa 5);
  - `normalizar_codigo` e `gerar_codigo` (Tarefa 6).
- Produces:

  **Permissões:**
  - `exigir_lider(db, pessoa, ministerio_id) -> Membro`: responde 403 com a mensagem padrão se a pessoa não for o líder ativo daquele ministério.

  **Esquemas:**
  - `MembroSaida`: `id`, `pessoa: PessoaSaida`, `papel`, `status`, `funcoes: list[FuncaoSaida]`.
  - `MinisterioLiderSaida`: `id`, `nome`, `codigo_convite`.

  **Rotas:**

  | Rota | Resposta | O que faz |
  |---|---|---|
  | `POST /api/ministerios/entrar` `{codigo}` | 201 com `MinisterioDoUsuario` (status `pendente`) | Código inexistente responde 404 com a mensagem padrão. Regras de reentrada na Review Focus 3. |
  | `GET /api/ministerios/{id}` | `MinisterioLiderSaida` | só o líder |
  | `GET /api/ministerios/{id}/membros?status=pendente\|ativo` | `list[MembroSaida]`, em ordem de nome | só o líder |
  | `GET /api/ministerios/{id}/funcoes` | `list[FuncaoSaida]` | líder ou membro ativo |
  | `POST /api/ministerios/{id}/funcoes` `{nome}` | 201 | só o líder; nome repetido responde 409 |
  | `POST /api/ministerios/{id}/membros/{membro_id}/aprovar` `{funcao_ids}` | `MembroSaida` | só o líder; pelo menos 1 função, todas do mesmo ministério; o membro precisa estar `pendente` (senão 409) |
  | `PUT /api/ministerios/{id}/membros/{membro_id}/funcoes` `{funcao_ids}` | `MembroSaida` | só o líder; pelo menos 1 função |
  | `DELETE /api/ministerios/{id}/membros/{membro_id}` | 204 | só o líder; muda o status para `removido` e limpa as funções; o líder não pode remover a si mesmo (409) |
  | `POST /api/ministerios/{id}/membros/{membro_id}/link-senha` | 201 com `{url, expira_em}` | só o líder; token com origem `lider` (24 horas) |
  | `POST /api/ministerios/{id}/codigo-convite` | 201 com `{codigo}` | só o líder; o código antigo para de funcionar |

  O membro sempre precisa pertencer ao ministério da URL. Se não pertencer, responde 404.

- [ ] **Step 1: Escrever os testes que falham.**

  **Entrada (`test_entrada.py`):**

```python
def test_entrar_com_codigo_fica_pendente(client, ministerio): ...   # 201; GET /api/eu lista status "pendente"
def test_codigo_inexistente_404(client): ...
def test_reentrada_nao_duplica(client, ministerio, db):             # Review Focus 3
    # pendente entra de novo → 201, continua pendente, 1 linha em membros
    # ativo entra de novo → continua ativo, funções mantidas
    # removido entra de novo → volta a pendente
def test_codigo_regenerado_invalida_antigo(client, ministerio): ...
```

  **Gestão (`test_gestao.py`):**

```python
def test_lider_ve_pendentes_e_aprova_com_funcoes(client_lider, ministerio): ...  # status ativo, funções [Baixo, Ministração]
def test_aprovar_exige_funcao_do_mesmo_ministerio(client_lider, ...): ...        # funcao de outro ministério → 422; lista vazia → 422
def test_membro_comum_recebe_403_em_rotas_de_lider(client_membro, ministerio): ...  # detail "Só o líder do ministério pode fazer isso."
def test_limites_do_lider(client_lider, ministerio, outro_ministerio):           # Review Focus 5
    # remover a si mesmo → 409; membro de outro ministério via URL deste → 404;
    # aprovar membro já ativo → 409; líder do outro ministério nas rotas deste → 403
def test_remover_limpa_funcoes_e_some_de_eu(client_lider, ...): ...
def test_link_senha_do_lider_vale_24h(client_lider, ..., monkeypatch): ...      # url contém /redefinir-senha?token=; +23h ok; +25h → 400
def test_criar_funcao_repetida_409(client_lider, ministerio): ...
```

  Fixtures novas no `conftest.py`:
  - `ministerio`: um líder e o ministério criados por `criar_ministerio`;
  - `client_lider`, `client_membro`: clientes já logados;
  - `outro_ministerio`.

- [ ] **Step 2: Rodar e ver falhar.** Expected: FAIL.
- [ ] **Step 3: Implementar.**
- [ ] **Step 4: Rodar e ver passar.** Run: `pytest -v && ruff check .`. Expected: PASS.
- [ ] **Step 5: Commit.** `git commit -m "feat(ministerios): entrada por convite e gestão de membros"`

---

### Tarefa 8: Esqueleto do frontend (PWA, tema acessível, cliente da API e sessão)

**Files:**
- Create: `frontend/` com `npm create vite@latest frontend -- --template react-ts`
- Create:
  - `frontend/src/estilos/{tokens,base}.css`
  - `frontend/src/api/cliente.ts`
  - `frontend/src/sessao/{SessaoContexto,RotaProtegida}.tsx`
  - `frontend/src/componentes/{Campo,Botao,Aviso}.tsx`
  - `frontend/src/App.tsx`
  - `frontend/public/` com ícones de 192px e 512px
- Modify: `frontend/vite.config.ts`
- Test: `frontend/src/api/cliente.test.ts`, `frontend/src/sessao/RotaProtegida.test.tsx`

**Interfaces:**
- Consumes: as rotas `/api/*` das Tarefas 4 a 7.
- Produces:

  **Cliente da API:**
  - `class ApiErro extends Error { status: number; detalhe: string }`;
  - `api<T>(caminho: string, opcoes?: { metodo?: "GET"|"POST"|"PUT"|"DELETE"; corpo?: unknown }): Promise<T>`:
    - usa `fetch("/api" + caminho)` com `credentials: "same-origin"` e JSON;
    - devolve `undefined` quando a resposta é 204;
    - em qualquer outro status que não seja 2xx, lança `ApiErro` com `detalhe = body.detail` quando for texto, ou "Algo deu errado. Tente de novo." nos outros casos.
  - Tipos `Pessoa`, `Funcao`, `MinisterioDoUsuario`, `Eu` e `Membro`, espelhando os esquemas da API.

  **Sessão:**
  - `SessaoProvider` e `useSessao(): { eu: Eu | null; carregando: boolean; recarregar(): Promise<void>; sair(): Promise<void> }`. Carrega `GET /api/eu`. Se receber 401, considera `eu = null`.
  - `<RotaProtegida>`:
    - sem sessão, redireciona para `/entrar?voltar=<rota atual>`;
    - com sessão mas sem ministério ativo, redireciona para `/ministerio/entrar`, ou para `/ministerio/aguardando` se houver um pendente.

  **Configuração:**
  - `vite.config.ts`:
    - `server.proxy["/api"] = "http://localhost:8000"`;
    - `VitePWA({ registerType: "autoUpdate", manifest: { name: "Hallel", short_name: "Hallel", lang: "pt-BR", theme_color, background_color, display: "standalone", icons: [192, 512] } })`;
    - `test: { environment: "jsdom" }`.
  - Dependências dev: `vitest`, `jsdom`, `@testing-library/react`, `@testing-library/user-event` e `@testing-library/jest-dom`. Dependências: `react-router-dom` e `vite-plugin-pwa`.

- [ ] **Step 1: Definir o visual.** Rodar a skill `ui-ux-pro-max` para escolher paleta, tipografia e espaçamentos dentro das Global Constraints (fonte base de 18px, alvos de 48px, contraste AA). O resultado vira as variáveis CSS do `tokens.css`, com modo claro e escuro via `prefers-color-scheme`. `Campo`, `Botao` e `Aviso` usam só essas variáveis. `Campo` sempre tem um `<label>` visível, e `Aviso` usa `role="alert"` para erros.

- [ ] **Step 2: Escrever os testes que falham.**

```ts
test("api lança ApiErro com detail da API", async () => {
  vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(JSON.stringify({ detail: "E-mail ou senha incorretos." }), { status: 401 })));
  await expect(api("/auth/login", { metodo: "POST", corpo: {} })).rejects.toMatchObject({ status: 401, detalhe: "E-mail ou senha incorretos." });
});
test("api devolve undefined em 204", ...);
test("detail não-texto (422) vira mensagem genérica", ...);
test("RotaProtegida sem sessão redireciona para /entrar?voltar=/", ...);
test("RotaProtegida com ministério pendente redireciona para /ministerio/aguardando", ...);
```

- [ ] **Step 3: Rodar e ver falhar.** Run: `cd frontend && npx vitest run`. Expected: FAIL.
- [ ] **Step 4: Implementar.**
- [ ] **Step 5: Rodar e ver passar.** Run: `npx vitest run && npx tsc -b && npm run build`. Expected: PASS, e `dist/` contém `manifest.webmanifest` e `sw.js`.
- [ ] **Step 6: Commit.** `git commit -m "feat(frontend): esqueleto PWA, tema acessível, cliente da API e sessão"`

---

### Tarefa 9: Telas de conta (entrar, cadastro, esqueci e redefinir senha)

**Files:**
- Create: `frontend/src/paginas/{Entrar,Cadastro,EsqueciSenha,RedefinirSenha}.tsx` e os `.test.tsx` correspondentes
- Modify: `frontend/src/App.tsx` (rotas `/entrar`, `/cadastro`, `/esqueci-senha` e `/redefinir-senha`)

**Interfaces:**
- Consumes: `api`, `ApiErro` e `useSessao` (Tarefa 8).

**Comportamento das telas:**
- **Entrar:**
  - campos: e-mail e senha;
  - botão: "Entrar";
  - links: "Esqueci minha senha" e "Criar conta";
  - ao entrar, chama `recarregar()` e vai para `voltar` ou `/`.
- **Cadastro:**
  - campos: nome, e-mail, senha (com botão "mostrar senha") e data de nascimento (`type="date"`);
  - botão: "Criar conta";
  - se houver `?convite=CODIGO`, guarda esse código para usar depois do cadastro.
- **Esqueci minha senha:**
  - campo: e-mail;
  - botão: "Enviar link";
  - depois de enviar, mostra sempre: "Se existir uma conta com esse e-mail, enviamos um link para criar uma nova senha. Confira também a caixa de spam."
- **Redefinir senha:**
  - lê o `token` da URL;
  - campos: nova senha e repetir a senha. Se forem diferentes, mostra "As senhas não são iguais." antes de chamar a API;
  - se der certo, mostra "Senha alterada. Entre com a nova senha." e um botão "Entrar".

**Regras para todas as telas:**
- O erro da API aparece no `Aviso`, com o texto que veio da API.
- O botão fica desabilitado enquanto o pedido está em andamento. Isso evita o clique duplo.

- [ ] **Step 1: Escrever os testes que falham** (com `fetch` substituído por um falso):

```ts
test("Entrar mostra a mensagem da API em erro 401", ...);         // "E-mail ou senha incorretos."
test("Entrar desabilita o botão durante o envio", ...);
test("Cadastro envia nascimento como AAAA-MM-DD e vai para /", ...);
test("Esqueci senha mostra a mesma confirmação para qualquer e-mail", ...);
test("Redefinir bloqueia senhas diferentes sem chamar a API", ...);
test("Redefinir mostra erro de link usado", ...);                  // "Este link já foi usado ou expirou. Peça um novo."
```

- [ ] **Step 2: Rodar e ver falhar.** Expected: FAIL.
- [ ] **Step 3: Implementar.**
- [ ] **Step 4: Rodar e ver passar.** Run: `npx vitest run && npx tsc -b`. Expected: PASS.
- [ ] **Step 5: Commit.** `git commit -m "feat(frontend): telas de conta"`

---

### Tarefa 10: Telas de ministério (entrar por convite, aguardando, início e membros do líder)

**Files:**
- Create: `frontend/src/paginas/{EntrarMinisterio,AguardandoAprovacao,Inicio}.tsx`, `frontend/src/paginas/lider/Membros.tsx` e os testes correspondentes
- Modify: `frontend/src/App.tsx`

**Interfaces:**
- Consumes: as rotas da Tarefa 7, além de `useSessao` e `RotaProtegida`.

**Telas:**
- **`/convite/:codigo`:**
  - sem sessão, redireciona para `/cadastro?convite=CODIGO`;
  - com sessão, chama `POST /ministerios/entrar` e vai para `/ministerio/aguardando`.
- **`/ministerio/entrar`:**
  - campo "Código de convite", que aceita minúsculas e hífen;
  - botão "Entrar no ministério";
  - código inválido mostra a mensagem da API.
- **`/ministerio/aguardando`:**
  - mostra "Pedido enviado. Assim que o líder aprovar, você terá acesso ao ministério.";
  - tem um botão "Atualizar", que chama `recarregar()`.
- **`/` (Início):**
  - mostra "Olá, {primeiro nome}";
  - mostra o cartão "Suas próximas escalas aparecem aqui em breve." (a tela real vem no Plano 3);
  - **só para o líder**, mostra o atalho "Membros", com um contador de pendentes.
- **`/lider/membros`** (só o líder; quem não for líder vai para `/`), dividida em três partes:
  - **Pendentes:** cada pessoa aparece com nome, e-mail e data de nascimento. Há caixas para escolher as funções (pelo menos uma) e o botão "Aprovar".
  - **Ativos:** cada pessoa aparece com nome e funções, e tem estas ações:
    - "Editar funções";
    - "Gerar link de senha", que mostra o link com dois botões: "Copiar" e "Enviar pelo WhatsApp" (`https://wa.me/?text=` com o texto codificado);
    - "Remover", que pede confirmação com a frase "Remover {nome} do ministério?".
  - **Convite:** mostra o código, o link `{origem}/convite/{codigo}` e os botões "Compartilhar convite" (`navigator.share` quando existir, senão copiar) e "Gerar novo código" (com confirmação: "O código atual vai parar de funcionar.").

- [ ] **Step 1: Escrever os testes que falham.**

```ts
test("EntrarMinisterio envia o código como digitado e vai para aguardando", ...);
test("/convite/:codigo sem sessão vai para /cadastro?convite=", ...);
test("Aprovar fica desabilitado sem função marcada", ...);
test("Aprovar envia funcao_ids marcados e move a pessoa para Ativos", ...);
test("Remover pede confirmação e só chama DELETE após confirmar", ...);
test("Link de senha monta URL do WhatsApp com o link codificado", ...);
test("Membro comum em /lider/membros é redirecionado para /", ...);
```

- [ ] **Step 2: Rodar e ver falhar.** Expected: FAIL.
- [ ] **Step 3: Implementar.**
- [ ] **Step 4: Rodar e ver passar.** Run: `npx vitest run && npx tsc -b && npm run build`. Expected: PASS.

- [ ] **Step 5: Testar à mão em ambiente local.**
  1. Subir tudo: `docker compose up -d`, depois `uvicorn hallel.main:app --reload` (com `COOKIE_SEGURO=false`) e `npm run dev`.
  2. Criar a conta do líder no app.
  3. Rodar `python -m hallel.cli criar-ministerio --nome Louvor --lider-email <email>`.
  4. Numa janela anônima, abrir o link do convite, criar a conta de um membro, aprovar e conferir que ele chega ao Início.

  Expected: o fluxo inteiro funciona sem erro no console.

- [ ] **Step 6: Commit.** `git commit -m "feat(frontend): convite, aprovação e gestão de membros"`

---

### Tarefa 11: Integração contínua

**Files:**
- Create: `.github/workflows/ci.yml`

**O que o workflow faz:**
- Roda em `push` e `pull_request` e tem dois jobs.
- **`backend`:**
  - usa o serviço `postgres:17`, com o mesmo usuário e senha do compose e o banco `hallel_test`;
  - `DATABASE_URL_TESTE` aponta para `localhost:5432/hallel_test`;
  - instala o Python 3.12 e roda `pip install -e '.[dev]'`, `ruff check .` e `pytest -v`.
- **`frontend`:** instala o Node 24 e roda `npm ci`, `npx tsc -b`, `npx vitest run` e `npm run build`.

- [ ] **Step 1: Criar o workflow.**
- [ ] **Step 2: Verificar.** Run: `git push -u origin mvp-louvor` (o Matheus autoriza o push), depois `gh run watch`. Expected: os dois jobs verdes.
- [ ] **Step 3: Commit.** `git commit -m "ci: testes de backend e frontend no GitHub Actions"`, junto com o push do Step 2.

---

### Tarefa 12: Deploy gratuito e medição do primeiro acesso

**Files:**
- Create: `backend/Dockerfile`, `frontend/functions/api/[[path]].ts`, `docs/deploy.md`

**Passos manuais do Matheus.** Criar contas não é tarefa do agente. Cada item é registrado no `docs/deploy.md`:
1. **Google Cloud:**
   - criar o projeto `hallel`;
   - vincular uma conta de faturamento (exige cartão);
   - criar um **alerta de orçamento de R$ 1**;
   - instalar o `gcloud` e fazer o login.
2. **Neon:** criar o projeto `hallel` (Postgres 17), na região mais próxima da região do Cloud Run, e copiar a connection string.
3. **Gmail do Hallel:** criar a conta, ativar a verificação em duas etapas e gerar uma senha de app.
4. **Cloudflare:** criar a conta e um projeto no Pages conectado ao repositório no GitHub, com:
   - diretório raiz: `frontend`;
   - comando de build: `npm run build`;
   - pasta de saída: `dist`.

**Interfaces:**
- **Dockerfile:** imagem `python:3.12-slim`. Instala o pacote, expõe a porta `8080` e roda `CMD uvicorn hallel.main:app --host 0.0.0.0 --port ${PORT:-8080}`.
- **Pages Function:** é o código de cola inteiro, por isso vai completo:

```ts
// frontend/functions/api/[[path]].ts
export const onRequest: PagesFunction<{ API_ORIGEM: string }> = async ({ request, env }) => {
  const url = new URL(request.url);
  return fetch(new Request(new URL(url.pathname + url.search, env.API_ORIGEM), request));
};
```

- [ ] **Step 1: Escolher a região do Cloud Run.**
  - Usar `southamerica-east1` se a [página de preços](https://cloud.google.com/run/pricing) confirmar que o nível gratuito vale nela.
  - Senão, usar `us-central1`.
  - Registrar a escolha e o motivo no `docs/deploy.md`.

- [ ] **Step 2: Migrar o banco de produção** a partir da máquina local: `DATABASE_URL=<neon> alembic upgrade head`. Expected: termina na revisão `0001`.

- [ ] **Step 3: Publicar a API.**

  Run: `gcloud run deploy hallel-api --source backend --region <região> --allow-unauthenticated --min-instances 0 --max-instances 2 --set-env-vars DATABASE_URL=...,APP_URL=https://<projeto>.pages.dev,COOKIE_SEGURO=true,SMTP_USUARIO=...,SMTP_SENHA=...,EMAIL_REMETENTE=...`

  O `--max-instances 2` limita o custo caso algo saia do controle.

  Expected: a URL `https://hallel-api-…run.app/api/saude` responde `{"status":"ok","banco":"ok"}`.

- [ ] **Step 4: Publicar o site.** No projeto do Pages, definir a variável `API_ORIGEM` com a URL do Cloud Run e fazer push na branch.

  Expected: `https://<projeto>.pages.dev/api/saude` responde ok, ou seja, o proxy funciona na mesma origem.

- [ ] **Step 5: Criar o ministério de produção.**
  1. Criar a conta do líder pelo site publicado.
  2. Rodar `DATABASE_URL=<neon> python -m hallel.cli criar-ministerio --nome Louvor --lider-email <email>`.
  3. Testar no celular: login, convite, recuperação de senha (e-mail real chegando) e instalação na tela de início (Android e iPhone).

- [ ] **Step 6: Medir o primeiro acesso.** Depois de pelo menos 20 minutos sem uso, rodar `curl -s -o /dev/null -w "%{time_total}\n" https://<projeto>.pages.dev/api/saude` três vezes, e repetir logo em seguida com a API já acordada. Registrar os números no `docs/deploy.md`.

  Expected: o primeiro acesso fica em poucos segundos. Se passar de 10 segundos, registrar e avisar o Matheus antes do Plano 2.

- [ ] **Step 7: Commit.** `git commit -m "deploy: Cloud Run, Neon e Cloudflare Pages com proxy /api"`
