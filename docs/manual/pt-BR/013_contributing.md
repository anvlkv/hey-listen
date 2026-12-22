---
slug: 013-contributing
locale: pt-BR
sourceCommit: 028fffc
status: machine-translated
---

# 013 — Contribua com ideias, problemas e código

**Resumindo.** O Hey Listen é gratuito e de domínio público, e contribuições de qualquer tamanho são bem-vindas: um relato de bug, uma sugestão de recurso ou uma alteração no código por meio de uma solicitação de pull. Você pode trabalhar manualmente ou delegar a tarefa a um agente de IA — o repositório está preparado para ambas as opções.

## Relate um problema ou proponha um recurso

Abra uma [issue](https://github.com/anvlkv/hey-listen/issues). Um relatório útil descreve o que o(a) senhor(a) fez, o que esperava, o que aconteceu e a versão do aplicativo, disponível em **Ajuda → Sobre**. Um breve arquivo de áudio ou um projeto `.heyl` ([009](009_projects.md)) costuma explicar o caso mais rapidamente do que palavras.

No caso de um recurso, descreva o problema antes da solução. O que será desenvolvido e as restrições de layout relacionadas a isso constam no [roteiro](../development/000_roadmap.md) e nas notas de design ao lado dele; portanto, uma proposta que se encaixe em um marco aberto é mais fácil de ser aceita.

## Envie uma alteração no código

Abra uma [pull request](https://github.com/anvlkv/hey-listen/pulls). Pequenas correções — um erro ortográfico, um link quebrado, um bug óbvio — podem ir diretamente para uma PR. Para qualquer coisa de maior porte, ou para uma alteração no comportamento, abra primeiro uma issue para que o design possa ser acordado antes do trabalho.

No PR, descreva o problema, a alteração e exatamente o que você executou. Indique o que não foi validado. Uma alteração na interface do usuário sem uma captura de tela do antes e depois é difícil de revisar.

## Trabalhe com um agente

O repositório foi criado para ser editado por agentes de IA, e os mantenedores trabalham dessa forma.

1. Forneça ao seu agente [`AGENTS.md`](https://github.com/anvlkv/hey-listen/blob/main/AGENTS.md). Ele contém as regras do projeto, o layout do arquivo e a tabela de validação.
2. As habilidades no repositório estão localizadas em [`.agents/skills/`](https://github.com/anvlkv/hey-listen/tree/main/.agents/skills): `audio-analysis` (a camada de agente deste manual), `i18n` e as habilidades de vídeo `remotion-*`. As habilidades de biblioteca listadas em `AGENTS.md` — `tauri-2`, `solid-ts`, `solid-flow`, `solid-uplot`, `flexaudio`, `fundsp-audio`, `oxiaudio`, `symphonia`, `dockview-vanilla`, `astro`, `tauri-webdriver-e2e` — são instaladas globalmente.
3. Um bom agente segue o próprio ciclo do projeto: leia o roteiro e a nota de design para a área, carregue a habilidade correspondente **antes** de abordar esse domínio, faça a alteração mínima, execute a validação das alterações e relate o resultado.
4. Revise o que foi gerado da mesma forma que faria com qualquer patch enviado por outra pessoa. O(a) senhor(a) é responsável pelo que enviar.

## Trabalhe manualmente

1. Faça um fork do repositório e crie um branch a partir de `main`.
2. Siga [000](000_install.md) para configurar e compilar. O trabalho na interface do usuário exclusivamente no navegador requer apenas `npm run dev` e, em seguida, `http://localhost:1420/preview.html`.
3. Faça uma alteração direcionada na estrutura e no estilo existentes — nada de refatorações aleatórias e nenhuma nova dependência, a menos que a tarefa justifique isso.
4. Valide o escopo que foi alterado e, em seguida, abra o PR.

## Convenções

Essas regras são aplicadas pela CI e resumidas a partir de `AGENTS.md`:

- **Mantenha a “empregada” verde.** Os arquivos-fonte devem ter menos de 400 linhas; o limite em [`fileSizes.json`](https://github.com/anvlkv/hey-listen/blob/main/scripts/maid-baseline/fileSizes.json) só diminui, portanto, divida um arquivo em vez de aumentá-lo.
- **Sem blocos copiados.** Uma segunda cópia significa extrair um auxiliar. O mecanismo de clonagem funciona como uma catraca: corrija a clonagem e reduza `threshold` em [`.jscpd.json`](https://github.com/anvlkv/hey-listen/blob/main/.jscpd.json) na mesma alteração.
- **Uma lista, um lugar.** Escolha o proprietário — uma enumeração, um documento, um tipo — e faça com que todo o restante o vincule ou importe. Quando duas superfícies precisarem estar em concordância, adicione um teste em vez de um comentário.
- **IDs tipados, não strings.** Analise um ID uma vez no limite e, em seguida, transporte a enumeração por toda a parte internamente; nunca adicione um `String` paralelo.
- **Os arquivos são gerados automaticamente.** `src/bindings/` provém de `cargo test` (ts-rs) — nunca o edite manualmente e faça o commit do resultado regenerado quando houver uma alteração no tipo de delimitador.
- **Traduza o novo texto.** Todas as sequências de texto visíveis ao usuário seguem a habilidade `i18n`.

## O que executar antes de um PR

Execute o comando mais restrito que abranja a alteração e, em seguida, pare. Um comando por questão — não reexecute o mesmo gate.

| Você alterou | Execute |
| --- | --- |
| Tipos ou lógica de front-end | `npm run typecheck`; um auxiliar puro também recebe `npm run test:unit -- src/tests/<suite>.test.ts` |
| Lógica em Rust | `cargo check` em `src-tauri/`; adicione `cargo test -p <crate> <filter>` para os testes alterados |
| Um tipo de limite (IPC / projeto) | `cargo test` — ele regenera `src/bindings/`; envie o resultado |
| Apenas interface do usuário, layout ou CSS | `npm run dev`, depois `http://localhost:1420/preview.html` |
| Página inicial, páginas de manual, roteiro, agradecimentos | `npm run check:landing`; `npm run build:landing` |
| Comportamento visível de ponta a ponta | `npm run test:e2e -- --spec tests/tests/e2e/specs/<file>.spec.ts` |
| Lint / formatação / duplicatas / tamanho | o script `maid:*` correspondente; `npm run maid` completo uma vez antes de passar adiante |

Execute `npm run build` somente quando o próprio pacote for relevante; a ausência de `dist/` bloqueia `cargo check`.

## Licença das contribuições

O Hey Listen é disponibilizado sob a [Unlicense](https://github.com/anvlkv/hey-listen/blob/main/LICENSE), uma dedicação ao domínio público. Ao contribuir, o(a) senhor(a) concorda que sua contribuição seja dedicada ao domínio público nos mesmos termos.
