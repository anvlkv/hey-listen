---
slug: 010-appearance-and-log
locale: pt-BR
sourceCommit: 028fffc
status: machine-translated
---

# 010 — Altere a aparência, atualize e leia o log

**Resumindo.** A aparência é uma configuração pessoal, não de projeto: ela é armazenada para o aplicativo e define o estilo de gráficos e editores de gráficos, bem como do shell. O mesmo canto dos menus instala a CLI e abre o log quando o senhor precisar verificar o que o aplicativo estava fazendo.

![O popover “Aparência”](../assets/010-appearance.png)

## Altere a aparência

1. Abra **Aparência** na barra de ferramentas.
2. Defina o **tamanho do texto** caso tudo pareça pequeno ou grande.
3. Escolha o **Modo** — *Automático*, *Escuro* ou *Claro*. O modo *Automático* segue as configurações do seu sistema.
4. Escolha um **tema escuro** e um **tema claro** separadamente, para que cada modo mantenha sua própria aparência.

Os temas são aplicados instantaneamente, tanto ao Workbench quanto aos gráficos desenhados nele.

## Encontre ajuda, atualizações e o log

- *Ajuda → Hey Listen Manual* (`F1`) abre este manual em uma janela separada. Trata-se da cópia incluída com o aplicativo, portanto, todos os capítulos funcionam offline; um link para a web abre no seu navegador, em vez de substituir a página.
- *Ajuda → Verificar atualizações…* verifica e exibe o resultado na caixa de diálogo “Sobre”.
- *Ajuda → Instalar Ferramenta de Linha de Comando…* lê o estado real da instalação e oferece a ação correspondente: **Instalar** quando ausente, **Atualizar** quando desatualizada, **Reparar** nos demais casos, além de **Desinstalar**. A versão da cópia instalada acompanha o aplicativo.
- *Ajuda → Mostrar Log…* abre uma janela sobre o log do aplicativo; *Abrir Pasta do Log* revela o arquivo.

![A janela de log, com seu filtro e botão para alternar entre acompanhar ou não](../assets/010-log.png)

Cada análise e comparação é registrada no início e no fim, com o tempo decorrido e o resultado, e se repete enquanto ainda estiver em execução — de modo que uma execução lenta seja identificável, em vez de passar despercebida.

O log é um único arquivo, com limite máximo de cerca de 2 MB: quando atinge esse tamanho, ele é reiniciado em vez de manter arquivos antigos datados, de modo que nunca cresce sem limites.

## Avançado — temas como arquivos

- **Importe** um arquivo `.heyltheme` para adicionar um tema, **exporte** o tema atual para compartilhá-lo, **exclua** um tema que você não deseja mais ou acesse a pasta de temas para editar um arquivo manualmente.
- **Os gráficos também seguem o tema.** As cores de um gráfico provêm do tema; portanto, uma captura de tela feita em um determinado tema corresponde ao aplicativo nesse mesmo tema.
- Um tema é apenas de interface: ele nunca altera um projeto, uma medição ou um valor exportado.
- A preferência de tema é armazenada para o aplicativo, não no arquivo `.heyl`.

## Com um agente

```text
list_themes  { }
get_theme    { id: "retrowave-neon" }     # the full palette
set_theme    { mode: "dark", darkThemeId: "…", lightThemeId: "…" }
import_theme { path: "/themes/mine.heyltheme" }
export_theme { path: "/themes/mine.heyltheme", id: "…" }
```

A preferência de tema é definida no nível do aplicativo e não é gravada em um projeto; portanto, um agente que a configure altera sua janela, e não o arquivo. No modo headless, apenas os temas integrados são listados.

O log de análise é um arquivo, não um recurso do MCP: leia-o do disco caso precise explicar uma execução lenta.

## A partir da linha de comando

```sh
hey-listen-cli --version     # the CLI's version follows the app's
hey-listen-cli --help
```

A CLI não possui tema: ela exibe dados, não uma janela. Ela está vinculada ao mesmo núcleo, de modo que um resultado calculado por um script e outro calculado na tela apresentam os mesmos números e o mesmo formato.

Próximo: [Quando algo dá errado](011_errors.md)
