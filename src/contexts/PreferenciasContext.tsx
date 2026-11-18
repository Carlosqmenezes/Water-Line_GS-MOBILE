import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

import { carregarPreferencias, preferenciasPadrao, salvarPreferencias } from '@/services/storageService';
import type { Preferencias } from '@/types/preferencias';

type PreferenciasContextValor = {
  preferencias: Preferencias;
  /** true enquanto as preferências salvas ainda não foram lidas do aparelho. */
  carregando: boolean;
  atualizar: (mudancas: Partial<Preferencias>) => Promise<void>;
};

const PreferenciasContext = createContext<PreferenciasContextValor | null>(null);

type Props = {
  children: ReactNode;
};

export function PreferenciasProvider({ children }: Props) {
  const [preferencias, setPreferencias] = useState<Preferencias>(preferenciasPadrao);
  const [carregando, setCarregando] = useState(true);

  useEffect(() => {
    let ativo = true;
    carregarPreferencias()
      .then((salvas) => {
        if (ativo) setPreferencias(salvas);
      })
      .catch(() => {
        // Sem leitura do armazenamento, o app segue com os valores padrão.
      })
      .finally(() => {
        if (ativo) setCarregando(false);
      });
    return () => {
      ativo = false;
    };
  }, []);

  const atualizar = useCallback(
    async (mudancas: Partial<Preferencias>) => {
      const novas: Preferencias = { ...preferencias, ...mudancas };
      setPreferencias(novas);
      await salvarPreferencias(novas);
    },
    [preferencias],
  );

  const valor = useMemo<PreferenciasContextValor>(
    () => ({ preferencias, carregando, atualizar }),
    [preferencias, carregando, atualizar],
  );

  return <PreferenciasContext.Provider value={valor}>{children}</PreferenciasContext.Provider>;
}

export function usePreferencias(): PreferenciasContextValor {
  const contexto = useContext(PreferenciasContext);
  if (contexto === null) {
    throw new Error('usePreferencias precisa estar dentro de PreferenciasProvider.');
  }
  return contexto;
}
