---
slug: 013-contributing
locale: pt-BR
sourceCommit: ce35021
status: machine-translated
---

# 013 — Contribua com ideias, sugestões e código

**Resumindo.** O Hey Listen é gratuito e de domínio público, e contribuições de qualquer tamanho são bem-vindas: um relato de bug, uma sugestão de recurso ou uma alteração no código por meio de um pull request. Você pode trabalhar manualmente ou delegar a tarefa a um agente de IA — o repositório está estruturado para ambas as opções.

## Relate um problema ou sugira um recurso

Abra um [relato de problema](https://github.com/anvlkv/hey-listen/issues). Um relato útil deve incluir o que você fez, o que esperava, o que aconteceu e a versão do aplicativo, que pode ser encontrada em **Ajuda → Sobre**. Um pequeno arquivo de áudio ou um projeto `.heyl` ([009](009_projects.md)) costuma explicar o caso mais rapidamente do que palavras.

No caso de um recurso, descreva o problema antes da solução. O que será desenvolvido e as restrições de layout relacionadas a ele constam no [roteiro](../development/000_roadmap.md) e nas notas de projeto ao lado dele; assim, uma proposta que se encaixe em um marco em aberto é mais fácil de ser aceita.

## Enviar uma alteração de código

Abra uma [solicitação de pull](https://github.com/anvlkv/hey-listen/pulls). Pequenas correções — um erro ortográfico, um link quebrado, um bug óbvio — podem ser enviadas diretamente como uma solicitação de pull. Para qualquer coisa mais complexa, ou para uma alteração no comportamento, abra primeiro uma issue para que o design seja acordado antes do início do trabalho.

No PR, descreva o problema, a alteração e exatamente o que você executou. Indique o que não foi validado. É difícil revisar uma alteração na interface do usuário sem capturas de tela do antes e depois.

## Trabalhe com um corretor

O repositório foi criado para ser editado por agentes de IA, e os mantenedores trabalham dessa forma.

1. Forneça ao seu agente [`AGENTS.md`](https://github.com/anvlkv/hey-listen/blob/main/AGENTS.md). Ele contém as regras do projeto, o layout do arquivo e a tabela de validação.
2. As habilidades do repositório estão localizadas em [`.agents/skills/`](https://github.com/anvlkv/hey-listen/tree/main/.agents/skills): `audio-analysis` (camada de agente deste manual), `i18n` e as habilidades de vídeo `remotion-*`. As habilidades de biblioteca listadas em `AGENTS.md` — `tauri-2`, `solid-ts`, `solid-flow`, `solid-uplot`, `flexaudio`, `fundsp-audio`, `oxiaudio`, `symphonia`, `dockview-vanilla`, `astro`, `tauri-webdriver-e2e` — são instaladas globalmente.
3. Um bom agente segue o próprio ciclo do projeto: lê o roteiro e a nota de projeto referente à área, carrega a habilidade correspondente **antes** de abordar esse domínio, faz a alteração mínima, executa a validação das alterações feitas e relata o resultado.
4. Analise o resultado gerado da mesma forma que faria com qualquer patch de outra pessoa. Você é responsável pelo que enviar.

## Trabalhar manualmente

1. Faça um fork do repositório e crie um branch a partir de `main`.
2. Siga [000](000_install.md) para configurar e compilar. O trabalho com a interface de usuário exclusivamente no navegador requer apenas `npm run dev` e, em seguida, `http://localhost:1420/preview.html`.
3. Faça uma mudança direcionada na estrutura e no estilo existentes — nada de refatorações precipitadas e nenhuma nova dependência, a menos que a tarefa justifique isso.
4. Valide o escopo que foi alterado e, em seguida, abra o PR.

## Convenções

Essas regras são aplicadas pelo CI e resumidas a partir de `AGENTS.md`:

- **Mantenha o arquivo “verde”.** Os arquivos-fonte devem ter menos de 400 linhas; o limite em [`fileSizes.json`](https://github.com/anvlkv/hey-listen/blob/main/scripts/maid-baseline/fileSizes.json) só vai diminuindo, então é melhor dividir o arquivo em vez de aumentá-lo.
- **Sem blocos copiados.** Uma segunda cópia significa extrair um auxiliar. O portão de clonagem funciona como uma catraca: corrija a clonagem e reduza `threshold` em [`.jscpd.json`](https://github.com/anvlkv/hey-listen/blob/main/.jscpd.json) na mesma alteração.
- **Uma lista, um lugar.** Escolha o responsável — uma enumeração, um documento, um tipo — e faça com que todo o resto tenha um link para ele ou o importe. Quando duas partes precisarem estar em conformidade, adicione um teste em vez de um comentário.
- **IDs tipados, não strings.** Analise um ID uma única vez no limite e, em seguida, utilize a enumeração em toda a parte interna; nunca adicione um `String` paralelo.
- **Os arquivos são gerados automaticamente.** `src/bindings/` é derivado de `cargo test` (ts-rs) — nunca o edite manualmente e faça o commit do resultado regenerado quando houver uma alteração no tipo de limite.
- **Traduzir novo texto.** Todas as sequências de caracteres visíveis ao usuário seguem a habilidade `i18n`.

## O que fazer antes de bater um recorde pessoal

Execute o comando mais restrito que abranja a alteração e, em seguida, pare. Um comando por questão — não execute novamente o mesmo gate.

| Você mudou | Correr |
| --- | --- |
| Tipos ou lógica do front-end | `npm run typecheck`; um helper puro também recebe `npm run test:unit -- src/tests/<suite>.test.ts` |
| Lógica do Rust | `cargo check` em `src-tauri/`; somar `cargo test -p <crate> <filter>` para os testes realizados |
| Um tipo de limite (IPC / projeto) | `cargo test` — regenera `src/bindings/`; confirme o resultado |
| Apenas interface do usuário, layout ou CSS | `npm run dev`, depois `http://localhost:1420/preview.html` |
| Página inicial, páginas de manual, roteiro, agradecimentos | `npm run check:landing`; `npm run build:landing` |
| Comportamento visível de ponta a ponta | `npm run test:e2e -- --spec e2e/specs/<file>.spec.ts` |
| Lint / formato / duplicado / tamanho | o script correspondente `maid:*`; o script completo `npm run maid` uma vez antes da transferência |

Execute `npm run build` somente quando o próprio pacote for relevante; a ausência de `dist/` bloqueia `cargo check`.

## Licença de contribuições

O “Hey Listen” é lançado sob a [Unlicense](https://github.com/anvlkv/hey-listen/blob/main/LICENSE), uma dedicação ao domínio público. Ao contribuir, você concorda que sua contribuição seja dedicada ao domínio público nos mesmos termos.
