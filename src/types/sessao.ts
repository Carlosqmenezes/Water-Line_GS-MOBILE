import type { FonteDados } from './preferencias';

/** Agente que entrou no app. Nunca inclui a matrícula, a senha nem a localização. */
export type AgenteDaSessao = {
  id: number;
  nome: string;
  funcao: string;
};

/** Sessão guardada no aparelho depois do login. */
export type Sessao = {
  /** Token JWT enviado no cabeçalho Authorization das rotas do agente. */
  token: string;
  /** Momento (ISO 8601) em que o token deixa de valer. */
  expiraEm: string;
  agente: AgenteDaSessao;
  /** De onde veio o login: uma sessão de demonstração não vale para a central, e vice-versa. */
  origem: FonteDados;
};

/** Por que o agente voltou para a tela de login sem ter pedido para sair. */
export type MotivoDaSaida = 'sessao_expirada';
