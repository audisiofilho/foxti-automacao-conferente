// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.

export type ColumnFormat =
  | 'text'
  | 'longText'
  | 'plainText'
  | 'centered'
  | 'number'
  | 'money'
  | 'cost'
  | 'percent'
  | 'change'
  | 'date';

export interface ColumnDefinition {
  header: string;
  /** Largura em letras, como o Excel mede. */
  width: number;
  format: ColumnFormat;
  /** Coluna que a loja pode mudar à vontade. As outras o Conferente preenche. */
  isEditable?: boolean;
}

export interface TableDefinition<Field extends string> {
  sheet: string;
  /** Nome da tabela no Excel: sem espaço nem traço. */
  table: string;
  /** Campo que diz se a linha está em uso. */
  keyField: Field;
  columns: Readonly<Record<Field, ColumnDefinition>>;
}

export function fieldsOf<Field extends string>(definition: TableDefinition<Field>): Field[] {
  return Object.keys(definition.columns) as Field[];
}
