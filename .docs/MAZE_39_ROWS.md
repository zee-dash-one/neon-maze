---
id: neon-maze.maze-39-rows
title: "Labirinto de 39 linhas e layout sem distorção"
summary: "Documento: Labirinto de 39 linhas e layout sem distorção."
kind: reference
tags: [neon-maze, maze, rows]
status: stable
updated: 2026-12-11
parent: neon-maze
---

# Labirinto de 39 linhas e layout sem distorção

## Contexto

Labirinto de 39 linhas e layout sem distorção Seções: Objetivo, Abordagens consideradas, Medição antes de alterar, Entrega 1: layout, Entrega 2: 39 linhas, Testes.

## Objetivo

Mais 8 linhas no labirinto (28×31 → 28×39), sem esticar. No celular em retrato, o tabuleiro encosta no topo e nas laterais; as infos ficam embaixo, e esse espaço aceita o joystick. Não mudam: regras do gerador, 4 energias, 14 s de energia, velocidades, banco e placar.

## Abordagens consideradas

- Só layout, com 31 linhas: não atende ao pedido de mais blocos.
- **Layout e depois 39 linhas, iguais em todos os aparelhos: escolhida.**
- 41 linhas: menos espaço para os dedos em telas 16:9 e no Safari.
- Altura por aparelho: descartada, dificuldade e pontuação diferentes no mesmo placar.
- 40 ou 42 linhas: a malha exige altura ímpar.

## Medição antes de alterar

Base `e34afb1`: `pnpm check`, `pnpm build` e `pnpm test:browser` passaram. Cópia parametrizada do gerador, 20.000 seeds por altura:

| Linhas | Falhas | Aprovadas na 1ª tentativa | Itens (mín / média / máx) |
|---|---|---|---|
| 31 | 0 | 100% | 456 / 465 / 476 |
| 39 | 0 | 100% | 578 / 589 / 602 |

## Entrega 1: layout

Arquivos: `src/style.css`, `src/main.ts`, `src/services/controls.ts`, `src/game/renderer.ts`, `tests/browser/layout.spec.ts`.

- Proporção derivada das dimensões do labirinto, sem número fixo no CSS.
- Retrato: tabuleiro no topo, reserva inferior mínima de 112 px, safe areas.
- Paisagem (4:3 ou mais larga): tabuleiro em toda a altura, infos ao lado.
- No modo foco, o toque começa em qualquer área, exceto botões e tela de pausa.
- Avisos saem de cima do labirinto no retrato.

## Entrega 2: 39 linhas

Arquivos: `src/game/{maze,engine,pathfinding,renderer}.ts`, testes, `README.md`.

| Item | 31 | 39 |
|---|---|---|
| Casa | y=16 | y=20 |
| Túneis | 7 e 23 | 9 e 29 |
| Spawn | y=27 | y=35 |
| Frutas | 70 e 170 | 90 e 215 |

## Testes

Suíte completa antes, após a entrega 1 e após a 2. As regras do gerador e as 1.200 seeds não são afrouxadas. Navegador: proporção, encosto, espaço inferior e toque em celulares, tablet, desktop e paisagem. Aparelhos físicos (safe areas e Safari) ficam para o smoke do responsável.

## Riscos

- Telas cerca de 27% mais longas; sem mortes fica mais difícil.
- Recordes antigos ficam mais fáceis de superar: placar único, sem separação de temporada.
- Limite de 25.000 × tela continua suficiente no uso normal; em teoria, recapturas já podiam passar dele.
- Abas abertas usam a versão antiga até fechar.

## Rollback

Sem migration e sem mudança de dados. Reverter a entrega 2 devolve as 31 linhas e mantém a correção de layout; a 1 pode ser revertida em seguida.

## Relação com o plano mobile

`docs/MOBILE_FULLSCREEN.md` (ainda fora da `main`) propõe quadro 9:16 centralizado, infos no topo e toque só no canvas. Este plano substitui esses três pontos. Inclinação continua fora do escopo.
