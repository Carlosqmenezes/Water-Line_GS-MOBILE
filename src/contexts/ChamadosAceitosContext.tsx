// Chamados aceitos pelo agente que está com a sessão aberta. A fonte da verdade é o banco local (SQLite):
// tudo o que o gari faz é gravado no aparelho primeiro e enviado à API depois.

import { useSQLiteContext } from 'expo-sqlite';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { AppState } from 'react-native';

import { useApi } from '@/hooks/useApi';
import { ehApiErro, mensagemParaUsuario } from '@/services/apiErro';
import {
  atualizarSituacao,
  buscarChamadoAceito,
  limparEncerrados,
  listarChamadosAceitos,
  salvarChamadoAceito,
  salvarFoto,
} from '@/services/database';
import { capturarFoto, type OrigemFoto } from '@/services/fotoService';
import { obterPosicao } from '@/services/localizacaoService';
import { sincronizarPendentes } from '@/services/sincronizacaoService';
import type { ChamadoProximo } from '@/types/api';
import type { ChamadoAceito, EtapaFoto, ResultadoSincronizacao } from '@/types/chamado';

import { useJornada } from './JornadaContext';
import { usePreferencias } from './PreferenciasContext';

const INTERVALO_SINCRONIZACAO_MS = 30_000;
const INTERVALO_LOCALIZACAO_MS = 60_000;

type ChamadosAceitosContextValor = {
  chamados: ChamadoAceito[];
  emAndamento: ChamadoAceito[];
  aguardandoEnvio: ChamadoAceito[];
  encerrados: ChamadoAceito[];
  carregando: boolean;
  sincronizando: boolean;
  recarregar: () => Promise<void>;
  /** Aceita o chamado na API e o grava no banco local. Lança erro com mensagem pronta para a tela. */
  aceitar: (chamado: ChamadoProximo) => Promise<void>;
  /** Abre a câmera e grava a foto. Devolve false se o usuário cancelou. */
  registrarFoto: (chamadoId: number, etapa: EtapaFoto, origem: OrigemFoto) => Promise<boolean>;
  /** Coloca o chamado na fila de envio e tenta enviar na hora. Devolve o chamado atualizado. */
  concluir: (chamadoId: number) => Promise<ChamadoAceito | null>;
  sincronizar: () => Promise<ResultadoSincronizacao>;
  limparHistorico: () => Promise<void>;
};

const ChamadosAceitosContext = createContext<ChamadosAceitosContextValor | null>(null);

type Props = {
  children: ReactNode;
};

