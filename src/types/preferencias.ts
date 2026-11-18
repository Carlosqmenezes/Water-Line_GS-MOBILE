export type Tema = 'claro' | 'escuro';

export type TamanhoTexto = 'normal' | 'grande' | 'maior';

/** De onde vêm os dados: da API C# ou do mock de demonstração embutido no app. */
export type FonteDados = 'api' | 'demonstracao';

/** Preferências guardadas no aparelho com AsyncStorage. */
export type Preferencias = {
  apiUrl: string;
  tema: Tema;
  tamanhoTexto: TamanhoTexto;
  fonteDados: FonteDados;
  /** Usa um ponto fixo perto das bocas de lobo de exemplo no lugar do GPS. */
  localizacaoDemonstracao: boolean;
};

/** Estado da jornada guardado para sobreviver ao fechamento do app. Nunca inclui a localização. */
export type JornadaSalva = {
  /** Agente a quem esta jornada pertence. Outro agente que entre no mesmo aparelho começa do zero. */
  agenteId: number | null;
  emServico: boolean;
  /** O agente saiu de serviço sem conexão; a central ainda precisa ser avisada. */
  saidaPendente: boolean;
};
