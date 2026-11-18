// Cliente HTTP da API WaterLine (C#). Só este arquivo conhece URLs, verbos e status.

import type { Coordenada, FotoParaEnvio } from '@/types/api';

import { ApiErro, type TipoApiErro } from './apiErro';
import {
  lerAgenteServico,
  lerAlerta,
  lerBocaDeLobo,
  lerChamado,
  lerChamadoProximo,
  lerLista,
  lerLogin,
  lerMensagemDeErro,
} from './validadores';
import type { WaterLineApi } from './waterLineApi';

const TEMPO_LIMITE_MS = 10_000;
const TEMPO_LIMITE_ENVIO_FOTOS_MS = 45_000;

/**
 * Parte de arquivo no formato que o fetch do Expo (expo/fetch) monta no multipart:
 * nome, tipo e uma função que devolve os bytes. Ele não aceita o formato antigo { uri, name, type }.
 */
type ArquivoFormData = { name: string; type: string; bytes: () => Promise<Uint8Array> };

/** O que o cliente precisa saber sobre a sessão do agente. */
export type OpcoesHttpApi = {
  /** Token JWT do login. Sem ele, só o login e as consultas públicas funcionam. */
  token?: string | null;
  /** Chamada quando a central recusa o token (expirado ou inválido), para o app voltar ao login. */
  aoPerderSessao?: () => void;
};

function tipoPorStatus(status: number): TipoApiErro {
  if (status === 400) return 'validacao';
  if (status === 401) return 'nao_autorizado';
  if (status === 403) return 'proibido';
  if (status === 429) return 'muitas_tentativas';
  if (status === 404) return 'nao_encontrado';
  if (status === 409) return 'conflito';
  if (status === 422) return 'regra';
  return 'servidor';
}

function mensagemPadrao(status: number): string {
  if (status === 401) return 'Sua sessão acabou. Entre de novo com a matrícula e a senha.';
  if (status === 403) return 'Esse registro pertence a outro agente.';
  if (status === 429) return 'Muitas tentativas seguidas. Espere um minuto e tente de novo.';
  if (status === 404) return 'Não encontramos esse registro na central.';
  if (status === 409) return 'Esse chamado mudou de situação. Atualize a lista.';
  if (status === 422) return 'A central não permitiu essa ação agora.';
  if (status === 400) return 'A central recusou os dados enviados.';
  return 'A central está com problema. Tente de novo em alguns minutos.';
}

export function normalizarUrl(url: string): string {
  return url.trim().replace(/\/+$/, '');
}

export function urlValida(url: string): boolean {
  return /^https?:\/\/[^\s/]+(:\d+)?(\/.*)?$/i.test(url.trim());
}

function comoArquivo(foto: FotoParaEnvio): Blob {
  const arquivo: ArquivoFormData = { name: foto.nome, type: foto.tipo, bytes: foto.lerBytes };
  // A tipagem do DOM só conhece Blob.
  return arquivo as unknown as Blob;
}

export function criarHttpApi(urlBase: string, { token = null, aoPerderSessao }: OpcoesHttpApi = {}): WaterLineApi {
  const base = normalizarUrl(urlBase);
  const autorizacao: Record<string, string> = token === null ? {} : { Authorization: `Bearer ${token}` };

  async function requisitar(caminho: string, opcoes: RequestInit, tempoLimiteMs: number): Promise<unknown> {
    const controlador = new AbortController();
    const temporizador = setTimeout(() => controlador.abort(), tempoLimiteMs);

    let resposta: Response;
    try {
      resposta = await fetch(`${base}${caminho}`, {
        ...opcoes,
        headers: { Accept: 'application/json', ...autorizacao, ...opcoes.headers },
        signal: controlador.signal,
      });
    } catch (erro) {
      // Falha de rede, API fora do ar ou tempo esgotado: tudo vira "sem conexão".
      if (__DEV__) {
        console.warn(`[httpApi] ${opcoes.method ?? 'GET'} ${caminho} falhou:`, String(erro));
      }
      throw new ApiErro('rede', 'Sem conexão com a central.');
    } finally {
      clearTimeout(temporizador);
    }

    let corpo: unknown = null;
    try {
      const textoCorpo = await resposta.text();
      corpo = textoCorpo.length > 0 ? JSON.parse(textoCorpo) : null;
    } catch {
      corpo = null;
    }

    if (!resposta.ok) {
      // Um 401 numa requisição que levou token significa sessão expirada. No login, é senha errada.
      if (resposta.status === 401 && token !== null) {
        aoPerderSessao?.();
      }
      const mensagem = lerMensagemDeErro(corpo) ?? mensagemPadrao(resposta.status);
      throw new ApiErro(tipoPorStatus(resposta.status), mensagem, resposta.status);
    }
    return corpo;
  }

  function enviarJson(caminho: string, dados: object): Promise<unknown> {
    return requisitar(
      caminho,
      { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(dados) },
      TEMPO_LIMITE_MS,
    );
  }

  return {
    async entrar(matricula: string, senha: string) {
      const corpo = await enviarJson('/auth/login', { matricula, senha });
      return lerLogin(corpo);
    },

    async entrarEmServico(agenteId: number, posicao: Coordenada) {
      const corpo = await enviarJson(`/agentes/${agenteId}/servico`, {
        emServico: true,
        latitude: posicao.latitude,
        longitude: posicao.longitude,
      });
      return lerAgenteServico(corpo);
    },

    async sairDeServico(agenteId: number) {
      const corpo = await enviarJson(`/agentes/${agenteId}/servico`, { emServico: false });
      return lerAgenteServico(corpo);
    },

    async listarChamadosProximos(posicao: Coordenada) {
      const consulta = `lat=${encodeURIComponent(posicao.latitude)}&lng=${encodeURIComponent(posicao.longitude)}`;
      const corpo = await requisitar(`/chamados/proximos?${consulta}`, { method: 'GET' }, TEMPO_LIMITE_MS);
      return lerLista(corpo, lerChamadoProximo);
    },

    async aceitarChamado(chamadoId: number, agenteId: number) {
      const corpo = await enviarJson(`/chamados/${chamadoId}/aceitar`, { agenteId });
      return lerChamado(corpo);
    },

    async concluirChamado(chamadoId: number, agenteId: number, fotoAntes: FotoParaEnvio, fotoDepois: FotoParaEnvio) {
      const formulario = new FormData();
      formulario.append('agenteId', String(agenteId));
      formulario.append('fotoAntes', comoArquivo(fotoAntes));
      formulario.append('fotoDepois', comoArquivo(fotoDepois));
      // Sem Content-Type manual: o fetch monta o multipart com o boundary correto.
      const corpo = await requisitar(
        `/chamados/${chamadoId}/concluir`,
        { method: 'POST', body: formulario },
        TEMPO_LIMITE_ENVIO_FOTOS_MS,
      );
      return lerChamado(corpo);
    },

    async listarBocasDeLobo() {
      const corpo = await requisitar('/bocas-de-lobo?ativa=true', { method: 'GET' }, TEMPO_LIMITE_MS);
      return lerLista(corpo, lerBocaDeLobo);
    },

    async listarAlertas(limite: number) {
      const corpo = await requisitar(`/alertas?limite=${limite}`, { method: 'GET' }, TEMPO_LIMITE_MS);
      return lerLista(corpo, lerAlerta);
    },
  };
}
