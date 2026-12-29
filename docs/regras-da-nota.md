# Regras da nota que o Conferente segue

Conferidas em 29/12/2026. As regras fiscais mudam: ao mexer aqui, confira a versão atual no
[Portal da NF-e](https://www.nfe.fazenda.gov.br/portal/principal.aspx). Este documento explica o que o
programa faz, e não substitui o contador.

## Que documento entra

- NF-e modelo 55, leiaute 4.00, dentro de `nfeProc`, com o protocolo da SEFAZ.
- `NFe` solta, sem protocolo, fica retida: nada prova que foi autorizada.
- Valem os códigos 100 (autorizada) e 150 (autorizada fora do prazo). Os outros são recusados, com o motivo
  que veio no arquivo.
- O programa não consulta a SEFAZ. Ele lê o protocolo que está no XML. Uma nota cancelada depois só é
  percebida se o fornecedor mandar o XML do cancelamento, e aí o Conferente avisa se ela já tinha entrado.
- CT-e, MDF-e, NFS-e, NFC-e, resumo de nota e evento são reconhecidos pelo nome e recusados, com explicação.
- Nota do ambiente de teste (`tpAmb` 2) só entra se a loja permitir no `conferente.ini`. As notas de exemplo
  são todas desse ambiente, para nunca parecerem de verdade.

## Chave de acesso e CNPJ com letras

Desde julho de 2026 o CNPJ pode ter letras nas doze primeiras posições. A chave de 44 posições passou a
aceitar letras nas posições 7 a 18. Nos dois casos o dígito verificador continua em módulo 11, com pesos de 2
a 9 da direita para a esquerda, e cada caractere vale o código ASCII dele menos 48. Resto 0 ou 1 dá dígito
zero.

O código de barras do DANFE, que era todo no conjunto C do CODE 128, alterna entre os conjuntos C e A quando
há letras.

Fontes: [Nota Técnica Conjunta 2025.001](https://www.reformatributaria.com/wp-content/uploads/2025/05/CNPJ-alfanumerico.pdf),
que traz o exemplo de chave usado nos testes, e
[resumo da NT 2026.004](https://blog.tecnospeed.com.br/layout-cnpj-alfanumerico/), da TecnoSpeed.

## Finalidade e CFOP

- `finNFe` 1 (normal) segue. Complementar (2), ajuste (3), devolução (4) e as notas de crédito (5) e de débito
  (6), criadas pela reforma tributária, vão para revisão.
- Em nota normal, todos os itens precisam ter CFOP de venda em que a mercadoria acompanha a nota (final 101 a
  106, 109, 110, 116, 117, 401, 402, 403, 405, 652 e 655) ou de bonificação (final 910).
- Simples faturamento para entrega futura (5.922), consignação, amostra e outras remessas ficam para a loja
  decidir.

Fonte: tabela CFOP do [Ajuste SINIEF 3/2024](https://www.normasbrasil.com.br/norma/ajuste-3-2024_458254.html).

## Custo de chegada

```
custo = valor do item − desconto − ICMS desonerado que abate o total
      + frete + seguro + outras despesas + IPI + imposto de importação
      + ICMS-ST + FCP-ST + ICMS monofásico + PIS/COFINS-ST marcados para somar
      + Imposto Seletivo, IBS e CBS, quando a nota os cobra
      − créditos de imposto que a loja marcou no conferente.ini
```

- Loja no Simples Nacional não toma crédito. É o padrão, e a escolha fica no `conferente.ini`.
- Bonificação e item com `indTot` 0 entram com quantidade e sem custo. O custo médio baixa, e o último custo
  fica como estava.
- O fornecedor já manda frete, seguro, despesas e desconto divididos por item. Se o total trouxer mais do que a
  soma dos itens, a diferença é dividida pelo valor de cada um. O centavo que sobra vai para quem teve a maior
  fração cortada.

## IBS, CBS e Imposto Seletivo

Os impostos novos são cobrados por fora do preço. Pela Nota Técnica 2025.002, versão 1.62:

- o `vNF` continua sem somar IBS, CBS e IS (regra W16-10);
- o total com eles está no `vItem` de cada item e no `vNFTot` da nota (regras VB01-10 e W60-10);
- em 2025 e 2026 eles não entram no `vItem`, e até 28/02/2027 os valores de IBS e CBS são de teste e não podem
  ser cobrados.

Como as datas já mudaram mais de uma vez, o programa não olha o calendário: se o `vNFTot` for maior que o
`vNF`, a nota está cobrando, e os impostos entram no custo e no total a pagar. Se for igual, são só informação.

Fonte: [NT 2025.002, versão 1.62](https://www.reformatributaria.com/wp-content/uploads/2026/12/NFe_Nota_Tecnica_2025.002_RTC_v1.62.pdf).

## Conferência das somas

- A soma dos itens, com impostos e despesas, precisa dar o total da nota.
- A soma das parcelas precisa dar o valor líquido da fatura (`vLiq`) ou, sem fatura, o total da nota.

Diferença de até um centavo passa, porque é arredondamento do sistema do fornecedor. Acima disso, a nota entra
e o resumo avisa.

## Etiqueta de preço

- Se a gôndola e o caixa tiverem preços diferentes, o consumidor paga o menor (art. 5º). Por isso a planilha
  guarda o preço da última etiqueta, e o Conferente nunca baixa um preço sozinho.
- Produto vendido em pequenas quantidades precisa mostrar também o preço por unidade de medida (art. 2º-A). A
  etiqueta traz o preço por quilo ou por litro, tirado do tamanho escrito no nome do produto.

Fonte: [Lei 10.962/2004](https://planalto.gov.br/ccivil_03/_ato2004-2006/2004/lei/l10.962.htm).
