const JANELA_MS = 10 * 60 * 1000;
const LIMITE_POR_JANELA = 8;

// Guardado na memória da função. Em serverless (Vercel) isso vale só por
// instância "quente" — não é um limite global garantido entre instâncias.
// Para um rate-limit realmente robusto em produção, use um store externo
// (ex: Upstash Redis / Vercel KV).
const registros = new Map<string, number[]>();

export function podeRequisitar(chave: string): boolean {
  const agora = Date.now();
  const historico = (registros.get(chave) || []).filter((t) => agora - t < JANELA_MS);

  if (historico.length >= LIMITE_POR_JANELA) {
    registros.set(chave, historico);
    return false;
  }

  historico.push(agora);
  registros.set(chave, historico);
  return true;
}
