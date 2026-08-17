import { buscarOrdensPorCpf, type EnderecoEntrega, type NotaFiscal } from './eshipClient.js';
import { cpfValido, limparCpf, mascararCpf } from './cpf.js';
import { gerarTokenConfirmacao } from './token.js';

export class CpfInvalidoError extends Error {}

export interface PedidoResposta {
  ordemId: number;
  status: string;
  cliente: string;
  endereco: EnderecoEntrega;
  notaFiscal: NotaFiscal;
  previsaoEntrega: string;
  tokenConfirmacao: string;
}

export interface ConsultaResultado {
  cpfMascarado: string;
  pedidos: PedidoResposta[];
}

export async function consultarPorCpf(cpfBruto: unknown): Promise<ConsultaResultado> {
  const cpfLimpo = limparCpf(cpfBruto);

  if (!cpfValido(cpfLimpo)) {
    throw new CpfInvalidoError('CPF inválido. Confira os números digitados.');
  }

  const ordens = await buscarOrdensPorCpf(cpfLimpo);

  const pedidos: PedidoResposta[] = ordens.map((ordem) => ({
    ordemId: ordem.ordemId,
    status: ordem.status,
    cliente: ordem.destinatarioNome,
    endereco: ordem.endereco,
    notaFiscal: ordem.notaFiscal,
    previsaoEntrega: ordem.previsaoEntrega,
    tokenConfirmacao: gerarTokenConfirmacao(ordem.ordemId),
  }));

  return { cpfMascarado: mascararCpf(cpfLimpo), pedidos };
}
