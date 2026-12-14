# matricula.tech

O hub de tecnologia para quem trabalha com matrículas no Brasil: o censo do seu município, as notícias do dia e um analista que conhece a ficha da instituição.

O produto se chamava Atlas Educação. O repositório, o projeto na Vercel e alguns nomes internos (como `atlas.json` e `askAtlas`) ainda usam o nome antigo.

Sete funções, todas saindo da mesma ficha:

- **Assistente**: analista com memória do que você conta sobre a escola. Usa o Claude pela API da Anthropic, consulta os dados da escola, o censo e o feed no meio da resposta, e aceita pergunta ditada por voz.
- **Lugar**: pessoas na idade e matrículas, na cidade e no estado; os concorrentes ao redor da escola, um a um (Censo Escolar 2025); os nascimentos que formam as próximas turmas de entrada; e a alta das mensalidades por etapa (IPCA).
- **Ações**: o que fazer neste ano, em ordem, com o número que sustenta cada passo.
- **Marketing**: para quem anunciar, o que dizer, onde e com quanta verba.
- **Ferramentas**: o que usar no atendimento e no comercial, pelo tamanho da operação.
- **Descubra**: a tela inicial, que junta a leitura do dia, o mercado e as notícias. O mercado abre com um mapa do Brasil: passar o mouse em um estado mostra a matrícula por etapa, a parte da rede privada, o tempo integral e a população de 0 a 17 anos. Os seis recortes nacionais e "Minha escola" continuam em páginas próprias, e as notícias da Agência Brasil e do G1 Educação vêm agrupadas por assunto, com o briefing da cidade.

Há também landing pública, planos (a escolha fica registrada; ainda não há cobrança), Salvos, busca e catálogo de fontes. Acesso só com login (Supabase Auth, e-mail e senha).

## Como o projeto está organizado

| Pasta | O que tem |
|---|---|
| `src/` | App Next.js (App Router, TypeScript, Tailwind). |
| `src/lib/escola/` | A leitura da escola: regras de lugar, ações, marketing e ferramentas, e o prompt do analista. |
| `src/data/` | Recorte municipal (Censo Escolar 2024 e Censo Demográfico 2022) e coorte da PNAD. |
| `supabase/migrations/` | Schema do Postgres, privilégios e RLS. |
| `supabase/functions/ingest-feed/` | Edge Function que lê os feeds RSS e grava as notícias. |
| `supabase/setup/` | SQL que agenda a ingestão (roda uma vez por projeto). |
| `supabase/seed.sql` | Dados de referência, gerados pelo pipeline. |
| `data/curated/atlas.json` | Fonte única dos números mantidos à mão. |
| `pipeline/` | Pipeline Python que carrega os indicadores no banco. |
| `tests/` | Testes do app e da lógica do feed (vitest). |

## Rodar o app

Requer Node 24 e um projeto no Supabase.

```bash
npm install
cp .env.example .env.local   # preencha a URL e a chave publicável do Supabase
npm run dev
```

Outros comandos: `npm run lint`, `npm run typecheck`, `npm test`, `npm run build`.

## Preparar o Supabase

1. Aplique as migrations de `supabase/migrations/`, na ordem do nome.
2. Carregue os dados de referência: rode `supabase/seed.sql`.
3. Faça o deploy da Edge Function `ingest-feed` com a verificação de JWT desligada (`--no-verify-jwt`). A função se autentica por um segredo próprio, guardado no Vault.
4. Rode `supabase/setup/schedule_ingest.sql`, trocando `<project-ref>` pelo ref do projeto. Ele cria o segredo e agenda a ingestão a cada 20 minutos.
5. Em Authentication > URL Configuration, cadastre a URL do site e `<url>/auth/callback` nas URLs de redirecionamento. O padrão de um projeto novo é `http://localhost:3000`, que já atende o `npm run dev`.

Para e-mails de confirmação e de recuperação de senha em produção, configure um SMTP próprio: o serviço de e-mail padrão do Supabase aceita poucos envios por hora.

