const form = document.getElementById('form-cpf');
const inputCpf = document.getElementById('cpf');
const btnConsultar = document.getElementById('btn-consultar');
const areaMensagem = document.getElementById('area-mensagem');
const areaResultados = document.getElementById('area-resultados');

inputCpf.addEventListener('input', () => {
  let v = inputCpf.value.replace(/\D/g, '').slice(0, 11);
  if (v.length > 9) v = v.replace(/(\d{3})(\d{3})(\d{3})(\d{1,2})/, '$1.$2.$3-$4');
  else if (v.length > 6) v = v.replace(/(\d{3})(\d{3})(\d{1,3})/, '$1.$2.$3');
  else if (v.length > 3) v = v.replace(/(\d{3})(\d{1,3})/, '$1.$2');
  inputCpf.value = v;
});

function mostrarMensagem(tipo, texto) {
  areaMensagem.innerHTML = `<div class="mensagem ${tipo}">${texto}</div>`;
}

function limparMensagem() {
  areaMensagem.innerHTML = '';
}

function formatarEndereco(end) {
  if (!end) return 'Endereço não informado.';
  const partes = [
    [end.logradouro, end.numero].filter(Boolean).join(', '),
    end.complemento,
    end.bairro,
    [end.cidade, end.uf].filter(Boolean).join(' - '),
    end.cep,
  ].filter(Boolean);
  return partes.join(' · ') || 'Endereço não informado.';
}

function formatarData(iso) {
  if (!iso) return null;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString('pt-BR');
}

function renderPedido(pedido) {
  const previsao = formatarData(pedido.previsaoEntrega);
  const emissaoNota = formatarData(pedido.notaFiscal?.emissao);

  return `
    <section class="card pedido">
      <div class="linha-topo">
        <span class="numero-pedido">Pedido nº ${pedido.ordemId}</span>
        <span class="status-pill">${pedido.status || 'Em andamento'}</span>
      </div>

      <div class="bloco-info">
        <h3>Destinatário</h3>
        <p>${pedido.cliente || '—'}</p>
      </div>

      <div class="bloco-info">
        <h3>Endereço de entrega</h3>
        <p>${formatarEndereco(pedido.endereco)}</p>
      </div>

      ${previsao ? `
      <div class="bloco-info">
        <h3>Previsão de entrega</h3>
        <p>${previsao}</p>
      </div>` : ''}

      <div class="bloco-info">
        <h3>Nota fiscal</h3>
        <p>
          ${pedido.notaFiscal?.numero ? `Nº ${pedido.notaFiscal.numero}` : 'Não disponível'}
          ${pedido.notaFiscal?.serie ? ` · série ${pedido.notaFiscal.serie}` : ''}
          ${pedido.notaFiscal?.valor ? ` · R$ ${pedido.notaFiscal.valor}` : ''}
          ${emissaoNota ? ` · emitida em ${emissaoNota}` : ''}
        </p>
      </div>

      <div class="token-box">
        <div class="rotulo">Código de confirmação de entrega</div>
        <div class="digitos">${pedido.tokenConfirmacao}</div>
        <div class="instrucao">
          Mostre este código ao entregador somente no momento em que receber o pedido em mãos.
          Não compartilhe com ninguém antes disso.
        </div>
      </div>
    </section>
  `;
}

form.addEventListener('submit', async (evento) => {
  evento.preventDefault();
  limparMensagem();
  areaResultados.innerHTML = '';

  const cpf = inputCpf.value.replace(/\D/g, '');
  if (cpf.length !== 11) {
    mostrarMensagem('erro', 'Digite um CPF válido com 11 números.');
    return;
  }

  btnConsultar.disabled = true;
  btnConsultar.innerHTML = '<span class="spinner"></span> Consultando...';

  try {
    const resp = await fetch('/api/consultar', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ cpf }),
    });
    const dados = await resp.json();

    if (!resp.ok) {
      mostrarMensagem('erro', dados.erro || 'Não foi possível consultar seu pedido agora.');
      return;
    }

    if (!dados.pedidos || dados.pedidos.length === 0) {
      mostrarMensagem('info', `Nenhum pedido em andamento encontrado para o CPF ${dados.cpfMascarado}.`);
      return;
    }

    areaResultados.innerHTML = dados.pedidos.map(renderPedido).join('');
  } catch (err) {
    mostrarMensagem('erro', 'Falha de conexão. Verifique sua internet e tente novamente.');
  } finally {
    btnConsultar.disabled = false;
    btnConsultar.textContent = 'Consultar pedido';
  }
});
