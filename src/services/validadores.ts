// Validação do que chega da API. Nada entra no estado do app sem passar por aqui,
// para que uma resposta fora do formato não derrube a tela.

import type {
  AgenteServico,
  Alerta,
  BocaDeLobo,
  Chamado,
  ChamadoProximo,
  Login,
  NivelAlerta,
  StatusChamado,
  TipoChamado,
  TipoDiagnostico,
} from '@/types/api';

import { ApiErro } from './apiErro';

type Objeto = Record<string, unknown>;

const TIPOS_CHAMADO: readonly TipoChamado[] = ['Preventivo', 'Manutencao', 'Urgente', 'Emergencia'];
const STATUS_CHAMADO: readonly StatusChamado[] = ['Aberto', 'Aceito', 'Concluido', 'Cancelado'];
const DIAGNOSTICOS: readonly TipoDiagnostico[] = [
  'Normal',
  'EntradaBloqueada',
  'SedimentoAcumulando',
  'TuboEntupido',
  'AguaSubindo',
  'NivelCritico',
];
const NIVEIS_ALERTA: readonly NivelAlerta[] = ['AlertaPrecoce', 'Emergencia'];

function invalido(campo: string): ApiErro {
  return new ApiErro('resposta_invalida', `Resposta inesperada da central (campo ${campo}).`);
}

function comoObjeto(valor: unknown, campo: string): Objeto {
  if (typeof valor !== 'object' || valor === null || Array.isArray(valor)) {
    throw invalido(campo);
  }
  return valor as Objeto;
}

function numero(objeto: Objeto, campo: string): number {
  const valor = objeto[campo];
  if (typeof valor !== 'number' || !Number.isFinite(valor)) {
    throw invalido(campo);
  }
  return valor;
}

function numeroOuNulo(objeto: Objeto, campo: string): number | null {
  const valor = objeto[campo];
  return valor === null || valor === undefined ? null : numero(objeto, campo);
}

function texto(objeto: Objeto, campo: string): string {
  const valor = objeto[campo];
  if (typeof valor !== 'string') {
    throw invalido(campo);
  }
  return valor;
}

function textoOuNulo(objeto: Objeto, campo: string): string | null {
  const valor = objeto[campo];
  return valor === null || valor === undefined ? null : texto(objeto, campo);
}

function booleano(objeto: Objeto, campo: string): boolean {
  const valor = objeto[campo];
  if (typeof valor !== 'boolean') {
    throw invalido(campo);
  }
  return valor;
}

function umDe<T extends string>(objeto: Objeto, campo: string, opcoes: readonly T[]): T {
  const valor = objeto[campo];
  const encontrado = opcoes.find((opcao) => opcao === valor);
  if (encontrado === undefined) {
    throw invalido(campo);
  }
  return encontrado;
}

export function lerLista<T>(valor: unknown, lerItem: (item: unknown) => T): T[] {
  if (!Array.isArray(valor)) {
    throw invalido('lista');
  }
  return valor.map(lerItem);
}

export function lerChamadoProximo(valor: unknown): ChamadoProximo {
  const o = comoObjeto(valor, 'chamado');
  return {
    id: numero(o, 'id'),
    tipo: umDe(o, 'tipo', TIPOS_CHAMADO),
    status: umDe(o, 'status', STATUS_CHAMADO),
    prioridade: numero(o, 'prioridade'),
    abertoEm: texto(o, 'abertoEm'),
    agenteId: numeroOuNulo(o, 'agenteId'),
    bocaDeLoboId: numero(o, 'bocaDeLoboId'),
    codigoBocaDeLobo: texto(o, 'codigoBocaDeLobo'),
    endereco: texto(o, 'endereco'),
    latitude: numero(o, 'latitude'),
    longitude: numero(o, 'longitude'),
    diagnostico: umDe(o, 'diagnostico', DIAGNOSTICOS),
    distanciaMetros: numero(o, 'distanciaMetros'),
  };
}

export function lerChamado(valor: unknown): Chamado {
  const o = comoObjeto(valor, 'chamado');
  return {
    id: numero(o, 'id'),
    bocaDeLoboId: numero(o, 'bocaDeLoboId'),
    agenteId: numeroOuNulo(o, 'agenteId'),
    tipo: umDe(o, 'tipo', TIPOS_CHAMADO),
    status: umDe(o, 'status', STATUS_CHAMADO),
    prioridade: numero(o, 'prioridade'),
    abertoEm: texto(o, 'abertoEm'),
    aceitoEm: textoOuNulo(o, 'aceitoEm'),
    concluidoEm: textoOuNulo(o, 'concluidoEm'),
    possuiFotoAntes: booleano(o, 'possuiFotoAntes'),
    possuiFotoDepois: booleano(o, 'possuiFotoDepois'),
  };
}

export function lerBocaDeLobo(valor: unknown): BocaDeLobo {
  const o = comoObjeto(valor, 'bocaDeLobo');
  return {
    id: numero(o, 'id'),
    codigo: texto(o, 'codigo'),
    endereco: texto(o, 'endereco'),
    latitude: numero(o, 'latitude'),
    longitude: numero(o, 'longitude'),
    profundidadeCm: numero(o, 'profundidadeCm'),
    larguraAberturaCm: numero(o, 'larguraAberturaCm'),
    status: umDe(o, 'status', DIAGNOSTICOS),
    ativa: booleano(o, 'ativa'),
  };
}

export function lerAgenteServico(valor: unknown): AgenteServico {
  const o = comoObjeto(valor, 'agente');
  return {
    id: numero(o, 'id'),
    nome: texto(o, 'nome'),
    funcao: texto(o, 'funcao'),
    emServico: booleano(o, 'emServico'),
  };
}

export function lerLogin(valor: unknown): Login {
  const o = comoObjeto(valor, 'login');
  const token = texto(o, 'token');
  if (token.length === 0) {
    throw invalido('token');
  }
  const expiraEm = texto(o, 'expiraEm');
  if (!Number.isFinite(Date.parse(expiraEm))) {
    throw invalido('expiraEm');
  }
  return { token, expiraEm, agente: lerAgenteServico(o.agente) };
}

export function lerAlerta(valor: unknown): Alerta {
  const o = comoObjeto(valor, 'alerta');
  return {
    id: numero(o, 'id'),
    bocaDeLoboId: numero(o, 'bocaDeLoboId'),
    codigoBocaDeLobo: texto(o, 'codigoBocaDeLobo'),
    nivel: umDe(o, 'nivel', NIVEIS_ALERTA),
    mensagem: texto(o, 'mensagem'),
    criadoEm: texto(o, 'criadoEm'),
  };
}

/**
 * Extrai a mensagem de um ProblemDetails (RFC 7807) devolvido pela API:
 * primeiro o "detail"; nos erros de validação, a primeira mensagem de "errors".
 */
export function lerMensagemDeErro(corpo: unknown): string | null {
  if (typeof corpo !== 'object' || corpo === null) {
    return null;
  }
  const o = corpo as Objeto;
  const erros = o.errors;
  if (typeof erros === 'object' && erros !== null) {
    for (const mensagens of Object.values(erros as Objeto)) {
      if (Array.isArray(mensagens) && typeof mensagens[0] === 'string') {
        return mensagens[0];
      }
    }
  }
  if (typeof o.detail === 'string' && o.detail.length > 0) {
    return o.detail;
  }
  return typeof o.title === 'string' && o.title.length > 0 ? o.title : null;
}
