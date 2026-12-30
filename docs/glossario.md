# Glossário

Termos do negócio e o nome de cada um no código.

| Termo                         | No código                        | O que é                                                                       |
| ----------------------------- | -------------------------------- | ----------------------------------------------------------------------------- |
| Nota, NF-e                    | `Invoice`                        | Nota fiscal eletrônica modelo 55, no arquivo XML                              |
| Chave de acesso               | `AccessKey`, `key`               | As 44 posições que identificam a nota                                         |
| Fornecedor, emitente          | `issuer`, `supplier`             | Quem vendeu                                                                   |
| Destinatário                  | `recipient`                      | Quem comprou: tem que ser a loja                                              |
| Item                          | `InvoiceItem`                    | Uma linha de produto da nota                                                  |
| Embalagem vendida             | `sold`                           | Como o fornecedor vende: 2 CX (`uCom`, `qCom`)                                |
| Medida do imposto             | `taxed`                          | A mesma mercadoria na unidade tributável: 24 UN (`uTrib`, `qTrib`)            |
| Conversão                     | `PackConversion`, `unitsPerPack` | Quantas unidades vêm em cada embalagem                                        |
| Custo de chegada              | `LandedCost`                     | O que o item custou até a prateleira, com frete e impostos                    |
| Substituição tributária (ST)  | `taxSubstitution`                | ICMS que o fornecedor já cobra pela venda da loja                             |
| Último custo, custo médio     | `lastCost`, `averageCost`        | Custo da última compra e média ponderada do que está no estoque               |
| Margem                        | `margin`                         | Parte do preço de venda que fica depois de pagar o custo                      |
| Preço sugerido                | `suggested`, `suggestPrice`      | Preço que garante a margem, com a terminação da loja                          |
| Quem define o preço           | `priceOwner`                     | `conferente` acompanha o custo; `store` é da loja e não é trocado             |
| Preço na etiqueta             | `labelPrice`                     | O último preço que saiu em etiqueta                                           |
| Bonificação                   | `bonus`                          | Mercadoria de brinde: entra sem custo                                         |
| Boleto, parcela               | `Installment`, `Bill`            | Conta a pagar da nota                                                         |
| Lote e validade               | `ProductLot`                     | Quando a nota traz o grupo `rastro`                                           |
| De-para                       | `SupplierLink`                   | O código do fornecedor ligado ao produto da loja                              |
| Lançar                        | `launch`                         | Gravar a nota na planilha                                                     |
| Recebimento                   | `Receipt`                        | Tudo o que uma nota mudou na loja                                             |
| Aviso                         | `Notice`                         | O que o dono precisa saber ou decidir                                         |
| Problema                      | `InvoiceProblem`                 | Por que um arquivo não entrou                                                 |
| Diário                        | `PendingLaunch`                  | Anotação do que falta terminar, para o caso de faltar luz                     |
| Servidor de entrada, de saída | `incoming`, `outgoing`           | Por onde a nota chega por e-mail (IMAP) e por onde o resumo sai (SMTP)        |
| Fila de resumos               | `EmailQueue`                     | Resumos que esperam a internet para sair por e-mail                           |
| Via                           | `Via`                            | Folha colorida do talão: amarela do estoque, rosa das contas, azul dos preços |
| Canhoto                       | `ReceiptStub`                    | Tira que se assina ao receber: na demonstração, é o botão                     |
