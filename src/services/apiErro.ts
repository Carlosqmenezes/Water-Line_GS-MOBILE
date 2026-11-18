/**
 * Erro de comunicação com a API, já classificado para a interface decidir o que fazer:
 * - rede: sem conexão, tempo esgotado ou API fora do ar (dá para tentar de novo depois);
 * - validacao (400): dados recusados;
 * - nao_autorizado (401): matrícula ou senha erradas, ou sessão expirada;
 * - proibido (403): o login não pertence ao agente da ação;
 * - nao_encontrado (404);
 * - conflito (409): o chamado mudou de situação (aceito por outro, cancelado por chuva);
 * - regra (422): regra de negócio (fora do raio, sensor ainda não confirma a limpeza);
 * - muitas_tentativas (429): logins demais em pouco tempo;
 * - servidor (5xx) e resposta_invalida: falha do outro lado.
 */
export type TipoApiErro =
  | 'rede'
  | 'validacao'
  | 'nao_autorizado'
  | 'proibido'
  | 'nao_encontrado'
  | 'conflito'
  | 'regra'
  | 'muitas_tentativas'
  | 'servidor'
  | 'resposta_invalida';

export class ApiErro extends Error {
  readonly tipo: TipoApiErro;
  readonly status: number | null;

  constructor(tipo: TipoApiErro, mensagem: string, status: number | null = null) {
    super(mensagem);
    this.name = 'ApiErro';
    this.tipo = tipo;
    this.status = status;
  }
}

export function ehApiErro(erro: unknown): erro is ApiErro {
  return erro instanceof ApiErro;
}

/** Mensagem curta e simples para mostrar ao gari, sem detalhes técnicos. */
export function mensagemParaUsuario(erro: unknown): string {
  if (ehApiErro(erro)) {
    switch (erro.tipo) {
      case 'rede':
        return 'Sem conexão com a central. Confira o sinal e tente de novo.';
      case 'servidor':
        return 'A central está com problema. Tente de novo em alguns minutos.';
      case 'resposta_invalida':
        return 'A central respondeu de um jeito inesperado. Tente de novo.';
      default:
        return erro.message;
    }
  }
  return 'Algo deu errado. Tente de novo.';
}
