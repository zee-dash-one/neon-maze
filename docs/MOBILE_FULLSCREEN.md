# Mobile e fullscreen — plano de experiência

Status: documentação inicial. Esta branch não altera HTML, CSS, controles nem permissões do navegador.

## Objetivo

Fazer o jogo parecer criado para celular, mantendo o labirinto como elemento principal. A interface mobile deve exibir somente identidade/login, pontuação essencial, estado da partida e labirinto. Instruções longas, descrição dos ecos, cards editoriais e rodapé saem da tela de jogo.

No desktop, o modo foco continua sendo opcional. No celular, ele é a experiência padrão ao iniciar uma partida, com fallback para um layout que ocupa o viewport quando a Fullscreen API não estiver disponível.

## Proporção e ausência de distorção

O pedido menciona `19:6 (retrato)`. Este plano assume que a intenção é **9:16 em retrato**, a proporção comum de telas móveis. Se a proporção desejada for literalmente 6:19, ela deve virar um token diferente antes da implementação.

Existem duas proporções independentes:

- **Quadro do jogo:** 9:16. Contém HUD, labirinto e controles mínimos.
- **Canvas do labirinto:** 28:31, porque o mapa possui aproximadamente 28×31 tiles. O Canvas nunca é esticado para 9:16.

O quadro usa comportamento equivalente a `object-fit: contain`: fica centralizado e toca primeiro as bordas limitantes do viewport. Em uma tela mais larga, sobram barras laterais; em uma tela mais estreita ou curta, sobra espaço acima e abaixo. As áreas restantes usam o fundo escuro do jogo e não recebem conteúdo importante.

Fórmula de referência para o quadro 9:16:

```css
width: min(100vw, calc(100dvh * 9 / 16));
height: min(100dvh, calc(100vw * 16 / 9));
aspect-ratio: 9 / 16;
```

O Canvas mantém `aspect-ratio: 28 / 31`, `width: 100%`, `height: auto` e limites calculados a partir do espaço restante depois do HUD. Não haverá escala diferente nos eixos X e Y. O renderer continua usando a resolução lógica do mapa e ajusta somente a densidade física para `devicePixelRatio`.

O layout respeita `env(safe-area-inset-top)`, `right`, `bottom` e `left`, incluindo aparelhos com notch, Dynamic Island e barras de gesto. `100dvh` é preferido a `100vh` para acompanhar a barra do navegador móvel.

## Estrutura mobile minimalista

Tela inicial:

- Marca compacta.
- Login Google ou identificação do jogador autenticado e link de saída.
- Recorde local e, quando autenticado, melhor pontuação online.
- Botão principal para iniciar a partida.
- Ranking e configurações ficam em ícones ou menu secundário.
- Textos explicativos, lista de regras, descrição dos ecos e rodapé ficam ocultos abaixo de 760 px.

Tela de jogo:

```text
┌─────────────────────────┐
│  SCORE       SCREEN  08 │  HUD de uma linha
│  012450      BEST 01980 │
├─────────────────────────┤
│                         │
│                         │
│       LABIRINTO         │  Canvas 28:31, sem distorção
│                         │
│                         │
├─────────────────────────┤
│  ● online       ⏸  🔊   │  estado e ações essenciais
└─────────────────────────┘
```

Durante a partida ficam visíveis:

- saldo atual;
- tela atual;
- melhor saldo da partida ou recorde;
- estado online/offline/sincronizando;
- pausa e áudio;
- Canvas.

Mortes, velocidade, próxima penalidade e telas concluídas continuam disponíveis no menu de pausa ou em uma faixa expansível, sem disputar espaço permanente com o labirinto.

## Mensagens e feedback

Em mobile/foco, mensagens são pequenos overlays no canto superior direito da área segura:

- texto de 9–10 px, no máximo duas linhas;
- fundo escuro com 55–65% de opacidade;
- sem ícone grande ou card completo;
- duração aproximada de 1,8 segundo para eventos comuns e 3 segundos para conquistas;
- no máximo três mensagens empilhadas;
- entrada e saída curtas, respeitando `prefers-reduced-motion`;
- nunca cobrir o jogador se ele estiver no quadrante superior direito: o grupo pode trocar para o canto superior esquerdo quando necessário.

Conquistas mantêm som e cor próprios, mas usam o mesmo formato compacto. Sincronização concluída aparece como uma linha discreta. Erros que exigem ação continuam visíveis até o jogador abrir ou dispensar a mensagem.

## Joystick relativo por toque

O primeiro `pointerdown` no Canvas define o centro do joystick. Enquanto o dedo estiver pressionado, a distância e o ângulo em relação a esse centro determinam a direção armazenada no buffer de curva. Ao soltar, o joystick desaparece; o próximo toque cria um novo centro.

Tratamento visual proposto:

- anel externo com 14–20% de opacidade;
- núcleo com 28–35% de opacidade;
- sem `backdrop-filter` forte sobre o labirinto;
- raio visual entre 56 e 68 px, mantendo área de captura maior que a arte;
- zona morta configurável de 12–16 px;
- direção calculada pelo eixo dominante, com histerese para evitar alternância perto das diagonais;
- desaparecimento em 120–180 ms depois de `pointerup` ou `pointercancel`.

