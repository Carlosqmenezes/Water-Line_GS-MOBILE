import { useMemo } from 'react';

import { usePreferencias } from '@/contexts/PreferenciasContext';
import { escalasTexto, paletas, type Cores } from '@/themes/colors';
import type { Tema } from '@/types/preferencias';

export type TemaAtual = {
  tema: Tema;
  cores: Cores;
  /** Multiplicador do tamanho dos textos escolhido nos Ajustes. */
  escala: number;
};

export function useTema(): TemaAtual {
  const { preferencias } = usePreferencias();
  return useMemo(
    () => ({
      tema: preferencias.tema,
      cores: paletas[preferencias.tema],
      escala: escalasTexto[preferencias.tamanhoTexto],
    }),
    [preferencias.tema, preferencias.tamanhoTexto],
  );
}
