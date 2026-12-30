# Conferente

Programa que lê o XML da NF-e do fornecedor e atualiza a planilha da loja (estoque, preços, contas a
pagar), com resumo e etiquetas. Node e TypeScript, sem etapa de build para o programa. A pasta `demo/` é a
demonstração no navegador (Vite e React), que usa o mesmo núcleo.

## Comandos

- `npm run check`: tudo o que precisa passar antes de um commit.
- `npm run test:navegador`: fluxos da demonstração no Chrome.
- `npm run exemplo` e `npm run conferir`: loja de teste em `loja/` (fora do git).
- `npm run dev`: demonstração em desenvolvimento.
- `npm run avisos`: põe o aviso de direitos autorais onde falta.

## Regras de arquitetura

- `src/domain` é puro: não importa nada de fora da pasta, não lê arquivo, não olha o relógio. O lint
  confere. Quem chama passa os dados e o dia de hoje.
- `conferNote` (`src/app/confer-note.ts`) é a porta de entrada: arquivo, loja, configuração e dia entram;
  o que muda, ou o motivo da parada, sai. A demonstração e o programa chamam a mesma função.
- Dinheiro, quantidade, custo e porcentagem são inteiros com tipo próprio (`src/domain/money.ts`). Nunca
  some valores com ponto flutuante.
- Tela não calcula: pergunta ao domínio.
- Erro previsto é um caso de `InvoiceProblem` ou `WorkbookProblem`, e a frase dele fica em `src/messages`.
  Todo problema diz o que houve e o que fazer.
- A planilha é editada por dentro (`src/spreadsheet/ooxml`). Nunca reescreva uma parte que o Conferente não
  conhece. Coluna nova entra em `src/spreadsheet/tables.ts`, que serve para criar, ler e escrever.
- A ordem em `src/app/process-inbox.ts` (diário, planilha, resumo, arquivo, limpar diário) é o que protege
  contra queda de energia. Mudou a ordem, o teste de interrupção precisa continuar passando.
- `src/mail` só põe arquivo na pasta `entrada` e esvazia a fila de resumos. Falha de e-mail vira aviso e nunca
  para as notas da pasta. Teste sempre com os servidores de `src/mail/test-servers.ts`, nunca com caixa real.

## Convenções

- Código em inglês. Textos, comentários, testes, documentos e commits em português do Brasil. Os termos têm
  tradução fixa em `docs/glossario.md`.
- Comentário explica o porquê. Sem `any`, sem `console.log`, sem código morto.
- Commit no formato `tipo: o que mudou`.
- Texto de tela: frase curta, sem emoji, sem travessão, sem promessa.

## Antes de terminar

1. `npm run check` passa.
2. Mexeu na demonstração? `npm run test:navegador`, e olhe no celular (390 px) e no computador.
3. Mexeu na planilha? Rode `exemplo` e `conferir` e abra o `Estoque.xlsx`.
4. Mudou regra de nota? Atualize `docs/regras-da-nota.md`, com a fonte.
