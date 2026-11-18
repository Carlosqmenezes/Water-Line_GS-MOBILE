// Mock de demonstração: mesmos formatos e mesmas regras principais da API C#,
// para o app funcionar quando a API não está no ar. Os dados são fictícios
// (os mesmos do seed da API) e vivem só na memória do aparelho.

import type { Alerta, BocaDeLobo, Chamado, ChamadoProximo, Coordenada } from '@/types/api';
import { distanciaEmMetros } from '@/utils/distancia';

import { ApiErro } from './apiErro';
import type { WaterLineApi } from './waterLineApi';

const RAIO_DESPACHO_METROS = 300;
const ATRASO_MS = 500;

const NOMES_DOS_GARIS: Record<number, string> = {
  1: 'Gari Fictício Alfa',
  2: 'Gari Fictício Beta',
  3: 'Gari Fictício Gama',
};

/** Matrículas fictícias, as mesmas do seed da API. */
const MATRICULAS_DOS_GARIS: Record<string, number> = {
  'GAR-0001': 1,
  'GAR-0002': 2,
  'GAR-0003': 3,
};

/** Login de demonstração mostrado na tela de entrada. Só vale dentro do mock. */
export const LOGIN_DE_DEMONSTRACAO = { matricula: 'GAR-0001', senha: '246810' } as const;

const HORAS_DE_SESSAO = 12;

const BOCAS: readonly BocaDeLobo[] = [
  { id: 1, codigo: 'BL-0001', endereco: 'Rua Fictícia das Águas, 100 - Bairro Exemplo', latitude: -23.55, longitude: -46.64, profundidadeCm: 80, larguraAberturaCm: 50, status: 'EntradaBloqueada', ativa: true },
  { id: 2, codigo: 'BL-0002', endereco: 'Rua Fictícia das Águas, 350 - Bairro Exemplo', latitude: -23.5512, longitude: -46.6409, profundidadeCm: 80, larguraAberturaCm: 50, status: 'EntradaBloqueada', ativa: true },
  { id: 3, codigo: 'BL-0003', endereco: 'Travessa Imaginária, 20 - Bairro Exemplo', latitude: -23.5518, longitude: -46.639, profundidadeCm: 90, larguraAberturaCm: 60, status: 'SedimentoAcumulando', ativa: true },
  { id: 4, codigo: 'BL-0004', endereco: 'Avenida Modelo, 1200 - Bairro Exemplo', latitude: -23.549, longitude: -46.6385, profundidadeCm: 100, larguraAberturaCm: 60, status: 'Normal', ativa: true },
  { id: 5, codigo: 'BL-0005', endereco: 'Rua Demonstração, 45 - Vila Teste', latitude: -23.56, longitude: -46.648, profundidadeCm: 80, larguraAberturaCm: 50, status: 'AguaSubindo', ativa: true },
];

type Estado = {
  bocas: readonly BocaDeLobo[];
  chamados: readonly Chamado[];
  agentesEmServico: readonly number[];
  posicoes: Readonly<Record<number, Coordenada>>;
};

function estadoInicial(): Estado {
  const agora = Date.now();
  const haMinutos = (minutos: number) => new Date(agora - minutos * 60_000).toISOString();
  const aberto = (id: number, bocaDeLoboId: number, tipo: Chamado['tipo'], prioridade: number, minutos: number): Chamado => ({
    id,
    bocaDeLoboId,
    agenteId: null,
    tipo,
    status: 'Aberto',
    prioridade,
    abertoEm: haMinutos(minutos),
    aceitoEm: null,
    concluidoEm: null,
    possuiFotoAntes: false,
    possuiFotoDepois: false,
  });
  return {
    bocas: BOCAS,
    chamados: [
      aberto(101, 1, 'Urgente', 3, 12),
      aberto(102, 2, 'Preventivo', 4, 35),
      aberto(103, 3, 'Manutencao', 2, 90),
    ],
    agentesEmServico: [],
    posicoes: {},
  };
}

let estado: Estado = estadoInicial();

/** Volta o mock aos dados iniciais (usado nos Ajustes). */
export function reiniciarMock(): void {
  estado = estadoInicial();
}

function esperar(): Promise<void> {
  return new Promise((resolver) => setTimeout(resolver, ATRASO_MS));
}

function buscarBoca(id: number): BocaDeLobo {
  const boca = estado.bocas.find((item) => item.id === id);
  if (boca === undefined) {
    throw new ApiErro('nao_encontrado', 'Boca de lobo não encontrada.', 404);
  }
  return boca;
}

function buscarChamado(id: number): Chamado {
  const chamado = estado.chamados.find((item) => item.id === id);
  if (chamado === undefined) {
    throw new ApiErro('nao_encontrado', 'Chamado não encontrado.', 404);
  }
  return chamado;
}

function exigirGari(agenteId: number): string {
  const nome = NOMES_DOS_GARIS[agenteId];
  if (nome === undefined) {
    throw new ApiErro('nao_encontrado', 'Agente não encontrado.', 404);
  }
  return nome;
}

function trocarChamado(novo: Chamado): void {
  estado = { ...estado, chamados: estado.chamados.map((item) => (item.id === novo.id ? novo : item)) };
}

