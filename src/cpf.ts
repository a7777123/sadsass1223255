export function limparCpf(valor: unknown): string {
  return String(valor ?? '').replace(/\D/g, '');
}

export function cpfValido(cpf: string): boolean {
  if (cpf.length !== 11 || /^(\d)\1{10}$/.test(cpf)) return false;

  const calcDigito = (base: string): number => {
    let soma = 0;
    for (let i = 0; i < base.length; i++) {
      soma += Number(base[i]) * (base.length + 1 - i);
    }
    const resto = (soma * 10) % 11;
    return resto === 10 ? 0 : resto;
  };

  const d1 = calcDigito(cpf.slice(0, 9));
  const d2 = calcDigito(cpf.slice(0, 10));
  return d1 === Number(cpf[9]) && d2 === Number(cpf[10]);
}

export function mascararCpf(cpf: string): string {
  return `***.${cpf.slice(3, 6)}.***-${cpf.slice(9, 11)}`;
}