export function ChamadosAceitosProvider({ children }: Props) {
  const db = useSQLiteContext();
  const api = useApi();
  const { preferencias } = usePreferencias();
  const { agenteId, emServico, saidaPendente, reenviarSaidaPendente } = useJornada();
  const { fonteDados, localizacaoDemonstracao } = preferencias;

  const [chamados, setChamados] = useState<ChamadoAceito[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [sincronizando, setSincronizando] = useState(false);
  // Evita duas sincronizações ao mesmo tempo (intervalo + toque no botão).
  const sincronizacaoEmCurso = useRef(false);

  const recarregar = useCallback(async () => {
    const lista = await listarChamadosAceitos(db, fonteDados, agenteId);
    setChamados(lista);
  }, [agenteId, db, fonteDados]);

  useEffect(() => {
    let ativo = true;
    listarChamadosAceitos(db, fonteDados, agenteId)
      .then((lista) => {
        if (ativo) setChamados(lista);
      })
      .catch(() => {
        if (ativo) setChamados([]);
      })
      .finally(() => {
        if (ativo) setCarregando(false);
      });
    return () => {
      ativo = false;
    };
  }, [agenteId, db, fonteDados]);

  const emAndamento = useMemo(() => chamados.filter((c) => c.situacao === 'em_andamento'), [chamados]);
  const aguardandoEnvio = useMemo(() => chamados.filter((c) => c.situacao === 'envio_pendente'), [chamados]);
  const encerrados = useMemo(
    () => chamados.filter((c) => c.situacao === 'concluido' || c.situacao === 'cancelado'),
    [chamados],
  );

  const sincronizar = useCallback(async (): Promise<ResultadoSincronizacao> => {
    if (sincronizacaoEmCurso.current) {
      return { enviados: 0, pendentes: 0, recusados: 0 };
    }
    sincronizacaoEmCurso.current = true;
    setSincronizando(true);
    try {
      await reenviarSaidaPendente();
      const resultado = await sincronizarPendentes(db, api, fonteDados, agenteId);
      await recarregar();
      return resultado;
    } finally {
      sincronizacaoEmCurso.current = false;
      setSincronizando(false);
    }
  }, [agenteId, api, db, fonteDados, recarregar, reenviarSaidaPendente]);

  const aceitar = useCallback(
    async (chamado: ChamadoProximo) => {
      let aceito;
      try {
        aceito = await api.aceitarChamado(chamado.id, agenteId);
      } catch (erro) {
        if (ehApiErro(erro) && erro.tipo === 'conflito') {
          throw new Error('Esse chamado não está mais disponível. Outro agente pode ter aceitado, ou ele foi cancelado.');
        }
        throw new Error(mensagemParaUsuario(erro));
      }
      await salvarChamadoAceito(db, {
        id: chamado.id,
        origem: fonteDados,
        agenteId,
        tipo: chamado.tipo,
        prioridade: chamado.prioridade,
        bocaDeLoboId: chamado.bocaDeLoboId,
        codigoBocaDeLobo: chamado.codigoBocaDeLobo,
        endereco: chamado.endereco,
        latitude: chamado.latitude,
        longitude: chamado.longitude,
        diagnostico: chamado.diagnostico,
        aceitoEm: aceito.aceitoEm ?? new Date().toISOString(),
      });
      await recarregar();
    },
    [agenteId, api, db, fonteDados, recarregar],
  );

  const registrarFoto = useCallback(
    async (chamadoId: number, etapa: EtapaFoto, origem: OrigemFoto) => {
      const uri = await capturarFoto(chamadoId, etapa, origem);
      if (uri === null) {
        return false;
      }
      await salvarFoto(db, fonteDados, chamadoId, etapa, uri);
      await recarregar();
      return true;
    },
    [db, fonteDados, recarregar],
  );

  const concluir = useCallback(
    async (chamadoId: number) => {
      await atualizarSituacao(db, fonteDados, chamadoId, 'envio_pendente', null);
      await sincronizar();
      return buscarChamadoAceito(db, fonteDados, chamadoId);
    },
    [db, fonteDados, sincronizar],
  );

  const limparHistorico = useCallback(async () => {
    await limparEncerrados(db, fonteDados, agenteId);
    await recarregar();
  }, [agenteId, db, fonteDados, recarregar]);

  // Enquanto houver algo na fila, tenta enviar de tempos em tempos e quando o app volta à frente.
  const haPendencias = aguardandoEnvio.length > 0 || saidaPendente;
  useEffect(() => {
    if (!haPendencias) {
      return;
    }
    const intervalo = setInterval(() => {
      sincronizar().catch(() => undefined);
    }, INTERVALO_SINCRONIZACAO_MS);
    const assinatura = AppState.addEventListener('change', (estado) => {
      if (estado === 'active') {
        sincronizar().catch(() => undefined);
      }
    });
    return () => {
      clearInterval(intervalo);
      assinatura.remove();
    };
  }, [haPendencias, sincronizar]);

  // A localização só é atualizada na central em serviço E com chamado em andamento.
  const acompanharLocalizacao = emServico && emAndamento.length > 0;
  useEffect(() => {
    if (!acompanharLocalizacao) {
      return;
    }
    const intervalo = setInterval(() => {
      obterPosicao(localizacaoDemonstracao)
        .then((posicao) => api.entrarEmServico(agenteId, posicao))
        .catch(() => undefined);
    }, INTERVALO_LOCALIZACAO_MS);
    return () => clearInterval(intervalo);
  }, [acompanharLocalizacao, agenteId, api, localizacaoDemonstracao]);

  const valor = useMemo<ChamadosAceitosContextValor>(
    () => ({
      chamados,
      emAndamento,
      aguardandoEnvio,
      encerrados,
      carregando,
      sincronizando,
      recarregar,
      aceitar,
      registrarFoto,
      concluir,
      sincronizar,
      limparHistorico,
    }),
    [
      chamados,
      emAndamento,
      aguardandoEnvio,
      encerrados,
      carregando,
      sincronizando,
      recarregar,
      aceitar,
      registrarFoto,
      concluir,
      sincronizar,
      limparHistorico,
    ],
  );

  return <ChamadosAceitosContext.Provider value={valor}>{children}</ChamadosAceitosContext.Provider>;
}

export function useChamadosAceitos(): ChamadosAceitosContextValor {
  const contexto = useContext(ChamadosAceitosContext);
  if (contexto === null) {
    throw new Error('useChamadosAceitos precisa estar dentro de ChamadosAceitosProvider.');
  }
  return contexto;
}
