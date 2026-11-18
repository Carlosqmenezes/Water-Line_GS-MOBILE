import type { TipoChamado, TipoDiagnostico } from './api';
import type { FonteDados } from './preferencias';

/**
 * Situação do chamado aceito dentro do aparelho:
 * - em_andamento: aceito, aguardando as fotos;
 * - envio_pendente: fotos tiradas, aguardando conexão ou a confirmação do sensor;
 * - concluido: a API confirmou a conclusão;
 * - cancelado: a API recusou (por exemplo, cancelado por chuva).
 */
export type SituacaoLocal = 'em_andamento' | 'envio_pendente' | 'concluido' | 'cancelado';

/** Chamado aceito, como fica guardado no banco local (SQLite). */
export type ChamadoAceito = {
  id: number;
  origem: FonteDados;
  agenteId: number;
  tipo: TipoChamado;
  prioridade: number;
  bocaDeLoboId: number;
  codigoBocaDeLobo: string;
  endereco: string;
  latitude: number;
  longitude: number;
  diagnostico: TipoDiagnostico;
  aceitoEm: string;
  situacao: SituacaoLocal;
  fotoAntes: string | null;
  fotoDepois: string | null;
  ultimoErro: string | null;
  atualizadoEm: string;
};

export type EtapaFoto = 'antes' | 'depois';

/** Resultado de uma rodada de sincronização das conclusões pendentes. */
export type ResultadoSincronizacao = {
  enviados: number;
  pendentes: number;
  recusados: number;
};
