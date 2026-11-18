// Tipos que espelham as respostas da API WaterLine (C#).
// Os enums chegam como texto, por causa do JsonStringEnumConverter da API.

export type TipoChamado = 'Preventivo' | 'Manutencao' | 'Urgente' | 'Emergencia';

export type StatusChamado = 'Aberto' | 'Aceito' | 'Concluido' | 'Cancelado';

export type TipoDiagnostico =
  | 'Normal'
  | 'EntradaBloqueada'
  | 'SedimentoAcumulando'
  | 'TuboEntupido'
  | 'AguaSubindo'
  | 'NivelCritico';

export type NivelAlerta = 'AlertaPrecoce' | 'Emergencia';

export type Coordenada = {
  latitude: number;
  longitude: number;
};

/** Item de GET /chamados/proximos. */
export type ChamadoProximo = {
  id: number;
  tipo: TipoChamado;
  status: StatusChamado;
  prioridade: number;
  abertoEm: string;
  agenteId: number | null;
  bocaDeLoboId: number;
  codigoBocaDeLobo: string;
  endereco: string;
  latitude: number;
  longitude: number;
  diagnostico: TipoDiagnostico;
  distanciaMetros: number;
};

/** Resposta de POST /chamados/{id}/aceitar e /concluir. */
export type Chamado = {
  id: number;
  bocaDeLoboId: number;
  agenteId: number | null;
  tipo: TipoChamado;
  status: StatusChamado;
  prioridade: number;
  abertoEm: string;
  aceitoEm: string | null;
  concluidoEm: string | null;
  possuiFotoAntes: boolean;
  possuiFotoDepois: boolean;
};

/** Item de GET /bocas-de-lobo. */
export type BocaDeLobo = {
  id: number;
  codigo: string;
  endereco: string;
  latitude: number;
  longitude: number;
  profundidadeCm: number;
  larguraAberturaCm: number;
  status: TipoDiagnostico;
  ativa: boolean;
};

/** Resposta de POST /agentes/{id}/servico. A API não devolve a localização. */
export type AgenteServico = {
  id: number;
  nome: string;
  funcao: string;
  emServico: boolean;
};

/** Item de GET /alertas. */
export type Alerta = {
  id: number;
  bocaDeLoboId: number;
  codigoBocaDeLobo: string;
  nivel: NivelAlerta;
  mensagem: string;
  criadoEm: string;
};

/** Foto guardada no aparelho, pronta para o envio em multipart/form-data. */
export type FotoParaEnvio = {
  uri: string;
  nome: string;
  tipo: string;
  /** Lê o conteúdo do arquivo guardado no aparelho, para o envio multipart. */
  lerBytes: () => Promise<Uint8Array>;
};

/** Resposta de POST /auth/login. */
export type Login = {
  /** Token JWT para o cabeçalho Authorization. */
  token: string;
  expiraEm: string;
  agente: AgenteServico;
};
