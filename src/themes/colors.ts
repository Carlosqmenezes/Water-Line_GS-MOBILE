import type { TamanhoTexto, Tema } from '@/types/preferencias';

/**
 * Paleta de alto contraste. Todo par texto/fundo usado no app passa de 7:1 de contraste
 * (nível AAA da WCAG), para leitura na rua, sob sol ou chuva.
 */
export type Cores = {
  fundo: string;
  superficie: string;
  borda: string;
  texto: string;
  textoSecundario: string;
  primaria: string;
  textoSobrePrimaria: string;
  sucesso: string;
  textoSobreSucesso: string;
  perigo: string;
  textoSobrePerigo: string;
  avisoFundo: string;
  avisoTexto: string;
  infoFundo: string;
  infoTexto: string;
};

export const paletas: Record<Tema, Cores> = {
  claro: {
    fundo: '#FFFFFF',
    superficie: '#F1F3F6',
    borda: '#4A5361',
    texto: '#0B0B0B',
    textoSecundario: '#333A45',
    primaria: '#0A3F86',
    textoSobrePrimaria: '#FFFFFF',
    sucesso: '#0A5A27',
    textoSobreSucesso: '#FFFFFF',
    perigo: '#8E1414',
    textoSobrePerigo: '#FFFFFF',
    avisoFundo: '#FFE38F',
    avisoTexto: '#1F1600',
    infoFundo: '#DCEBFF',
    infoTexto: '#06284F',
  },
  escuro: {
    fundo: '#0A0D12',
    superficie: '#171E28',
    borda: '#9AA6B8',
    texto: '#FFFFFF',
    textoSecundario: '#D3DAE4',
    primaria: '#9CCBFF',
    textoSobrePrimaria: '#06131F',
    sucesso: '#7DE8A5',
    textoSobreSucesso: '#04170B',
    perigo: '#FFA8A8',
    textoSobrePerigo: '#1F0505',
    avisoFundo: '#FFD867',
    avisoTexto: '#1F1600',
    infoFundo: '#16304F',
    infoTexto: '#E3F0FF',
  },
};

/** Multiplicador aplicado a todos os textos do app. */
export const escalasTexto: Record<TamanhoTexto, number> = {
  normal: 1,
  grande: 1.2,
  maior: 1.4,
};

export const espacos = {
  pequeno: 8,
  medio: 16,
  grande: 24,
} as const;

/** Altura mínima de qualquer área de toque (botões grandes, para uso com luva). */
export const ALTURA_MINIMA_TOQUE = 60;
