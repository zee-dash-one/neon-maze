---
id: neon-maze.achievements-3
title: "Conquistas — implementação (parte 3)"
summary: "Parte 3 de Conquistas — implementação: Configuração de metas; Dados e segurança no Supabase; Perfil e experiência; TODO de feedback de pontuação."
kind: reference
tags: [neon-maze, achievements]
status: stable
updated: 2026-12-11
parent: neon-maze.achievements
---

# Conquistas — implementação (parte 3)

## Contexto

Parte 3 de 3 de [Conquistas — implementação](ACHIEVEMENTS.md). Seções: Configuração de metas; Dados e segurança no Supabase; Perfil e experiência; TODO de feedback de pontuação; Arquivos e ativação; Decisões de produto adotadas.

## Configuração de metas

Os números ajustáveis ficam em [`src/achievements/config.json`](../src/achievements/config.json). Cada slug pode declarar `cleared`, `peak`, `tunnels`, `captures`, `gameOvers` ou `penaltyGreaterThan`, além de `deaths` quando a conquista exige uma partida sem mortes. O tracker de feedback imediato e o backend SQLite usado em desenvolvimento leem esse mesmo arquivo, então é possível experimentar valores sem alterar a lógica TypeScript.

O Supabase continua validando as conquistas no servidor. Depois de escolher os valores finais, replique-os na migration `003_achievements.sql` antes de publicar, para que o RPC online e o cliente não tenham metas diferentes.

## Dados e segurança no Supabase

Implementado em `003_achievements.sql`:

1. `achievement_definitions(slug PRIMARY KEY, family_key, tier, badge_key, exclusive, active, sort_order)` define o catálogo. `family_key` agrupa Phantom, Circuit e Spark; `tier` ordena os níveis. Nome e descrição ficam nos arquivos de idioma do app por `slug`. As regras de concessão são código SQL revisado e versionado.
2. `player_achievements(user_id, slug, awarded_at)` guarda os títulos comuns, com chave única `(user_id, slug)`. `exclusive_holders(slug PRIMARY KEY, user_id, awarded_at)` guarda o titular exclusivo, com uma única linha possível por conquista. A função de concessão consulta `achievement_definitions.exclusive`. A leitura do perfil combina as duas tabelas.
3. `achievement_events(user_id, run_id, sequence, kind, payload, received_at)` recebe eventos com chave única `(user_id, run_id, sequence)`. `achievement_runs` mantém contadores por partida de telas, mortes, pico, túneis e capturas da energia atual. `noob_runs` guarda os Game Overs elegíveis de partidas distintas. A RPC aceita até 32 eventos por chamada e até 1.000 eventos por minuto por usuário; uma sequência com lacuna ou conteúdo conflitante é rejeitada.
4. `achievement_candidates(candidate_id, slug, user_id, qualified_at)` registra todos os qualificados às exclusivas, inclusive os que não ganharam. A ordenação estável por `candidate_id` permite transferir o título após exclusão de conta.
5. `leaderboard_daily_leaders(day_utc PRIMARY KEY, user_id, score, captured_at)` guarda o histórico necessário para King. A função `private.capture_daily_leader` lê o ranking e é idempotente por data. A migration `004_king_cron.sql` instala o job de banco para 23:59 UTC; requer a extensão Supabase Cron habilitada no projeto.
6. RLS permite ler catálogo ativo e as conquistas concedidas; dados privados de progresso e eventos não são acessíveis por tabelas REST. O cliente não faz `INSERT` direto em títulos, candidatos nem snapshots. `submit_achievement_events` deduplica, valida, atualiza contadores e concede títulos sob lock/transação. `my_achievement_candidates` mostra apenas a posição da conta autenticada. Um trigger realoca exclusivas após exclusão de usuário.

**Limite de confiança:** o jogo é Canvas 2D e funciona offline. Um navegador modificado pode fabricar eventos; validação de faixa, ordem, duração e limite de taxa reduz abuso simples, mas não comprova conquistas competitivas. Para exclusivas e King com valor competitivo, definir antes do lançamento se aceitamos essa confiança parcial ou se usaremos replay verificável/servidor autoritativo. O cliente nunca recebe a chave de serviço.

