const BASE_URL = process.env.ESHIP_BASE_URL || 'https://eladecora.eship.com.br/v3/';
const STATUS_CANCELADA = 10;
const STATUS_DEVOLVIDA = 11;

export interface EnderecoEntrega {
  logradouro: string;
  numero: string;
  complemento: string;
  bairro: string;
  cidade: string;
  uf: string;
  cep: string;
}

export interface NotaFiscal {
  numero: string;
  serie: string;
  valor: string;
  chave: string;
  emissao: string;
}

export interface Ordem {
  ordemId: number;
  diaPedido: string;
  status: string;
  destinatarioNome: string;
  endereco: EnderecoEntrega;
  notaFiscal: NotaFiscal;
  previsaoEntrega: string;
}

// Formato (parcial) da resposta bruta da API eShip — só os campos que usamos.
interface OrdemBruta {
  id: number;
  dataHora?: { date?: string };
  status?: { id?: number; descricao?: string };
  destinatario?: { nome?: string };
  enderecoDestinatario?: {
    logradouro?: string;
    numero?: string;
    complemento?: string;
    bairro?: string;
    codigoPostal?: string;
    municipio?: { descricao?: string; estado?: { sigla?: string } };
  };
  infos?: {
    ndanotavenda?: string;
    seriedanota?: string;
    valornota?: string;
    chave?: string;
    datadeemissaodanota?: string;
    dataprevisaodeentrega?: string;
  };
}

interface RespostaEship {
  erros: Array<{ erro: { mensagem: string; codigo: string } }> | null;
  corpo: { body?: { dados?: OrdemBruta[] } };
}

function formatarDataISO(data: Date): string {
  return data.toISOString().slice(0, 10);
}

function normalizarOrdem(ordem: OrdemBruta): Ordem {
  const destinatario = ordem.destinatario || {};
  const endereco = ordem.enderecoDestinatario || {};
  const infos = ordem.infos || {};
  const municipio = endereco.municipio || {};
  const estado = municipio.estado || {};
  const dataHora = ordem.dataHora?.date || '';

  return {
    ordemId: ordem.id,
    diaPedido: dataHora.slice(0, 10),
    status: ordem.status?.descricao || '',
    destinatarioNome: destinatario.nome || '',
    endereco: {
      logradouro: endereco.logradouro || '',
      numero: endereco.numero || '',
      complemento: endereco.complemento || '',
      bairro: endereco.bairro || '',
      cidade: municipio.descricao || '',
      uf: estado.sigla || '',
      cep: endereco.codigoPostal || '',
    },
    notaFiscal: {
      numero: infos.ndanotavenda || '',
      serie: infos.seriedanota || '',
      valor: infos.valornota || '',
      chave: infos.chave || '',
      emissao: infos.datadeemissaodanota || '',
    },
    previsaoEntrega: infos.dataprevisaodeentrega || '',
  };
}

function manterApenasDiaMaisRecente(ordens: Ordem[]): Ordem[] {
  if (ordens.length === 0) return ordens;
  const diaMaisRecente = ordens.reduce(
    (maior, o) => (o.diaPedido > maior ? o.diaPedido : maior),
    ordens[0].diaPedido,
  );
  return ordens.filter((o) => o.diaPedido === diaMaisRecente);
}

export async function buscarOrdensPorCpf(cpfLimpo: string): Promise<Ordem[]> {
  const apiKey = process.env.ESHIP_API_KEY;
  if (!apiKey) {
    throw new Error('ESHIP_API_KEY não configurada.');
  }

  const lookupDays = Number(process.env.LOOKUP_DAYS || 60);
  const hoje = new Date();
  const inicio = new Date();
  inicio.setDate(inicio.getDate() - lookupDays);

  const params = new URLSearchParams({
    api: apiKey,
    funcao: 'webServiceGetOrdem',
    incluirInfo: '1',
    cpf: cpfLimpo,
    dataLancamento: formatarDataISO(inicio),
    dataFinalLancamento: formatarDataISO(hoje),
    ordenacao: '2',
    quantidadeRegistros: '20',
    pagina: '1',
  });

  const resp = await fetch(`${BASE_URL}?${params.toString()}`, {
    signal: AbortSignal.timeout(15000),
  });

  if (!resp.ok) {
    throw new Error(`Falha ao consultar transportadora (HTTP ${resp.status})`);
  }

  const json = (await resp.json()) as RespostaEship;

  if (json.erros) {
    const msg = json.erros[0]?.erro?.mensagem || 'Erro desconhecido na consulta à transportadora';
    throw new Error(msg);
  }

  const dados = json?.corpo?.body?.dados || [];

  const ordens = dados
    .filter((o) => o?.status?.id !== STATUS_CANCELADA && o?.status?.id !== STATUS_DEVOLVIDA)
    .map(normalizarOrdem);

  return manterApenasDiaMaisRecente(ordens);
}
