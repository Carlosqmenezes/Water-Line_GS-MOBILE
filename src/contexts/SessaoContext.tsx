// Sessão do agente: login com matrícula e senha na API, token guardado no armazenamento
// seguro do aparelho e saída (pedida pelo agente ou quando a central recusa o token).

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

import { criarHttpApi } from '@/services/httpApi';
import { mockApi } from '@/services/mockApi';
import { apagarSessao, carregarSessao, salvarSessao } from '@/services/sessaoStorage';
import type { MotivoDaSaida, Sessao } from '@/types/sessao';

import { usePreferencias } from './PreferenciasContext';

type SessaoContextValor = {
  /** null enquanto ninguém entrou. */
  sessao: Sessao | null;
  /** true enquanto a sessão salva ainda não foi lida do aparelho. */
  carregando: boolean;
  /** Preenchido quando o app voltou ao login sozinho (ex.: sessão expirada). */
  motivoDaSaida: MotivoDaSaida | null;
  /** Confere matrícula e senha na central. Lança ApiErro se o login for recusado. */
  entrar: (matricula: string, senha: string) => Promise<void>;
  sair: () => void;
  /** Encerra a sessão dona deste token, quando a central o recusa. */
  encerrarSessaoExpirada: (token: string) => void;
};

type Estado = {
  sessao: Sessao | null;
  motivoDaSaida: MotivoDaSaida | null;
};

const SessaoContext = createContext<SessaoContextValor | null>(null);

type Props = {
  children: ReactNode;
};

export function SessaoProvider({ children }: Props) {
  const { preferencias } = usePreferencias();
  const { fonteDados, apiUrl } = preferencias;
  const [estado, setEstado] = useState<Estado>({ sessao: null, motivoDaSaida: null });
  const [carregando, setCarregando] = useState(true);

  useEffect(() => {
    let ativo = true;
    carregarSessao()
      .then((salva) => {
        if (ativo && salva !== null) setEstado({ sessao: salva, motivoDaSaida: null });
      })
      .catch(() => {
        // Sem leitura do armazenamento, o agente só precisa entrar de novo.
      })
      .finally(() => {
        if (ativo) setCarregando(false);
      });
    return () => {
      ativo = false;
    };
  }, []);

  // O armazenamento seguro acompanha o estado: entrou, grava; saiu, apaga.
  const sessaoSalva = estado.sessao;
  useEffect(() => {
    if (carregando) {
      return;
    }
    const gravacao = sessaoSalva === null ? apagarSessao() : salvarSessao(sessaoSalva);
    gravacao.catch(() => {
      // A sessão continua valendo em memória mesmo se a gravação falhar.
    });
  }, [carregando, sessaoSalva]);

  // Uma sessão de demonstração não vale para a central, e vice-versa.
  const sessao = useMemo(
    () => (sessaoSalva !== null && sessaoSalva.origem === fonteDados ? sessaoSalva : null),
    [sessaoSalva, fonteDados],
  );

  const entrar = useCallback(
    async (matricula: string, senha: string) => {
      const api = fonteDados === 'demonstracao' ? mockApi : criarHttpApi(apiUrl);
      const login = await api.entrar(matricula.trim(), senha);
      setEstado({
        sessao: {
          token: login.token,
          expiraEm: login.expiraEm,
          origem: fonteDados,
          agente: { id: login.agente.id, nome: login.agente.nome, funcao: login.agente.funcao },
        },
        motivoDaSaida: null,
      });
    },
    [apiUrl, fonteDados],
  );

  const sair = useCallback(() => setEstado({ sessao: null, motivoDaSaida: null }), []);

  const encerrarSessaoExpirada = useCallback((token: string) => {
    // Só encerra se a sessão atual ainda for a do token recusado: uma resposta atrasada
    // de uma sessão antiga não pode derrubar quem acabou de entrar.
    setEstado((atual) =>
      atual.sessao !== null && atual.sessao.token === token
        ? { sessao: null, motivoDaSaida: 'sessao_expirada' }
        : atual,
    );
  }, []);

  const valor = useMemo<SessaoContextValor>(
    () => ({
      sessao,
      carregando,
      motivoDaSaida: estado.motivoDaSaida,
      entrar,
      sair,
      encerrarSessaoExpirada,
    }),
    [sessao, carregando, estado.motivoDaSaida, entrar, sair, encerrarSessaoExpirada],
  );

  return <SessaoContext.Provider value={valor}>{children}</SessaoContext.Provider>;
}

export function useSessao(): SessaoContextValor {
  const contexto = useContext(SessaoContext);
  if (contexto === null) {
    throw new Error('useSessao precisa estar dentro de SessaoProvider.');
  }
  return contexto;
}
