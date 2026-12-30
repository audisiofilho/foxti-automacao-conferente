// © 2026 Audisio Filho (FoxTI). Todos os direitos reservados. Veja LICENSE.

/** Problema no e-mail não para o Conferente: ele avisa e segue com a pasta. */
export function describeMailError(error: unknown): string {
  if (isRefusedLogin(error)) {
    return (
      'O e-mail recusou o usuário ou a senha. Confira o usuário no conferente.ini e a senha no arquivo .env.\n' +
      'O Gmail pede uma senha de aplicativo. Outlook.com e Hotmail não aceitam mais senha em programa: use outra caixa.'
    );
  }
  return (
    'Não consegui falar com o e-mail. Confira a internet e a seção [e-mail] do conferente.ini.\n' +
    `Sigo com a pasta entrada e tento de novo depois. Resposta do servidor: ${detailOf(error)}`
  );
}

function isRefusedLogin(error: unknown): boolean {
  if (!(error instanceof Error)) return false;
  return (
    ('authenticationFailed' in error && error.authenticationFailed === true) ||
    ('code' in error && error.code === 'EAUTH')
  );
}

/** A biblioteca de IMAP guarda a explicação do servidor à parte da mensagem do erro. */
function detailOf(error: unknown): string {
  if (!(error instanceof Error)) return String(error);
  return 'responseText' in error ? String(error.responseText) : error.message;
}
