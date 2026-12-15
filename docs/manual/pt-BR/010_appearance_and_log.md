---
slug: 010-appearance-and-log
locale: pt-BR
sourceCommit: ce35021
status: machine-translated
---

# 010 — Mude o visual, atualize, leia o registro

**Resumindo.** A aparência é uma configuração pessoal, não do projeto: ela é armazenada para o aplicativo e define o estilo dos gráficos e dos editores de gráficos, bem como do shell. O mesmo canto dos menus instala a CLI e abre o log quando você precisar ver o que o aplicativo estava fazendo.

![A janela pop-up “Aparência”](../assets/010-appearance.png)

## Mudar o visual

1. Abra **Aparência** na barra de ferramentas.
2. Defina o **tamanho do texto** se achar que tudo está pequeno ou grande.
3. Escolha o **Modo** — *Automático*, *Escuro* ou *Claro*. O modo *Automático* se adapta às configurações do seu sistema.
4. Escolha um **tema escuro** e um **tema claro** separadamente, para que cada modo mantenha sua própria aparência.

Os temas são aplicados instantaneamente, tanto ao Workbench quanto aos gráficos criados nele.

## Encontre ajuda, atualizações e o log

- *Ajuda → Manual do Hey Listen* (`F1`) abre este manual em uma janela separada. Trata-se da versão incluída no aplicativo, portanto, todos os capítulos funcionam offline; um link para a web é aberto no seu navegador, em vez de substituir a página atual.
- *Ajuda → Verificar atualizações…* verifica e exibe o resultado na caixa de diálogo “Sobre”.
- *Ajuda → Instalar ferramenta de linha de comando…* verifica o estado real da instalação e sugere a ação correspondente: **Instalar** quando não estiver instalada, **Atualizar** quando estiver desatualizada, **Reparar** nos demais casos, além de **Desinstalar**. A versão da cópia instalada acompanha a do aplicativo.
- *Ajuda → Mostrar registro…* abre uma janela sobre o registro do aplicativo; *Abrir pasta de registros* exibe o arquivo.

![A janela de log, com seu filtro e botão para ativar/desativar o acompanhamento](../assets/010-log.png)

Cada análise e comparação é registrada no início e no fim, com o tempo decorrido e o resultado, e essa informação é atualizada enquanto o processo ainda está em execução — assim, uma execução lenta fica identificável, em vez de passar despercebida.

O log é um único arquivo, com limite máximo de cerca de 2 MB: quando atinge esse tamanho, ele é reiniciado, em vez de manter arquivos antigos organizados por data, de modo que nunca cresce sem limites.

## Avançado — temas como arquivos

- **Importe** um arquivo `.heyltheme` para adicionar um tema, **exporte** o tema atual para compartilhá-lo, **exclua** um tema que você não queira mais ou acesse a pasta de temas para editar um arquivo manualmente.
- **Os gráficos também seguem o tema.** As cores de um gráfico são definidas pelo tema; portanto, uma captura de tela feita em um determinado tema fica em sintonia com o aplicativo nesse tema.
- Um tema é apenas visual: ele nunca altera um projeto, uma medição ou um valor exportado.
- A preferência de tema é armazenada no aplicativo, e não no arquivo `.heyl`.

## Por meio de um agente

```text
list_themes  { }
get_theme    { id: "retrowave-neon" }     # the full palette
set_theme    { mode: "dark", darkThemeId: "…", lightThemeId: "…" }
import_theme { path: "/themes/mine.heyltheme" }
export_theme { path: "/themes/mine.heyltheme", id: "…" }
```

A preferência de tema é definida no nível do aplicativo e não é gravada no projeto; portanto, um agente que a configure altera sua janela, e não o arquivo. No modo headless, apenas os temas integrados são listados.

O log de análise é um arquivo, não um recurso do MCP: leia-o do disco caso precise explicar uma execução lenta.

## Na linha de comando

```sh
hey-listen-cli --version     # the CLI's version follows the app's
hey-listen-cli --help
```

A CLI não possui tema: ela exibe dados, não uma janela. Ela utiliza o mesmo núcleo; portanto, um resultado calculado por um script e outro calculado na tela apresentam os mesmos números e o mesmo formato.

Próximo: [Quando algo dá errado](011_errors.md)
