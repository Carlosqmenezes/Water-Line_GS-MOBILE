// Guarda a sessão (token do login) no armazenamento seguro do aparelho:
// Keystore no Android e Keychain no iOS, por meio do expo-secure-store.
// A senha nunca é guardada; só o token, que expira sozinho.

import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

import type { FonteDados } from '@/types/preferencias';
import type { Sessao } from '@/types/sessao';

const CHAVE_SESSAO = 'waterline.sessao';
const ORIGENS: readonly FonteDados[] = ['api', 'demonstracao'];

// O expo-secure-store não existe no navegador. A versão web serve só para testes,
// então ali a sessão vai para o AsyncStorage.
const usaCofre = Platform.OS !== 'web';

async function lerTexto(): Promise<string | null> {
  return usaCofre ? SecureStore.getItemAsync(CHAVE_SESSAO) : AsyncStorage.getItem(CHAVE_SESSAO);
}

/** Indica se o token ainda vale. Uma data ilegível conta como expirada. */
export function sessaoValida(sessao: Sessao, agora: Date = new Date()): boolean {
  const expiraEm = Date.parse(sessao.expiraEm);
  return Number.isFinite(expiraEm) && expiraEm > agora.getTime();
}

function lerSessao(textoSalvo: string | null): Sessao | null {
  if (textoSalvo === null) {
    return null;
  }
  try {
    const valor: unknown = JSON.parse(textoSalvo);
    if (typeof valor !== 'object' || valor === null) {
      return null;
    }
    const salvo = valor as Record<string, unknown>;
    const agente = salvo.agente;
    if (typeof agente !== 'object' || agente === null) {
      return null;
    }
    const dadosDoAgente = agente as Record<string, unknown>;
    const origem = ORIGENS.find((item) => item === salvo.origem);

    if (
      typeof salvo.token !== 'string' ||
      salvo.token.length === 0 ||
      typeof salvo.expiraEm !== 'string' ||
      origem === undefined ||
      typeof dadosDoAgente.id !== 'number' ||
      !Number.isInteger(dadosDoAgente.id) ||
      typeof dadosDoAgente.nome !== 'string' ||
      typeof dadosDoAgente.funcao !== 'string'
    ) {
      return null;
    }

    return {
      token: salvo.token,
      expiraEm: salvo.expiraEm,
      origem,
      agente: { id: dadosDoAgente.id, nome: dadosDoAgente.nome, funcao: dadosDoAgente.funcao },
    };
  } catch {
    return null;
  }
}

/** Lê a sessão salva. Devolve null se não houver, se estiver ilegível ou se o token já expirou. */
export async function carregarSessao(): Promise<Sessao | null> {
  const sessao = lerSessao(await lerTexto());
  if (sessao === null) {
    return null;
  }
  if (!sessaoValida(sessao)) {
    await apagarSessao();
    return null;
  }
  return sessao;
}

export async function salvarSessao(sessao: Sessao): Promise<void> {
  const texto = JSON.stringify(sessao);
  if (usaCofre) {
    await SecureStore.setItemAsync(CHAVE_SESSAO, texto);
  } else {
    await AsyncStorage.setItem(CHAVE_SESSAO, texto);
  }
}

export async function apagarSessao(): Promise<void> {
  if (usaCofre) {
    await SecureStore.deleteItemAsync(CHAVE_SESSAO);
  } else {
    await AsyncStorage.removeItem(CHAVE_SESSAO);
  }
}
