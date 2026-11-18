import { useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useMemo, useRef, useState } from 'react';

import { useJornada } from '@/contexts/JornadaContext';
import { usePreferencias } from '@/contexts/PreferenciasContext';
import { mensagemParaUsuario } from '@/services/apiErro';
import { lerListaEmCache, salvarListaEmCache } from '@/services/database';
import { LocalizacaoErro, obterPosicao } from '@/services/localizacaoService';
import { lerChamadoProximo } from '@/services/validadores';
import type { ChamadoProximo } from '@/types/api';

import { useApi } from './useApi';

const INTERVALO_ATUALIZACAO_MS = 20_000;

export type OrigemDaLista = 'central' | 'aparelho';

type Estado = {
  itens: ChamadoProximo[];
  carregando: boolean;
  atualizando: boolean;
  erro: string | null;
  origem: OrigemDaLista | null;
  atualizadoEm: string | null;
};

const ESTADO_INICIAL: Estado = {
  itens: [],
  carregando: false,
  atualizando: false,
  erro: null,
  origem: null,
  atualizadoEm: null,
};

export function chaveDoCacheDeChamados(fonteDados: string): string {
  return `chamados-proximos:${fonteDados}`;
}

/**
 * Chamados abertos perto do agente (GET /chamados/proximos).
 * - só consulta em serviço, porque a consulta envia a localização;
 * - atualiza sozinho enquanto a tela está aberta, sem botão;
 * - sem conexão, mostra a última lista guardada no banco local.
 */
export function useChamadosProximos() {
  const api = useApi();
  const db = useSQLiteContext();
  const { emServico } = useJornada();
  const { preferencias } = usePreferencias();
  const { fonteDados, localizacaoDemonstracao } = preferencias;
  const [estado, setEstado] = useState<Estado>(ESTADO_INICIAL);
  // Descarta respostas antigas que cheguem depois de uma consulta mais nova.
  const consultaAtual = useRef(0);

  const carregar = useCallback(
    async (modo: 'inicial' | 'manual' | 'automatico') => {
      const numero = ++consultaAtual.current;
      setEstado((anterior) => ({
        ...anterior,
        carregando: modo === 'inicial',
        atualizando: modo === 'manual',
        erro: modo === 'automatico' ? anterior.erro : null,
      }));

      try {
        const posicao = await obterPosicao(localizacaoDemonstracao);
        const itens = await api.listarChamadosProximos(posicao);
        if (numero !== consultaAtual.current) return;
        setEstado({
          itens,
          carregando: false,
          atualizando: false,
          erro: null,
          origem: 'central',
          atualizadoEm: new Date().toISOString(),
        });
        await salvarListaEmCache(db, chaveDoCacheDeChamados(fonteDados), itens);
      } catch (falha) {
        if (numero !== consultaAtual.current) return;
        const mensagem = falha instanceof LocalizacaoErro ? falha.message : mensagemParaUsuario(falha);
        const guardada = await lerListaEmCache(db, chaveDoCacheDeChamados(fonteDados), lerChamadoProximo).catch(
          () => null,
        );
        if (numero !== consultaAtual.current) return;
        setEstado({
          itens: guardada?.itens ?? [],
          carregando: false,
          atualizando: false,
          erro: mensagem,
          origem: guardada ? 'aparelho' : null,
          atualizadoEm: guardada?.atualizadoEm ?? null,
        });
      }
    },
    [api, db, fonteDados, localizacaoDemonstracao],
  );

  // Consulta ao abrir a tela e depois em intervalos; para quando a tela perde o foco.
  useFocusEffect(
    useCallback(() => {
      if (!emServico) {
        return undefined;
      }
      carregar('inicial').catch(() => undefined);
      const intervalo = setInterval(() => {
        carregar('automatico').catch(() => undefined);
      }, INTERVALO_ATUALIZACAO_MS);
      return () => {
        clearInterval(intervalo);
        // Invalida a consulta em andamento: a resposta dela não deve mais entrar na tela.
        consultaAtual.current += 1;
      };
    }, [carregar, emServico]),
  );

  const atualizar = useCallback(() => {
    carregar('manual').catch(() => undefined);
  }, [carregar]);

  // A API já ordena; o app reordena para valer também na lista guardada e no mock.
  const chamados = useMemo(
    () => [...estado.itens].sort((a, b) => b.prioridade - a.prioridade || a.distanciaMetros - b.distanciaMetros),
    [estado.itens],
  );

  // Fora de serviço não há consulta nem lista: nada do que foi carregado antes é mostrado.
  const visivel = emServico ? estado : ESTADO_INICIAL;

  return {
    chamados: emServico ? chamados : [],
    carregando: visivel.carregando,
    atualizando: visivel.atualizando,
    erro: visivel.erro,
    origem: visivel.origem,
    atualizadoEm: visivel.atualizadoEm,
    atualizar,
  };
}