## Assistente: Claude, consultas e controle de gasto

O assistente chama o Claude pela API da Anthropic (`src/lib/assistente/`). A resposta chega aos poucos pela rota `/api/assistente`.

- **Modelo**: `claude-opus-5-5` por padrão. `ANTHROPIC_MODEL` troca o modelo (por exemplo `claude-sonnet-5-5` ou `claude-haiku-5-5`, mais baratos) e `ANTHROPIC_EFFORT` troca o esforço (`low`, `medium`, `high`).
- **Consultas**: no meio da resposta o analista pode consultar os dados integrados em qualquer corte, outro município, a série de um indicador por estado e as notícias antigas do feed. Ele também guarda no dossiê o que a pessoa conta sobre a escola.
- **Voz**: o microfone do campo de pergunta usa o reconhecimento de fala do navegador (Chrome, Edge e Safari). A API do Claude não recebe áudio; o que vai para o modelo é o texto.
- **Gasto**: cada pergunta é registrada em `ai_usage` com os tokens e o custo. A tabela `ai_limits` guarda três tetos: gasto mensal por conta, gasto mensal de todas as contas e perguntas por dia. Passou do teto, o assistente para de responder e explica quando volta. A conta vê o próprio uso em **Conta**.
- **Segredo do servidor**: `AI_USAGE_SECRET` prova ao banco que a gravação de uso veio do servidor. O banco guarda só o hash. O passo a passo, a mudança dos tetos e a consulta de gasto por conta estão em `supabase/setup/assistant_secret.sql`.

A fatura que vale é a do console da Anthropic. O custo gravado aqui é calculado pela tabela de preços em `src/lib/assistente/pricing.ts`, que precisa acompanhar a tabela pública.

## Integrações: os sistemas da instituição como fonte de dados

O usuário cria uma integração em **Integrações**, recebe uma chave e o sistema dele passa a enviar os dados:

```bash
curl -X POST https://<site>/api/v1/matriculas \
  -H "Authorization: Bearer mt_..." \
  -H "Content-Type: application/json" \
  -d '{"registros":[{"id":"M-1001","turma_id":"T-3A","ano_letivo":2026,"etapa":"fundamental_1","turno":"manha","situacao":"ativa"}]}'
```

- Quatro conjuntos: `turmas`, `matriculas`, `interessados` e `cobrancas`. O contrato de cada um está em `src/lib/integracoes/schema.ts` e na própria tela.
- Até 1.000 registros por chamada. Reenviar o mesmo `id` atualiza o registro.
- Só os campos do contrato são gravados. Nome, documento e contato são descartados na entrada: o banco não guarda dado que identifique aluno ou responsável.
- Os dados aparecem em **Dados da escola** e entram, agregados, no contexto do assistente.
- Conectores por OAuth ainda não existem: cada um depende de credenciais de aplicativo no sistema de origem.

## Pipeline de dados

```bash
cd pipeline
python -m venv .venv && .venv/Scripts/activate   # no Linux/macOS: source .venv/bin/activate
pip install -e ".[dev]"
pytest -q

python -m atlas_pipeline seed --out ../supabase/seed.sql   # regenera o seed a partir de data/curated/atlas.json
python -m atlas_pipeline seed --apply                      # aplica direto no banco (exige DATABASE_URL e o extra [db])
python -m atlas_pipeline basedosdados --year 2024 --apply  # agregados por UF da Base dos Dados (extra [bd])
```

Para mudar um número, edite `data/curated/atlas.json` e regenere o seed. O CI falha se os dois divergirem.

A extração da Base dos Dados exige `gcloud auth application-default login` e `GCP_BILLING_PROJECT`. As consultas vieram do protótipo e ainda não foram conferidas contra o schema atual da Base dos Dados.

## Publicação

O app é um projeto Next.js padrão: importe o repositório na Vercel e defina as variáveis de `.env.example`. O assistente só responde com `ANTHROPIC_API_KEY` e `AI_USAGE_SECRET` definidas no servidor (veja a seção Assistente).
