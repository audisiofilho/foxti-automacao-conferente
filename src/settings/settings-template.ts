// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.

export interface NewStore {
  name: string;
  taxId: string;
  acceptsTestInvoices: boolean;
}

/** Texto do conferente.ini de uma loja nova, com a explicação de cada escolha. */
export function settingsTemplate(store: NewStore): string {
  return `# Configuração do Conferente
#
# Linha que começa com # é explicação: o programa pula.
# Mude só o que vem depois do sinal de igual, salve e abra o Conferente de novo.

[loja]
nome = ${store.name}

# Nota emitida para outro CNPJ não entra no estoque.
cnpj = ${store.taxId}

# As notas de exemplo são do ambiente de teste da SEFAZ e não têm valor fiscal.
# Na loja de verdade, deixe "não".
aceitar notas de teste = ${store.acceptsTestInvoices ? 'sim' : 'não'}


[preços]
# Margem sobre a venda. Com 30%, de cada R$ 10,00 vendidos R$ 3,00 ficam e R$ 7,00 pagam o custo.
# Vale para o produto que não cair em nenhuma categoria.
margem padrão = 30%

# Como o preço sugerido termina: 9 (7,49), 90 (7,90), 99 (7,99),
# 5 (de cinco em cinco centavos) ou exato.
arredondar para terminar em = 9

# O resumo avisa quando o custo de um produto subir mais do que isto.
avisar aumento de custo acima de = 5%


[categorias]
# Nome da categoria = margem, NCM e os começos de NCM que caem nela.
# O NCM vem na nota, então o produto novo já nasce na categoria certa.
Mercearia = 28%, NCM 07 09 10 11 15 17 19 20 21 25
Bebidas = 32%, NCM 22
Laticínios e frios = 30%, NCM 04 16
Biscoitos e doces = 34%, NCM 1704 1806 1905
Limpeza = 35%, NCM 34 2828 3808
Higiene = 38%, NCM 33 4818 9619


[impostos]
# Loja no Simples Nacional não toma crédito de imposto: deixe tudo "não".
# Na dúvida, pergunte ao contador.
crédito de icms = não
crédito de pis e cofins = não
crédito de ibs e cbs = não


[validades]
avisar quantos dias antes de vencer = 30


[vigia]
olhar a pasta a cada quantos segundos = 10


[e-mail]
# Só para quem quer que o Conferente busque as notas no e-mail ou mande o resumo para o dono.
# Deixe em branco o que não usar.
#
# A senha não vai aqui. Ela fica no arquivo .env, que o programa cria nesta mesma pasta.
# O Gmail pede uma senha de aplicativo. Outlook.com e Hotmail não aceitam mais senha em programa.
usuário =

# De onde baixar as notas, como imap.gmail.com. Nenhuma mensagem é apagada.
servidor de entrada =
pasta das notas = INBOX
olhar a caixa a cada quantos minutos = 10

# Por onde mandar o resumo, como smtp.gmail.com, e para quem. Separe os endereços com vírgula.
servidor de saída =
mandar o resumo para =
`;
}
