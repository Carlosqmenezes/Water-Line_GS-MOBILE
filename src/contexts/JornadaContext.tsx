// Jornada do agente que está com a sessão aberta: entrar e sair de serviço.
// A localização só é lida e enviada enquanto o agente está em serviço.

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

import { useApi } from '@/hooks/useApi';
import { ehApiErro, mensagemParaUsuario } from '@/services/apiErro';
import { LocalizacaoErro, obterPosicao } from '@/services/localizacaoService';
import { carregarJornada, jornadaPadrao, salvarJornada } from '@/services/storageService';
import type { JornadaSalva } from '@/types/preferencias';
import type { AgenteDaSessao } from '@/types/sessao';

import { usePreferencias } from './PreferenciasContext';

type JornadaContextValor = {
  /** Agente que entrou no app (vem do login). */
  agenteId: number;
  nomeAgente: string;
  funcaoAgente: string;
  emServico: boolean;
  /** A saída de serviço foi feita sem conexão e ainda não chegou à central. */
  saidaPendente: boolean;
  carregando: boolean;
  processando: boolean;
  erro: string | null;
  entrarEmServico: () => Promise<void>;
  sairDeServico: () => Promise<void>;
  /** Tenta avisar a central de uma saída feita sem conexão. */
  reenviarSaidaPendente: () => Promise<void>;
  limparErro: () => void;
};

const JornadaContext = createContext<JornadaContextValor | null>(null);

type Props = {
  agente: AgenteDaSessao;
  children: ReactNode;
};

export function JornadaProvider({ agente, children }: Props) {
  const api = useApi();
  const { preferencias } = usePreferencias();
  const agenteId = agente.id;
  const [jornadaSalva, setJornada] = useState<JornadaSalva>(jornadaPadrao);
  const [carregando, setCarregando] = useState(true);
  const [processando, setProcessando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  useEffect(() => {
    let ativo = true;
    carregarJornada()
      .then((salva) => {
        if (ativo) setJornada(salva);
      })
      .catch(() => {
        // Sem leitura do armazenamento, começa fora de serviço.
      })
      .finally(() => {
        if (ativo) setCarregando(false);
      });
    return () => {
      ativo = false;
    };
  }, []);

  // A jornada guardada só vale para o agente que a criou. Outro agente no mesmo
  // aparelho começa fora de serviço.
  const jornada = useMemo<JornadaSalva>(
    () => (jornadaSalva.agenteId === agenteId ? jornadaSalva : { ...jornadaPadrao, agenteId }),
    [jornadaSalva, agenteId],
  );

  const gravar = useCallback(async (nova: JornadaSalva) => {
    setJornada(nova);
    try {
      await salvarJornada(nova);
    } catch {
      // A jornada continua valendo em memória mesmo se a gravação falhar.
    }
  }, []);

  const entrarEmServico = useCallback(async () => {
    setProcessando(true);
    setErro(null);
    try {
      const posicao = await obterPosicao(preferencias.localizacaoDemonstracao);
      await api.entrarEmServico(agenteId, posicao);
      await gravar({ agenteId, emServico: true, saidaPendente: false });
    } catch (falha) {
      setErro(falha instanceof LocalizacaoErro ? falha.message : mensagemParaUsuario(falha));
    } finally {
      setProcessando(false);
    }
  }, [agenteId, api, gravar, preferencias.localizacaoDemonstracao]);

  const sairDeServico = useCallback(async () => {
    setProcessando(true);
    setErro(null);
    try {
      await api.sairDeServico(agenteId);
      await gravar({ ...jornada, emServico: false, saidaPendente: false });
    } catch (falha) {
      // Com a sessão expirada o app volta ao login; a saída fica pendente do mesmo jeito.
      if (ehApiErro(falha) && (falha.tipo === 'rede' || falha.tipo === 'servidor' || falha.tipo === 'nao_autorizado')) {
        // Sem conexão, o agente sai assim mesmo: o app para de usar a localização agora
        // e avisa a central quando o sinal voltar.
        await gravar({ ...jornada, emServico: false, saidaPendente: true });
      } else {
        setErro(mensagemParaUsuario(falha));
      }
    } finally {
      setProcessando(false);
    }
  }, [agenteId, api, gravar, jornada]);

  const reenviarSaidaPendente = useCallback(async () => {
    if (!jornada.saidaPendente || jornada.emServico) {
      return;
    }
    try {
      await api.sairDeServico(agenteId);
      await gravar({ ...jornada, saidaPendente: false });
    } catch {
      // Continua pendente; a próxima rodada de sincronização tenta de novo.
    }
  }, [agenteId, api, gravar, jornada]);

  const limparErro = useCallback(() => setErro(null), []);

  const valor = useMemo<JornadaContextValor>(
    () => ({
      agenteId,
      nomeAgente: agente.nome,
      funcaoAgente: agente.funcao,
      emServico: jornada.emServico,
      saidaPendente: jornada.saidaPendente,
      carregando,
      processando,
      erro,
      entrarEmServico,
      sairDeServico,
      reenviarSaidaPendente,
      limparErro,
    }),
    [
      agenteId,
      agente.nome,
      agente.funcao,
      jornada,
      carregando,
      processando,
      erro,
      entrarEmServico,
      sairDeServico,
      reenviarSaidaPendente,
      limparErro,
    ],
  );

  return <JornadaContext.Provider value={valor}>{children}</JornadaContext.Provider>;
}

export function useJornada(): JornadaContextValor {
  const contexto = useContext(JornadaContext);
  if (contexto === null) {
    throw new Error('useJornada precisa estar dentro de JornadaProvider.');
  }
  return contexto;
}
