# Conferente

A nota fiscal do fornecedor vira estoque, preço de venda, contas a pagar e resumo do dono, sem
ninguém digitar nada.

> Projeto de demonstração da [FoxTI](https://foxtisolucoes.vercel.app). O mercadinho, os fornecedores,
> os produtos e os números são inventados, e as notas de exemplo não têm valor fiscal.

**[Abrir a demonstração](https://audisiofilho.github.io/foxti-automacao-conferente/)** e conferir uma
nota no celular ou no computador.

![A nota sendo conferida no computador, com a planilha mudando ao lado, e a tela de chegada no celular](docs/imagens/abertura.webp)

## O problema

O caminhão encosta, alguém confere a mercadoria com a nota na mão e depois senta para digitar tudo de
novo: quantas unidades vêm em cada caixa, quanto custou cada uma com frete e imposto, qual preço põe na
gôndola, que dia vence cada boleto. Quando a loja aperta, isso fica para depois. O estoque deixa de
bater, o preço fica velho e a margem some sem ninguém ver.

O Conferente faz essa parte. O XML da nota cai em uma pasta do computador da loja e, em segundos, a
planilha que o dono já usa está em dia, com um resumo do que chegou e do que ficou mais caro.

## O que dá para fazer

- **Lançar a nota sozinho.** Caixa vira unidade, e o custo já conta frete, IPI, substituição tributária
  e desconto.
- **Ajustar o preço pela margem**, categoria por categoria, com a terminação que a loja gosta (7,49 ou
  7,90). Preço que o dono digitou não é trocado: vira aviso.
- **Pôr os boletos nas contas a pagar**, com o total de cada semana.
- **Imprimir as etiquetas** só do que mudou, com código de barras e preço por quilo ou litro.
- **Avisar o dono** do que chegou, do que subiu, do que é novo e está sem preço e do que vence logo.
- **Buscar a nota no e-mail da loja e mandar o resumo para o dono**, se a loja quiser. Nenhuma mensagem é
  apagada nem marcada como lida.
- **Parar quando algo está errado** e explicar em português: nota repetida, de outra loja, sem
  autorização, devolução, arquivo cortado, caixa que não diz quantas unidades traz.

![A planilha da loja aberta, na aba Estoque](docs/imagens/planilha.webp)

![O resumo que o dono recebe e a folha de etiquetas](docs/imagens/resumo-e-etiquetas.webp)

## Como funciona por dentro

O núcleo é feito de funções puras: recebe o arquivo, a loja como está e o dia de hoje, e devolve tudo o
que muda. A linha de comando e a demonstração no navegador chamam a mesma função, com as mesmas regras e
a mesma planilha.

```mermaid
flowchart LR
  email["Anexo do e-mail"] --> pasta["Pasta entrada"]
  pasta --> ler["Lê o XML"]
  navegador["Demonstração no navegador"] --> ler
  ler --> admissao{"Pode entrar?"}
  admissao -- não --> problema["com-problema, com a explicação"]
  admissao -- sim --> receber["Converte a caixa, calcula custo e preço"]
  planilha[("Estoque.xlsx")] --> receber
  receber --> planilha
  receber --> resumo["Resumo do dono, na pasta e por e-mail"]
  receber --> etiquetas["Etiquetas"]
  receber --> guardada["processadas, por ano e mês"]
```

Decisões que valem explicar:

- **A planilha é da loja.** O programa acha as colunas pelo título, então o dono pode mudar a ordem, criar
  colunas, pintar células e fazer gráficos. O `.xlsx` é editado por dentro: só as células do Conferente
  mudam, e o resto sai do arquivo como entrou. Escrevi essa parte porque as bibliotecas que testei não
  serviram. A ExcelJS não tem versão estável nova desde outubro de 2023 e não abriu a planilha de teste
  mexida no LibreOffice. A `@office-kit/xlsx`, ainda antes da 1.0, reescreveu 36 das 37 partes do arquivo.
- **Faltar luz não estraga nada.** Antes de trocar a planilha, o que falta fazer é anotado em um diário, e a
  troca é de uma vez só. O teste interrompe a execução em cada passo e exige o mesmo resultado de um dia sem
  queda.
- **Dinheiro nunca é ponto flutuante.** Valores são inteiros (centavos, décimos de milésimo) com tipos que
  não se misturam: o TypeScript recusa somar centavos com unidades.
- **O e-mail é um extra.** Se a caixa não responde, o Conferente avisa e segue com a pasta. O resumo que não
  saiu espera em uma fila até a internet voltar. A senha fica só no arquivo `.env` da loja, fora do git.
- **O programa não chuta.** Produto se reconhece por código de barras ou pelo código do fornecedor. Nome
  parecido só vira sugestão. Se o custo sai três vezes maior que o anterior, a nota espera a loja confirmar:
  quase sempre é caixa lançada como unidade.
- **O preço nunca desce sozinho.** Se a etiqueta da gôndola e o caixa discordam, a lei manda cobrar o menor.
  Quando o custo cai, o Conferente diz até quanto dá para baixar, e o dono decide.
- **IBS, CBS e Imposto Seletivo** entram no custo só quando a própria nota os soma no total. As regras que o
  programa segue, com as fontes, estão em [docs/regras-da-nota.md](docs/regras-da-nota.md).

## Como rodar no computador

Precisa do [Node.js](https://nodejs.org/pt/download) 22.18 ou mais novo. Os comandos são os mesmos no
Windows, no Mac e no Linux.

```
git clone https://github.com/audisiofilho/foxti-automacao-conferente.git
cd foxti-automacao-conferente
npm ci
npm run exemplo
npm run conferir
```

O `exemplo` monta uma loja de teste na pasta `loja`, com dez arquivos esperando na entrada. O `conferir`
lança quatro notas, explica por que as outras seis pararam e deixa a planilha, os resumos e as etiquetas
prontos. Para ver:

```
npm run abrir
```

| Comando            | O que faz                                            |
| ------------------ | ---------------------------------------------------- |
| `npm run exemplo`  | Monta a loja de teste                                |
| `npm run conferir` | Confere o que está na entrada e termina              |
| `npm run vigiar`   | Fica de olho na pasta e confere cada nota que chegar |
| `npm run abrir`    | Abre a pasta da loja                                 |
| `npm run dev`      | Abre a demonstração para desenvolver                 |
| `npm run build`    | Gera a demonstração em `dist/`                       |
| `npm run preview`  | Serve a demonstração gerada                          |

Para usar em uma loja de verdade, com dois cliques no Windows e abrindo junto com o computador, siga
[docs/no-windows.md](docs/no-windows.md).

## Testes

```
npm run check
```

Confere direitos autorais, formatação, lint, tipos, testes e build. As notas de exemplo têm as contas
feitas à mão nos comentários dos testes, e os valores do programa precisam bater com elas. Os casos que
mais importam:

- a execução cortada em cada passo, e retomada;
- a planilha mexida no LibreOffice, com coluna nova, fórmula, gráfico e comentário, que não pode perder nada;
- o preço digitado pelo dono, que não pode ser trocado;
- a nota que chega por e-mail e o resumo que sai, com servidores de IMAP e SMTP rodando dentro do teste;
- a chave de acesso com letras no CNPJ, com o exemplo da nota técnica.

Os fluxos da demonstração são testados no Chrome instalado no computador, com verificação de
acessibilidade e de seis larguras de tela:

```
npm run test:navegador
```

## Pastas

```
src/domain         regras do negócio, em funções puras
src/invoice-xml    leitura do XML da nota
src/spreadsheet    a planilha: criar, ler e atualizar sem estragar
src/reports        resumo do dono e etiquetas
src/messages       as frases que a loja lê
src/mail           a caixa de e-mail e a fila de resumos
src/barcodes       CODE 128 da chave e EAN do produto
src/encoding       texto em UTF-8 ou no Windows-1252 dos sistemas antigos
src/settings       o arquivo conferente.ini
src/app            o que acontece com cada nota, do começo ao fim
src/store-folder   as pastas da loja no disco
src/cli            a linha de comando
src/sample-store   a loja de exemplo e o gerador de notas
demo               a demonstração no navegador
tests/navegador    os testes da demonstração
docs               regras, glossário e guia do Windows
```

Os termos do negócio e os nomes deles no código estão em [docs/glossario.md](docs/glossario.md).

## Direitos autorais

© 2026 Audisio Filho (FoxTI). Todos os direitos reservados.

Você pode ler o código e testar a demonstração. Não pode copiar, publicar, vender nem apresentar como
seu, no todo ou em parte. As condições completas estão em [LICENSE](LICENSE). Para usar algo daqui ou
pedir um projeto parecido, fale com a [FoxTI](https://foxtisolucoes.vercel.app).

As bibliotecas e a fonte usadas têm licenças próprias, listadas em [docs/terceiros.md](docs/terceiros.md).
