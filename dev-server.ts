import 'dotenv/config';
import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { consultarPorCpf, CpfInvalidoError } from './src/consultarService.js';
import { podeRequisitar } from './src/rateLimiter.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const PORT = process.env.PORT || 3000;

app.disable('x-powered-by');
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

app.post('/api/consultar', async (req, res) => {
  const ip = req.ip || 'desconhecido';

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
});

app.listen(PORT, () => {
  console.log(`Servidor local rodando em http://localhost:${PORT}`);
});