### Identidade dos checkpoints

Cada melhoria de score recebe um `submissionId` próprio para a RPC existente, enquanto o `run_id` continua agrupando a partida no cliente. Eventos de conquista usam `(user_id, run_id, sequence)` e uma fila offline separada que preserva telas, mortes, túneis e capturas. O Game Over de uma run autenticada é enfileirado mesmo com score zero, para contar Noob.

## Perfil e experiência

- Adicionar **Profile** à navegação para contas autenticadas. Para convidados, mostrar uma chamada simples para entrar com Google; não mostrar dados privados nem simular conquistas salvas.
- Cabeçalho com inicial como avatar, apelido, nome da conta Google, e-mail apenas para o dono, recorde do ranking e fase correspondente àquele recorde. Estado de carregamento, falta de conexão e dados em cache são distintos.
- Grade das 18 insígnias, agrupada por família e nível: obtidas coloridas com data; bloqueadas discretas com requisito. Exclusivas mostram o titular atual e a posição de candidato do próprio usuário, se houver. Não divulgar e-mail de outros jogadores.
- Ao atingir a regra durante a partida, tocar a fanfarra e mostrar imediatamente o popup animado, sem esperar o envio. O evento continua pendente até a validação no banco; a confirmação posterior não repete a celebração. Offline, o Perfil exibe “pending verification”. Conquistas exclusivas usam feedback otimista no jogo, mas a titularidade exibida no Perfil continua sendo a decisão do banco.
- Centralizar novos textos em `src/i18n/en.ts` e `src/i18n/pt-BR.ts` para manter os dois idiomas atuais.

## TODO de feedback de pontuação

- [x] Ao atingir uma conquista no jogo, tocar imediatamente uma fanfarra sintetizada e mostrar no canto um popup com a insígnia, nome e animação de vitória; a confirmação posterior do servidor não repete o popup. Múltiplas conquistas entram em sequência e respeitam `prefers-reduced-motion`.
- [x] Ao coletar energia, fruta ou capturar um eco, mostrar `+valor` subindo sobre o personagem por cerca de um segundo. Centelhas pequenas de 10 pontos não geram texto para preservar a leitura do labirinto.
- [ ] Ajustar valores, duração e paleta dos popups com teste de usabilidade em telas pequenas.

## Arquivos e ativação

1. Execute `003_achievements.sql` no Supabase após as migrations 001/002. Em seguida, habilite Supabase Cron e execute `004_king_cron.sql`.
2. Publique o frontend. `src/game/engine.ts` emite eventos sem chamar rede; `src/services/network.ts` mantém fila local por usuário e confirma concessões após resposta do banco. `src/achievements/catalog.ts` contém textos e SVGs originais; `src/main.ts` exibe o Perfil.
3. Confirme uma partida autenticada, uma conquista simples, a fila offline, e a leitura do Perfil. Teste exclusivas com contas de teste antes da corrida oficial, pois o primeiro evento aceito define o titular.
4. Acompanhe o histórico do job no painel Supabase Cron. Um dia sem snapshot não avança a sequência do King.

## Decisões de produto adotadas

1. **King:** 30 dias UTC consecutivos na liderança, com posse permanente depois da conquista. Um vencedor por mês não é exigido.
2. **Exclusivas:** First Light, Light Bringer e Neon Pioneer; o próximo candidato qualificado herda quando a conta titular é apagada.
3. **Phantom:** o mesmo eco pode voltar assustado durante o orbe atual; a energia dura 14 segundos e a reentrada após voltar à casa usa espera de 0,35 segundo. A captura continua sujeita ao limite de tempo conferido pelo banco.
4. **Confiança:** os eventos são validados por ordem, limites e conta autenticada, mas um cliente alterado ainda pode forjá-los. A implementação atual é adequada a um jogo casual; exclusivas de valor competitivo exigiriam replay verificável ou servidor autoritativo.
5. **Retroatividade:** começar a contar na data de ativação, sem atribuição pelas partidas antigas.
