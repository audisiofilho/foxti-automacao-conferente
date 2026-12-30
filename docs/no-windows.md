# O Conferente no computador da loja

Passo a passo para Windows 10 e 11. Leva uns dez minutos na primeira vez.

## Instalar

1. Baixe o **Node.js**, versão LTS, em [nodejs.org/pt/download](https://nodejs.org/pt/download) e
   instale com as opções que já vêm marcadas. Ele é gratuito.
2. Ponha a pasta do Conferente em um lugar fixo, como `C:\Conferente`.
3. Dê dois cliques em **Conferente.bat**. Na primeira vez ele baixa o que falta e abre o arquivo
   `loja\conferente.ini` no Bloco de Notas.
4. Escreva o nome e o CNPJ da loja, salve e feche o Bloco de Notas. O Conferente começa a vigiar.

Se aparecer "O Windows protegeu o computador", clique em **Mais informações** e em **Executar assim
mesmo**: o aviso é para qualquer programa que não veio da loja da Microsoft.

## Usar no dia a dia

1. Salve o XML da nota em `loja\entrada`. O fornecedor costuma mandar o arquivo por e-mail, junto do PDF.
2. Em alguns segundos o arquivo some dali: a nota entrou, ou foi para `com-problema`.

| Pasta ou arquivo      | O que tem                                                                   |
| --------------------- | --------------------------------------------------------------------------- |
| `Estoque.xlsx`        | A planilha da loja: estoque, contas a pagar, preços, entradas e validades   |
| `entrada`             | Onde você põe o XML                                                         |
| `resumos`             | O que chegou e o que mudou, uma página por nota                             |
| `etiquetas`           | As etiquetas de preço para imprimir, só do que mudou                        |
| `com-problema`        | O que não entrou, com um `.txt` do lado que diz o que houve e o que fazer   |
| `processadas\ano\mês` | Os XML das notas lançadas. O contador diz por quanto tempo guardar          |
| `copias`              | A planilha como estava antes de cada nota. As 60 mais novas ficam guardadas |

Um atalho para `loja\entrada` na área de trabalho ajuda bastante: clique na pasta com o botão
direito, **Enviar para**, **Área de trabalho (criar atalho)**.

## Buscar as notas no e-mail

É opcional. O Conferente olha a caixa da loja, baixa só os anexos XML e põe em `entrada`. Ele não apaga
mensagem nem marca como lida. Também pode mandar o resumo de cada nota para o dono.

1. Abra `loja\conferente.ini` e preencha a seção `[e-mail]`, no fim do arquivo. Com uma conta do Gmail:

   ```
   usuário = loja@exemplo.com
   servidor de entrada = imap.gmail.com
   servidor de saída = smtp.gmail.com
   mandar o resumo para = dono@exemplo.com
   ```

2. Salve e abra o Conferente. Ele cria o arquivo `loja\.env` e pede a senha.
3. Clique em `.env` com o botão direito, **Abrir com**, **Bloco de Notas**. Escreva a senha depois de
   `EMAIL_SENHA=`, salve e abra o Conferente de novo.

No Gmail, use uma [senha de aplicativo](https://support.google.com/mail/answer/185833), e não a senha da
conta. Outlook.com e Hotmail
[deixaram de aceitar senha em programas](https://support.microsoft.com/office/c5d65390-9676-4763-b41f-d7986499a90d)
em setembro de 2024: nesse caso, use outra caixa. E-mail com o endereço da própria loja costuma funcionar com
a senha normal, e quem hospeda informa os dois servidores.

A senha fica só nesse arquivo. Não mande o `.env` para ninguém.

## A planilha está aberta no Excel

O Windows não deixa dois programas gravarem no mesmo arquivo. O Conferente avisa na janela, espera e
tenta de novo sozinho. Salve, feche a planilha, e a nota entra.

## Abrir junto com o computador

1. Aperte as teclas **Windows + R**, escreva `shell:startup` e dê Enter. Abre uma pasta.
2. Clique em `Conferente.bat` com o botão direito, **Mostrar mais opções**, **Criar atalho**.
3. Arraste o atalho para a pasta que abriu.

Para ele começar minimizado: botão direito no atalho, **Propriedades**, e em **Executar** escolha
**Minimizada**.

## Se der algo errado

- **"O arquivo conferente.ini precisa de conserto"**: a mensagem diz a linha e o que está errado nela.
- **"O e-mail recusou o usuário ou a senha"**: confira os dois. Enquanto isso, a pasta `entrada` continua
  funcionando.
- **"Já há um Conferente aberto nesta loja"**: use a janela que já está aberta. Dois ao mesmo tempo se
  atropelariam.
- **A planilha estragou**: pegue a cópia mais nova em `copias`, ponha no lugar da atual e dê a ela o
  nome `Estoque.xlsx`.
- **Faltou luz no meio**: abra o Conferente de novo. Ele termina a nota que ficou pela metade.

## Usar outra pasta

Para guardar a loja em outro lugar, como um disco de rede, abra o Prompt de Comando na pasta do
Conferente e rode:

```
npm run vigiar -- --loja=D:\MinhaLoja
```
