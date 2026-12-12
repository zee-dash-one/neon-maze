---
id: neon-maze.achievements-1
title: "Conquistas — implementação (parte 1)"
summary: "Parte 1 de Conquistas — implementação: Regras do produto."
kind: reference
tags: [neon-maze, achievements]
status: stable
updated: 2026-12-11
parent: neon-maze.achievements
---

# Conquistas — implementação (parte 1)

## Contexto

Parte 1 de 3 de [Conquistas — implementação](ACHIEVEMENTS.md). Seções: Regras do produto.

## Regras do produto

- Conquistas pertencem ao usuário autenticado. Partidas como convidado continuam locais e não são convertidas em conquistas ao entrar depois.
- Uma conquista permanente aparece uma vez por usuário, com data de obtenção. O perfil mostra apelido, nome, e-mail e inicial como avatar, recorde do ranking, total de conquistas e grade de insígnias obtidas e bloqueadas. E-mail e demais dados da conta só aparecem para o próprio usuário.
- Nomes e descrições são textos traduzíveis; a chave estável (`slug`) é usada no banco e no código. Ícones SVG originais, feitos com formas geométricas neon, são a primeira opção: pequenos, leves e nítidos em qualquer tela. `badge_key` aponta para um ícone conhecido pelo frontend, sem aceitar SVG/HTML arbitrário vindo do banco.
- Conquistas exclusivas têm **um titular por vez**. A primeira qualificação recebida e validada pelo servidor ganha. Outros qualificados entram em lista de espera; se o titular tiver a conta removida, o próximo candidato mais antigo recebe a insígnia. Uma simples saída do ranking não remove a conquista.
- Nada é concedido retroativamente na primeira versão: os contadores começam quando a funcionalidade entrar em produção. Isso evita inferir mortes, uso de túneis ou combos a partir da tabela `scores`, que só guarda o melhor resultado.
