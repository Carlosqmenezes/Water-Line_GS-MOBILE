// Preferências locais com AsyncStorage: endereço da API, tema e opções de acessibilidade.
// O login (token) não fica aqui: vai para o armazenamento seguro, em sessaoStorage.ts.

import AsyncStorage from '@react-native-async-storage/async-storage';

import type { FonteDados, JornadaSalva, Preferencias, TamanhoTexto, Tema } from '@/types/preferencias';

const CHAVE_PREFERENCIAS = '@waterline/preferencias';
const CHAVE_JORNADA = '@waterline/jornada';

const TEMAS: readonly Tema[] = ['claro', 'escuro'];
const TAMANHOS: readonly TamanhoTexto[] = ['normal', 'grande', 'maior'];
const FONTES: readonly FonteDados[] = ['api', 'demonstracao'];

export const preferenciasPadrao: Preferencias = {
  // Definida em .env (EXPO_PUBLIC_API_URL). O valor reserva serve ao emulador Android.
  apiUrl: process.env.EXPO_PUBLIC_API_URL ?? 'http://10.0.2.2:5080',
  tema: 'claro',
  tamanhoTexto: 'grande',
  fonteDados: 'api',
  localizacaoDemonstracao: true,
};

export const jornadaPadrao: JornadaSalva = {
  agenteId: null,
  emServico: false,
  saidaPendente: false,
};

function opcao<T extends string>(valor: unknown, opcoes: readonly T[], padrao: T): T {
  return opcoes.find((item) => item === valor) ?? padrao;
}

function lerJson(textoSalvo: string | null): Record<string, unknown> {
  if (textoSalvo === null) {
    return {};
  }
  try {
    const valor: unknown = JSON.parse(textoSalvo);
    return typeof valor === 'object' && valor !== null ? (valor as Record<string, unknown>) : {};
  } catch {
    return {};
  }
}

export async function carregarPreferencias(): Promise<Preferencias> {
  const salvo = lerJson(await AsyncStorage.getItem(CHAVE_PREFERENCIAS));
  return {
    apiUrl: typeof salvo.apiUrl === 'string' && salvo.apiUrl.length > 0 ? salvo.apiUrl : preferenciasPadrao.apiUrl,
    tema: opcao(salvo.tema, TEMAS, preferenciasPadrao.tema),
    tamanhoTexto: opcao(salvo.tamanhoTexto, TAMANHOS, preferenciasPadrao.tamanhoTexto),
    fonteDados: opcao(salvo.fonteDados, FONTES, preferenciasPadrao.fonteDados),
    localizacaoDemonstracao:
      typeof salvo.localizacaoDemonstracao === 'boolean'
        ? salvo.localizacaoDemonstracao
        : preferenciasPadrao.localizacaoDemonstracao,
  };
}

export async function salvarPreferencias(preferencias: Preferencias): Promise<void> {
  await AsyncStorage.setItem(CHAVE_PREFERENCIAS, JSON.stringify(preferencias));
}

export async function carregarJornada(): Promise<JornadaSalva> {
  const salvo = lerJson(await AsyncStorage.getItem(CHAVE_JORNADA));
  return {
    agenteId: typeof salvo.agenteId === 'number' && Number.isInteger(salvo.agenteId) ? salvo.agenteId : null,
    emServico: salvo.emServico === true,
    saidaPendente: salvo.saidaPendente === true,
  };
}

export async function salvarJornada(jornada: JornadaSalva): Promise<void> {
  await AsyncStorage.setItem(CHAVE_JORNADA, JSON.stringify(jornada));
}
