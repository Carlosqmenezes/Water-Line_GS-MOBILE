// Banco local (expo-sqlite). Guarda os chamados aceitos e as fotos pendentes de envio,
// para o gari continuar trabalhando com sinal fraco, e a última cópia das listas da API.

import type { SQLiteDatabase } from 'expo-sqlite';

import type { TipoChamado, TipoDiagnostico } from '@/types/api';
import type { ChamadoAceito, EtapaFoto, SituacaoLocal } from '@/types/chamado';
import type { FonteDados } from '@/types/preferencias';

export const NOME_DO_BANCO = 'waterline.db';

const VERSAO_ATUAL = 1;

/** Cria ou atualiza as tabelas. Chamada uma vez pelo SQLiteProvider na abertura do app. */
export async function migrarBanco(db: SQLiteDatabase): Promise<void> {
  const linha = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version');
  const versao = linha?.user_version ?? 0;
  if (versao >= VERSAO_ATUAL) {
    return;
  }

  await db.execAsync(`
    PRAGMA journal_mode = WAL;

    CREATE TABLE IF NOT EXISTS chamados_aceitos (
      id INTEGER NOT NULL,
      origem TEXT NOT NULL,
      agente_id INTEGER NOT NULL,
      tipo TEXT NOT NULL,
      prioridade INTEGER NOT NULL,
      boca_de_lobo_id INTEGER NOT NULL,
      codigo_boca TEXT NOT NULL,
      endereco TEXT NOT NULL,
      latitude REAL NOT NULL,
      longitude REAL NOT NULL,
      diagnostico TEXT NOT NULL,
      aceito_em TEXT NOT NULL,
      situacao TEXT NOT NULL,
      foto_antes TEXT,
      foto_depois TEXT,
      ultimo_erro TEXT,
      atualizado_em TEXT NOT NULL,
      PRIMARY KEY (id, origem)
    );

    CREATE INDEX IF NOT EXISTS ix_chamados_aceitos_situacao ON chamados_aceitos (origem, situacao);

    CREATE TABLE IF NOT EXISTS cache_listas (
      chave TEXT PRIMARY KEY NOT NULL,
      conteudo TEXT NOT NULL,
      atualizado_em TEXT NOT NULL
    );

    PRAGMA user_version = ${VERSAO_ATUAL};
  `);
}

type LinhaChamado = {
  id: number;
  origem: string;
  agente_id: number;
  tipo: string;
  prioridade: number;
  boca_de_lobo_id: number;
  codigo_boca: string;
  endereco: string;
  latitude: number;
  longitude: number;
  diagnostico: string;
  aceito_em: string;
  situacao: string;
  foto_antes: string | null;
  foto_depois: string | null;
  ultimo_erro: string | null;
  atualizado_em: string;
};

const TIPOS: readonly TipoChamado[] = ['Preventivo', 'Manutencao', 'Urgente', 'Emergencia'];
const DIAGNOSTICOS: readonly TipoDiagnostico[] = [
  'Normal',
  'EntradaBloqueada',
  'SedimentoAcumulando',
  'TuboEntupido',
  'AguaSubindo',
  'NivelCritico',
];
const SITUACOES: readonly SituacaoLocal[] = ['em_andamento', 'envio_pendente', 'concluido', 'cancelado'];

function opcao<T extends string>(valor: string, opcoes: readonly T[], padrao: T): T {
  return opcoes.find((item) => item === valor) ?? padrao;
}

function paraChamado(linha: LinhaChamado): ChamadoAceito {
  return {
    id: linha.id,
    origem: linha.origem === 'demonstracao' ? 'demonstracao' : 'api',
    agenteId: linha.agente_id,
    tipo: opcao(linha.tipo, TIPOS, 'Urgente'),
    prioridade: linha.prioridade,
    bocaDeLoboId: linha.boca_de_lobo_id,
    codigoBocaDeLobo: linha.codigo_boca,
    endereco: linha.endereco,
    latitude: linha.latitude,
    longitude: linha.longitude,
    diagnostico: opcao(linha.diagnostico, DIAGNOSTICOS, 'EntradaBloqueada'),
    aceitoEm: linha.aceito_em,
    situacao: opcao(linha.situacao, SITUACOES, 'em_andamento'),
    fotoAntes: linha.foto_antes,
    fotoDepois: linha.foto_depois,
    ultimoErro: linha.ultimo_erro,
    atualizadoEm: linha.atualizado_em,
  };
}

export type NovoChamadoAceito = Omit<ChamadoAceito, 'situacao' | 'fotoAntes' | 'fotoDepois' | 'ultimoErro' | 'atualizadoEm'>;