O controle aceita um único ponteiro ativo. Um segundo toque não move o centro e pode ser reservado para pausa no futuro. Eventos usam Pointer Events quando disponíveis, com `touch-action: none` apenas sobre o Canvas.

## Controle por inclinação

É tecnicamente possível oferecer controle por inclinação usando `DeviceOrientationEvent`. Ele deve ser **experimental, opcional e desligado por padrão**, pois a disponibilidade, a precisão e o pedido de permissão variam entre navegadores.

Fluxo proposto:

1. Em Configurações, o jogador ativa “Tilt controls”.
2. Um botão explícito “Enable and calibrate” solicita permissão. No iOS, `DeviceOrientationEvent.requestPermission()` precisa acontecer dentro desse clique.
3. O aparelho é mantido na posição confortável; os valores atuais de `beta` e `gamma` viram o ponto neutro.
4. Inclinar a parte superior do aparelho para longe do jogador envia `up`; aproximá-la envia `down`; inclinar para a esquerda ou direita envia a direção correspondente.
5. A direção passa pelo mesmo buffer de curva usado por teclado, gamepad e joystick.

Parâmetros iniciais para teste:

- zona morta: 8°;
- troca de direção: eixo dominante precisa superar o outro por pelo menos 3°;
- filtro exponencial: 0,18 por amostra;
- recalibração ao mudar a orientação da tela ou ao tocar em “Calibrate”;
- pausa automática se a página perder visibilidade;
- taxa de processamento limitada a aproximadamente 30 Hz.

O mapeamento considera o ângulo atual de `screen.orientation`, para esquerda/direita continuarem corretos após girar o aparelho. Não se deve forçar bloqueio de orientação: a API não funciona de forma consistente no Safari e em páginas que não são PWA instaladas.

Se a API não existir, a permissão for negada ou os eventos ficarem indisponíveis, o jogo mantém o joystick touch e mostra uma mensagem curta. Valores brutos do sensor são processados apenas em memória, não são salvos nem enviados ao Supabase.

## Configurações propostas

- Modo de controle mobile: `Touch joystick` ou `Tilt experimental`.
- Sensibilidade da inclinação: baixa, média ou alta; altera zona morta e filtro.
- Botão de recalibração.
- Indicador de suporte/permissão do sensor.
- Alternância de som e volume já existentes.

O modo escolhido fica em `localStorage`. A permissão do sensor não é simulada nem presumida; o navegador decide se ela persiste.

## Comportamento por ambiente

| Ambiente | Entrada no modo foco | Quadro | Controle padrão |
| --- | --- | --- | --- |
| Desktop | Botão explícito | 9:16 centralizado, barras laterais | Teclado/gamepad |
| Celular no navegador | Automática ao iniciar; Fullscreen API quando permitida | 9:16 dentro de `100dvh` | Joystick relativo |
| PWA instalada | Automática, usando área standalone | 9:16 e safe areas | Joystick relativo |
| Celular em paisagem | Mantém 9:16 centralizado sem esticar | Altura limitada, grandes barras laterais | Joystick ou inclinação recalibrada |
| Sensor indisponível | Sem solicitação repetida | Igual ao dispositivo | Joystick relativo |

## Critérios de aceite

- O quadro mantém proporção 9:16 com tolerância máxima de 0,5%, em retrato e paisagem.
- O Canvas mantém proporção 28:31 e tiles quadrados; círculos continuam circulares.
- Nenhum conteúdo importante fica sob notch ou barra de gesto.
- Não há rolagem nem overflow horizontal durante a partida.
- A tela mobile de jogo contém somente HUD essencial, Canvas, estado e ações essenciais.
- O joystick aparece no ponto inicial do toque, acompanha o arrasto e some ao soltar.
- O controle por inclinação nunca bloqueia a partida e sempre possui fallback touch.
- Permissão de orientação é solicitada somente após ação explícita do jogador.
- Pausa, Game Over, conquistas e sincronização continuam acessíveis em todos os modos.
- Offline continua totalmente jogável.

## Plano de implementação posterior

1. Separar o quadro 9:16 do Canvas 28:31 e adicionar testes de proporção.
2. Criar a composição mobile minimalista e validar safe areas nos breakpoints alvo.
3. Ajustar transparência, zona morta e histerese do joystick relativo.
4. Implementar o adaptador opcional de `DeviceOrientationEvent`, permissão e calibração.
5. Adicionar testes unitários do mapeamento de inclinação e testes de navegador do layout.
6. Fazer teste físico em Android Chrome, iPhone Safari e PWA instalada antes de ativar o controle por inclinação como opção estável.

Viewports mínimos de validação: 320×568, 360×800, 390×844, 412×915, 768×1024, 844×390, 1366×768 e 1920×1080.

## Pontos a confirmar antes da implementação

- Confirmar se a proporção pretendida é 9:16 ou literalmente 6:19.
- Decidir se o mobile em paisagem deve manter o quadro retrato ou oferecer uma composição 16:9 própria.
- Decidir quais três números ficam permanentemente no HUD: a proposta inicial é saldo, tela e recorde da partida.
- Validar em aparelho físico se inclinar “para frente” é confortável por partidas longas; o joystick continua sendo a opção principal.
