# Deploy do Hallel

Registro da infraestrutura de produção (Plano 1, tarefa 12). Nenhum segredo fica aqui: eles ficam em `.superpowers/deploy.env`, fora do git.

## Visão geral

| Peça | Onde | Detalhe |
|---|---|---|
| Site (PWA) | Cloudflare Pages | Raiz `frontend`, build `npm run build`, saída `dist`. |
| Proxy `/api` | Pages Function | `frontend/functions/api/[[path]].ts` repassa para o Cloud Run. Site e API ficam na mesma origem, sem CORS. |
| API | Cloud Run, serviço `hallel-api` | Projeto `hallel-pibsc`, região `southamerica-east1`. URL: `https://hallel-api-450728671158.southamerica-east1.run.app` |
| Banco | Neon, Postgres 17 | Região AWS São Paulo (`sa-east-1`), conexão direta (sem pooling). |
| E-mail | Gmail `hallelofc@gmail.com` | SMTP com senha de app. |

## Contas (passos manuais do Matheus)

- **Google Cloud** (2026-12-19): conta completa (upgrade feito), projeto `hallel` com ID `hallel-pibsc`, sem organização, vinculado à "Minha conta de faturamento".
  - O orçamento "Hallel R$ 1" alerta em 50, 90 e 100% do custo real, sem descontar créditos, e cobre a conta de faturamento inteira.
  - A conta de faturamento aceitava só 5 projetos. Por isso, o faturamento dos 4 projetos `cs-project-…`, criados pelo assistente Cloud Setup, foi desativado.
- **Neon** (2026-12-20): projeto em AWS São Paulo. A senha do `neondb_owner` foi trocada no mesmo dia, depois de aparecer numa saída de terminal.
- **Gmail** (2026-12-20): `hallelofc@gmail.com`, com verificação em duas etapas e senha de app "Hallel API".
- **Cloudflare** (2026-12-20): conta criada. O projeto do Pages é configurado conforme a seção abaixo.

## Região do Cloud Run: `southamerica-east1`

Escolhida porque a [página de preços](https://cloud.google.com/run/pricing) inclui São Paulo no nível gratuito e porque fica ao lado do Neon em `sa-east-1`. Em 2026-12-20, a página informava:

- **Nível gratuito:** é somado por conta de faturamento e reinicia todo mês. Com cobrança por requisição, cobre 2 milhões de requisições, 180 mil vCPU-segundos e 360 mil GiB-segundos.
- **Tier 2:** São Paulo é Tier 2. O nível gratuito é descontado a preço de Tier 1, e o uso acima dele é cobrado a preço de Tier 2.
- **Ociosidade:** com `min-instances 0`, instâncias paradas não são cobradas.

## Custos indiretos do deploy por código-fonte

- **Cloud Build:** o `gcloud run deploy --source` constrói a imagem no Cloud Build. São 2.500 minutos grátis por mês, num nível promocional que o Google pode mudar.
- **Artifact Registry:** a imagem fica no repositório `cloud-run-source-deploy`, que tem 0,5 GB grátis por conta de faturamento. Cada deploy deixa uma imagem nova.
  - Por isso, o repositório tem uma política de limpeza: mantém as 3 versões mais recentes e apaga as outras depois de 1 dia.

## Comandos

Todos rodam da raiz do repositório. Os segredos são lidos de `.superpowers/deploy.env` por um script, e nunca com `source` do shell. A connection string tem `&`, e o shell a quebra e imprime.

1. **Migrar o banco de produção:** `alembic upgrade head`, em `backend/`, com `DATABASE_URL` do arquivo. Revisão atual: `0001`.
2. **Publicar a API:**

   ```bash
   gcloud run deploy hallel-api --source backend --region southamerica-east1 \
     --allow-unauthenticated --min-instances 0 --max-instances 2 --memory 512Mi \
     --env-vars-file <arquivo temporário gerado do deploy.env>
   ```

   - **Variáveis:** `DATABASE_URL`, `APP_URL`, `COOKIE_SEGURO=true`, `SMTP_USUARIO`, `SMTP_SENHA` e `EMAIL_REMETENTE`. O arquivo temporário é apagado logo depois do deploy.
   - **`--max-instances 2`:** limita o custo caso algo saia do controle.
3. **Trocar uma variável sem reconstruir a imagem:** `gcloud run services update hallel-api --region southamerica-east1 --update-env-vars APP_URL=...`.

## Cloudflare Pages

Em Workers & Pages, criar um projeto do Pages conectado ao repositório `GregArc98/Hallel` com:

- **Branch de produção:** `mvp-louvor` até o merge; depois, `main`.
- **Diretório raiz:** `frontend`.
- **Comando de build:** `npm run build`.
- **Pasta de saída:** `dist`.
- **Variáveis:**
  - `API_ORIGEM` com a URL do Cloud Run, sem barra no final;
  - `NODE_VERSION=24`, a mesma do CI.

## Verificação

| Data | Checagem | Resultado |
|---|---|---|
| 2026-12-20 | `GET /api/saude` direto no Cloud Run | `{"status":"ok","banco":"ok"}`. A primeira chamada levou 0,61 s e a seguinte, 0,10 s. |
| 2026-12-20 | `GET /api/saude` pelo Pages (proxy) | `{"status":"ok","banco":"ok"}`. `/api/eu` sem sessão responde 401, como esperado. |
| 2026-12-20 | Primeiro acesso depois de 21 min parado, conferido nos logs | **6,36 s** no primeiro acesso, dos quais 5,73 s no Cloud Run: a instância e o Neon acordam juntos. Depois, 0,44 s e 0,23 s. Já acordada, de 0,20 a 0,33 s. Fica abaixo do limite de 10 s do plano. |
| 2026-12-20 | Celular: login, recuperação de senha com e-mail real e instalação na tela de início | Funcionaram. |
| 2026-12-20 | Convite de um segundo membro em produção | Funcionou: cadastro, entrada pelo código, aprovação do líder e login. O e-mail foi digitado como `gnail.com` e corrigido direto no banco. Daí veio a pendência de sugerir a correção de domínio no cadastro. |

**Sobre o primeiro acesso:**
- O Neon suspende o banco depois de 5 min sem uso e leva cerca de 1 s para acordar.
- O resto é a instância do Cloud Run subindo do zero.
- Os robôs de varredura que batem no site, como em `/api/v1/config/site`, às vezes acordam a API antes de uma pessoa chegar.
- **Se os 6 s incomodarem:** dá para ativar o `--cpu-boost` na inicialização e mostrar no app uma mensagem de "conectando…" quando a resposta demorar. As duas coisas cabem no Plano 2.
