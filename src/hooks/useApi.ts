import { useMemo } from 'react';

import { usePreferencias } from '@/contexts/PreferenciasContext';
import { useSessao } from '@/contexts/SessaoContext';
import { criarHttpApi } from '@/services/httpApi';
import { mockApi } from '@/services/mockApi';
import type { WaterLineApi } from '@/services/waterLineApi';

/**
 * Devolve a API C# ou o mock de demonstração, conforme a escolha feita na tela de login.
 * A API C# já sai com o token da sessão e avisa o app quando a central o recusa.
 */
export function useApi(): WaterLineApi {
  const { preferencias } = usePreferencias();
  const { sessao, encerrarSessaoExpirada } = useSessao();
  const token = sessao?.token ?? null;

  return useMemo(() => {
    if (preferencias.fonteDados === 'demonstracao') {
      return mockApi;
    }
    return criarHttpApi(preferencias.apiUrl, {
      token,
      aoPerderSessao: token === null ? undefined : () => encerrarSessaoExpirada(token),
    });
  }, [preferencias.fonteDados, preferencias.apiUrl, token, encerrarSessaoExpirada]);
}