export const mockApi: WaterLineApi = {
  async entrar(matricula, senha) {
    await esperar();
    const agenteId = MATRICULAS_DOS_GARIS[matricula.trim().toUpperCase()];
    if (agenteId === undefined || senha !== LOGIN_DE_DEMONSTRACAO.senha) {
      throw new ApiErro('nao_autorizado', 'Matrícula ou senha incorretas.', 401);
    }
    return {
      // Não é um JWT de verdade: no modo demonstração nada é enviado à central.
      token: `demonstracao-${agenteId}`,
      expiraEm: new Date(Date.now() + HORAS_DE_SESSAO * 3_600_000).toISOString(),
      agente: {
        id: agenteId,
        nome: exigirGari(agenteId),
        funcao: 'Gari',
        emServico: estado.agentesEmServico.includes(agenteId),
      },
    };
  },

  async entrarEmServico(agenteId, posicao) {
    await esperar();
    const nome = exigirGari(agenteId);
    estado = {
      ...estado,
      agentesEmServico: estado.agentesEmServico.includes(agenteId)
        ? estado.agentesEmServico
        : [...estado.agentesEmServico, agenteId],
      posicoes: { ...estado.posicoes, [agenteId]: posicao },
    };
    return { id: agenteId, nome, funcao: 'Gari', emServico: true };
  },

  async sairDeServico(agenteId) {
    await esperar();
    const nome = exigirGari(agenteId);
    const posicoes = Object.fromEntries(
      Object.entries(estado.posicoes).filter(([id]) => Number(id) !== agenteId),
    );
    estado = {
      ...estado,
      agentesEmServico: estado.agentesEmServico.filter((id) => id !== agenteId),
      posicoes,
    };
    return { id: agenteId, nome, funcao: 'Gari', emServico: false };
  },

  async listarChamadosProximos(posicao) {
    await esperar();
    const proximos: ChamadoProximo[] = estado.chamados
      .filter((chamado) => chamado.status === 'Aberto')
      .map((chamado) => {
        const boca = buscarBoca(chamado.bocaDeLoboId);
        return {
          id: chamado.id,
          tipo: chamado.tipo,
          status: chamado.status,
          prioridade: chamado.prioridade,
          abertoEm: chamado.abertoEm,
          agenteId: chamado.agenteId,
          bocaDeLoboId: boca.id,
          codigoBocaDeLobo: boca.codigo,
          endereco: boca.endereco,
          latitude: boca.latitude,
          longitude: boca.longitude,
          diagnostico: boca.status,
          distanciaMetros: Math.round(distanciaEmMetros(posicao, boca) * 10) / 10,
        };
      })
      .filter((item) => item.distanciaMetros <= RAIO_DESPACHO_METROS);
    return proximos.sort((a, b) => b.prioridade - a.prioridade || a.distanciaMetros - b.distanciaMetros);
  },

  async aceitarChamado(chamadoId, agenteId) {
    await esperar();
    exigirGari(agenteId);
    const chamado = buscarChamado(chamadoId);
    if (chamado.status !== 'Aberto') {
      throw new ApiErro('conflito', 'Esse chamado não está mais aberto.', 409);
    }
    if (!estado.agentesEmServico.includes(agenteId)) {
      throw new ApiErro('regra', 'Você precisa estar em serviço para aceitar um chamado.', 422);
    }
    if (chamado.tipo === 'Manutencao') {
      throw new ApiErro('regra', 'Esse chamado é da equipe de galeria.', 422);
    }
    const posicao = estado.posicoes[agenteId];
    const boca = buscarBoca(chamado.bocaDeLoboId);
    if (posicao === undefined || distanciaEmMetros(posicao, boca) > RAIO_DESPACHO_METROS) {
      throw new ApiErro('regra', 'Você está longe demais dessa boca de lobo para aceitar o chamado.', 422);
    }
    const aceito: Chamado = { ...chamado, status: 'Aceito', agenteId, aceitoEm: new Date().toISOString() };
    trocarChamado(aceito);
    return aceito;
  },

  async concluirChamado(chamadoId, agenteId) {
    await esperar();
    const chamado = buscarChamado(chamadoId);
    if (chamado.status !== 'Aceito') {
      throw new ApiErro('conflito', 'Esse chamado não está aceito. Ele pode ter sido cancelado.', 409);
    }
    if (chamado.agenteId !== agenteId) {
      throw new ApiErro('regra', 'Somente o agente que aceitou o chamado pode concluí-lo.', 422);
    }
    const concluido: Chamado = {
      ...chamado,
      status: 'Concluido',
      concluidoEm: new Date().toISOString(),
      possuiFotoAntes: true,
      possuiFotoDepois: true,
    };
    trocarChamado(concluido);
    // No mock, o sensor "confirma" a entrada livre assim que o chamado é concluído.
    estado = {
      ...estado,
      bocas: estado.bocas.map((boca) => (boca.id === chamado.bocaDeLoboId ? { ...boca, status: 'Normal' } : boca)),
    };
    return concluido;
  },

  async listarBocasDeLobo() {
    await esperar();
    return estado.bocas.filter((boca) => boca.ativa);
  },

  async listarAlertas(limite) {
    await esperar();
    const alertas: Alerta[] = [
      {
        id: 1,
        bocaDeLoboId: 5,
        codigoBocaDeLobo: 'BL-0005',
        nivel: 'AlertaPrecoce',
        mensagem: 'Água subindo rápido na BL-0005. Chamados de gari na área foram cancelados por segurança.',
        criadoEm: new Date(Date.now() - 20 * 60_000).toISOString(),
      },
    ];
    return alertas.slice(0, limite);
  },
};
