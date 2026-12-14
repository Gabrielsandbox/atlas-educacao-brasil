# Modelo de dados

O schema está em `supabase/migrations/`. Este documento explica as decisões; a definição exata é o SQL.

## Referência de mercado

- **data_sources**: catálogo das fontes (INEP, FNDE, IBGE…).
- **territories**: `BR` e as 27 unidades da federação.
- **indicators**: definição de cada indicador (slug, nome, segmento, unidade, fonte).
- **observations**: um valor por indicador, território, ano e dimensão.

A dimensão é o corte dentro do indicador: `total`, `publica`, `privada`, `ead`, `presencial`, `anos_iniciais` e assim por diante. Um indicador novo ou um corte novo não exige mudança de schema.

Cada observação carrega um `status`:

| Status | Significado |
|---|---|
| `oficial` | Valor publicado pela fonte. |
| `aproximado` | Arredondado ou em ordem de grandeza. |
| `estimativa` | Projeção da própria fonte, sem fechamento. |
| `reconstrucao` | Série remontada de notas estatísticas antigas. |

## Feed

- **feed_sources**: feeds RSS lidos pela ingestão.
- **stories**: um assunto, que agrupa matérias de fontes diferentes sobre o mesmo fato. Tem busca textual em português (`search`).
- **articles**: uma matéria de uma fonte, ligada ao assunto. A URL é única.
- **feed_runs**: registro de cada execução da ingestão.

## Usuário

- **saved_stories**: assuntos que o usuário guardou. O nome de exibição fica nos metadados do Supabase Auth.

## Acesso

Todas as tabelas têm RLS. O papel `anon` não lê nada. Usuários autenticados leem os dados de referência e o feed e só alteram os próprios salvos. O pipeline escreve os dados de referência com a conexão direta do Postgres; a Edge Function escreve o feed como `service_role`.

## Atualização

- Indicadores: `data/curated/atlas.json` → pipeline → banco. Os dados do INEP saem uma vez por ano.
- Feed: a cada 20 minutos, pelo pg_cron.