export async function salvarChamadoAceito(db: SQLiteDatabase, chamado: NovoChamadoAceito): Promise<void> {
  await db.runAsync(
    `INSERT OR REPLACE INTO chamados_aceitos
       (id, origem, agente_id, tipo, prioridade, boca_de_lobo_id, codigo_boca, endereco,
        latitude, longitude, diagnostico, aceito_em, situacao, foto_antes, foto_depois, ultimo_erro, atualizado_em)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'em_andamento', NULL, NULL, NULL, ?)`,
    chamado.id,
    chamado.origem,
    chamado.agenteId,
    chamado.tipo,
    chamado.prioridade,
    chamado.bocaDeLoboId,
    chamado.codigoBocaDeLobo,
    chamado.endereco,
    chamado.latitude,
    chamado.longitude,
    chamado.diagnostico,
    chamado.aceitoEm,
    new Date().toISOString(),
  );
}

/** Chamados aceitos por um agente. Cada agente só vê os seus, mesmo dividindo o aparelho. */
export async function listarChamadosAceitos(
  db: SQLiteDatabase,
  origem: FonteDados,
  agenteId: number,
): Promise<ChamadoAceito[]> {
  const linhas = await db.getAllAsync<LinhaChamado>(
    'SELECT * FROM chamados_aceitos WHERE origem = ? AND agente_id = ? ORDER BY aceito_em DESC',
    origem,
    agenteId,
  );
  return linhas.map(paraChamado);
}

export async function buscarChamadoAceito(
  db: SQLiteDatabase,
  origem: FonteDados,
  id: number,
): Promise<ChamadoAceito | null> {
  const linha = await db.getFirstAsync<LinhaChamado>(
    'SELECT * FROM chamados_aceitos WHERE origem = ? AND id = ?',
    origem,
    id,
  );
  return linha === null ? null : paraChamado(linha);
}

export async function salvarFoto(
  db: SQLiteDatabase,
  origem: FonteDados,
  id: number,
  etapa: EtapaFoto,
  uri: string,
): Promise<void> {
  const coluna = etapa === 'antes' ? 'foto_antes' : 'foto_depois';
  await db.runAsync(
    `UPDATE chamados_aceitos SET ${coluna} = ?, ultimo_erro = NULL, atualizado_em = ? WHERE origem = ? AND id = ?`,
    uri,
    new Date().toISOString(),
    origem,
    id,
  );
}

export async function atualizarSituacao(
  db: SQLiteDatabase,
  origem: FonteDados,
  id: number,
  situacao: SituacaoLocal,
  ultimoErro: string | null,
): Promise<void> {
  await db.runAsync(
    'UPDATE chamados_aceitos SET situacao = ?, ultimo_erro = ?, atualizado_em = ? WHERE origem = ? AND id = ?',
    situacao,
    ultimoErro,
    new Date().toISOString(),
    origem,
    id,
  );
}

/** Apaga chamados já encerrados (concluídos ou cancelados) do histórico local. */
export async function limparEncerrados(db: SQLiteDatabase, origem: FonteDados, agenteId: number): Promise<void> {
  await db.runAsync(
    "DELETE FROM chamados_aceitos WHERE origem = ? AND agente_id = ? AND situacao IN ('concluido', 'cancelado')",
    origem,
    agenteId,
  );
}

export type ListaEmCache<T> = {
  itens: T[];
  atualizadoEm: string;
};

/** Guarda a última resposta de uma lista da API, para mostrar quando faltar sinal. */
export async function salvarListaEmCache<T>(db: SQLiteDatabase, chave: string, itens: readonly T[]): Promise<void> {
  await db.runAsync(
    'INSERT OR REPLACE INTO cache_listas (chave, conteudo, atualizado_em) VALUES (?, ?, ?)',
    chave,
    JSON.stringify(itens),
    new Date().toISOString(),
  );
}

export async function lerListaEmCache<T>(
  db: SQLiteDatabase,
  chave: string,
  lerItem: (item: unknown) => T,
): Promise<ListaEmCache<T> | null> {
  const linha = await db.getFirstAsync<{ conteudo: string; atualizado_em: string }>(
    'SELECT conteudo, atualizado_em FROM cache_listas WHERE chave = ?',
    chave,
  );
  if (linha === null) {
    return null;
  }
  try {
    const valor: unknown = JSON.parse(linha.conteudo);
    if (!Array.isArray(valor)) {
      return null;
    }
    return { itens: valor.map(lerItem), atualizadoEm: linha.atualizado_em };
  } catch {
    // Cache corrompido ou de formato antigo: ignora e espera a próxima resposta da API.
    return null;
  }
}
