import crypto from 'node:crypto';

/**
 * Gera um código de confirmação de entrega de 6 dígitos, determinístico por
 * pedido (HMAC do id da ordem com um segredo do servidor). Não precisa de
 * banco de dados: a mesma ordem sempre gera o mesmo código, e ninguém sem o
 * TOKEN_SECRET consegue prever o código de outro pedido.
 */
export function gerarTokenConfirmacao(ordemId: number | string): string {
  const segredo = process.env.TOKEN_SECRET;
  if (!segredo) {
    throw new Error('TOKEN_SECRET não configurado.');
  }

  const hmac = crypto.createHmac('sha256', segredo).update(String(ordemId)).digest();
  const numero = hmac.readUInt32BE(0) % 1_000_000;
  return String(numero).padStart(6, '0');
}
