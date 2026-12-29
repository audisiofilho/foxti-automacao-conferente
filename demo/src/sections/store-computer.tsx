// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.
import './store-computer.css';

const FOLDER: readonly { name: string; content: string }[] = [
  { name: 'entrada', content: 'Você salva aqui o XML que o fornecedor manda por e-mail.' },
  {
    name: 'Estoque.xlsx',
    content: 'A planilha da loja: estoque, contas a pagar, preços, entradas e validades.',
  },
  { name: 'resumos', content: 'O que chegou e o que mudou, uma página por nota.' },
  { name: 'etiquetas', content: 'Folha pronta para imprimir, só do que mudou de preço.' },
  { name: 'com-problema', content: 'O que não entrou, com um bilhete dizendo o que fazer.' },
  { name: 'processadas', content: 'As notas lançadas, guardadas por ano e mês para o contador.' },
  { name: 'copias', content: 'A planilha como estava antes de cada nota, por garantia.' },
];

/** Como fica no computador da loja: uma pasta, sem sistema novo para aprender. */
export function StoreComputer() {
  return (
    <section className="computer paper torn" aria-labelledby="computer-title">
      <div className="computer__text">
        <h2 id="computer-title">Na loja, é uma pasta no computador</h2>
        <p>
          O Conferente roda no Windows, com o Excel que a loja já usa. Fica de olho na pasta e
          confere cada nota que cair nela. Não precisa criar conta, e nenhuma nota vai para a
          internet.
        </p>
      </div>
      <table>
        <caption className="visually-hidden">O que fica em cada lugar</caption>
        <tbody>
          {FOLDER.map(({ name, content }) => (
            <tr key={name}>
              <th scope="row">{name}</th>
              <td>{content}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}
