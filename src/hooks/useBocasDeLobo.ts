import { useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useRef, useState } from 'react';

import { usePreferencias } from '@/contexts/PreferenciasContext';
import { mensagemParaUsuario } from '@/services/apiErro';
import { lerListaEmCache, salvarListaEmCache } from '@/services/database';
import { lerBocaDeLobo } from '@/services/validadores';
import type { BocaDeLobo } from '@/types/api';

import { useApi } from './useApi';
import type { OrigemDaLista } from './useChamadosProximos';

const INTERVALO_ATUALIZACAO_MS = 30_000;

type Estado = {
  bocas: BocaDeLobo[];
  carregando: boolean;
  erro: string | null;
  origem: OrigemDaLista | null;
  atualizadoEm: string | null;
};

/** Bocas de lobo e o status de cada uma (GET /bocas-de-lobo), para o mapa. Não usa a localização. */
export function useBocasDeLobo() {
  const api = useApi();
  const db = useSQLiteContext();
  const { preferencias } = usePreferencias();
  const chave = `bocas-de-lobo:${preferencias.fonteDados}`;
  const [estado, setEstado] = useState<Estado>({
    bocas: [],
    carregando: true,
    erro: null,
    origem: null,
    atualizadoEm: null,
  });
  const consultaAtual = useRef(0);

  const carregar = useCallback(
    async (mostrarCarregando: boolean) => {
      const numero = ++consultaAtual.current;
      if (mostrarCarregando) {
        setEstado((anterior) => ({ ...anterior, carregando: true, erro: null }));
      }
      try {
        const bocas = await api.listarBocasDeLobo();
        if (numero !== consultaAtual.current) return;
        setEstado({ bocas, carregando: false, erro: null, origem: 'central', atualizadoEm: new Date().toISOString() });
        await salvarListaEmCache(db, chave, bocas);
      } catch (falha) {
        if (numero !== consultaAtual.current) return;
        const guardada = await lerListaEmCache(db, chave, lerBocaDeLobo).catch(() => null);
        if (numero !== consultaAtual.current) return;
        setEstado({
          bocas: guardada?.itens ?? [],
          carregando: false,
          erro: mensagemParaUsuario(falha),
          origem: guardada ? 'aparelho' : null,
          atualizadoEm: guardada?.atualizadoEm ?? null,
        });
      }
    },
    [api, chave, db],
  );

  useFocusEffect(
    useCallback(() => {
      carregar(true).catch(() => undefined);
      const intervalo = setInterval(() => {
        carregar(false).catch(() => undefined);
      }, INTERVALO_ATUALIZACAO_MS);
      return () => clearInterval(intervalo);
    }, [carregar]),
  );

  const atualizar = useCallback(() => {
    carregar(true).catch(() => undefined);
  }, [carregar]);

  return { ...estado, atualizar };
}
