import type { VercelRequest, VercelResponse } from '@vercel/node';
import { consultarPorCpf, CpfInvalidoError } from '../src/consultarService.js';
import { podeRequisitar } from '../src/rateLimiter.js';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    res.status(405).json({ erro: 'Método não permitido.' });
    return;
  }

  const ipHeader = req.headers['x-forwarded-for'];
  const ip = (Array.isArray(ipHeader) ? ipHeader[0] : ipHeader)?.split(',')[0]?.trim()
    || req.socket?.remoteAddress
    || 'desconhecido';

  if (!podeRequisitar(ip)) {
    res.status(429).json({ erro: 'Muitas tentativas. Aguarde alguns minutos e tente novamente.' });
    return;
  }

  try {
    const resultado = await consultarPorCpf(req.body?.cpf);
    res.status(200).json({ ok: true, ...resultado });
  } catch (err) {
    if (err instanceof CpfInvalidoError) {
      res.status(400).json({ erro: err.message });
      return;
    }
    console.error('[consultar]', err);
    res.status(502).json({ erro: 'Não foi possível consultar a transportadora agora. Tente novamente em instantes.' });
  }
}
