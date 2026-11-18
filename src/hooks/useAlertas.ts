import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';

import type { Alerta } from '@/types/api';

import { useApi } from './useApi';

const INTERVALO_ATUALIZACAO_MS = 30_000;
const LIMITE_DE_ALERTAS = 3;
const VALIDADE_MS = 6 * 60 * 60 * 1000;

function ehRecente(alerta: Alerta): boolean {
  const criadoEm = new Date(/[zZ]|[+-]\d{2}:\d{2}$/.test(alerta.criadoEm) ? alerta.criadoEm : `${alerta.criadoEm}Z`);
  return Date.now() - criadoEm.getTime() <= VALIDADE_MS;
}

/**
 * Avisos de água subindo ou emergência (GET /alertas) das últimas 6 horas.
 * É informação de segurança para o gari; se a consulta falhar, a tela segue sem os avisos.
 */
export function useAlertas(): Alerta[] {
  const api = useApi();
  const [alertas, setAlertas] = useState<Alerta[]>([]);

  useFocusEffect(
    useCallback(() => {
      let ativo = true;
      const consultar = () => {
        api
          .listarAlertas(LIMITE_DE_ALERTAS)
          .then((lista) => {
            if (ativo) setAlertas(lista.filter(ehRecente));
          })
          .catch(() => {
            if (ativo) setAlertas([]);
          });
      };
      consultar();
      const intervalo = setInterval(consultar, INTERVALO_ATUALIZACAO_MS);
      return () => {
        ativo = false;
        clearInterval(intervalo);
      };
    }, [api]),
  );

  return alertas;
}
