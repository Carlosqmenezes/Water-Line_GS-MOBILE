// Envia para a API as conclusões que ficaram guardadas no aparelho por falta de sinal.

import type { SQLiteDatabase } from 'expo-sqlite';

import type { ChamadoAceito, ResultadoSincronizacao } from '@/types/chamado';
import type { FonteDados } from '@/types/preferencias';

import { ehApiErro, mensagemParaUsuario } from './apiErro';
import { atualizarSituacao, listarChamadosAceitos } from './database';
import { apagarFotos, montarFotoParaEnvio } from './fotoService';
import type { WaterLineApi } from './waterLineApi';

async function enviarUm(
  db: SQLiteDatabase,
  api: WaterLineApi,
  chamado: ChamadoAceito,
): Promise<'enviado' | 'pendente' | 'recusado'> {
  if (chamado.fotoAntes === null || chamado.fotoDepois === null) {
    await atualizarSituacao(db, chamado.origem, chamado.id, 'em_andamento', 'Faltam as fotos de antes e de depois.');
    return 'recusado';
  }

  try {
    await api.concluirChamado(
      chamado.id,
      chamado.agenteId,
      montarFotoParaEnvio(chamado.fotoAntes, chamado.id, 'antes'),
      montarFotoParaEnvio(chamado.fotoDepois, chamado.id, 'depois'),
    );
    await atualizarSituacao(db, chamado.origem, chamado.id, 'concluido', null);
    apagarFotos([chamado.fotoAntes, chamado.fotoDepois]);
    return 'enviado';
  } catch (erro) {
    const mensagem = mensagemParaUsuario(erro);

    if (ehApiErro(erro) && (erro.tipo === 'conflito' || erro.tipo === 'nao_encontrado')) {
      // O chamado não está mais aceito na central (por exemplo, cancelado porque começou a chover).
      await atualizarSituacao(
        db,
        chamado.origem,
        chamado.id,
        'cancelado',
        'A central não aceita mais este chamado. Quando começa a chover, os chamados são cancelados por segurança.',
      );
      apagarFotos([chamado.fotoAntes, chamado.fotoDepois]);
      return 'recusado';
    }

    if (ehApiErro(erro) && erro.tipo === 'validacao') {
      // Foto recusada (formato ou tamanho): volta para o gari tirar outra.
      await atualizarSituacao(db, chamado.origem, chamado.id, 'em_andamento', mensagem);
      return 'recusado';
    }

    // Sem rede, central fora do ar, sessão expirada ou sensor ainda sem confirmar: continua na fila.
    await atualizarSituacao(db, chamado.origem, chamado.id, 'envio_pendente', mensagem);
    return 'pendente';
  }
}

/** Envia só os chamados do agente que está com a sessão aberta: o token dele não vale para os de outro. */
export async function sincronizarPendentes(
  db: SQLiteDatabase,
  api: WaterLineApi,
  origem: FonteDados,
  agenteId: number,
): Promise<ResultadoSincronizacao> {
  const pendentes = (await listarChamadosAceitos(db, origem, agenteId)).filter(
    (chamado) => chamado.situacao === 'envio_pendente',
  );

  let resultado: ResultadoSincronizacao = { enviados: 0, pendentes: 0, recusados: 0 };
  for (const chamado of pendentes) {
    const desfecho = await enviarUm(db, api, chamado);
    resultado = {
      enviados: resultado.enviados + (desfecho === 'enviado' ? 1 : 0),
      pendentes: resultado.pendentes + (desfecho === 'pendente' ? 1 : 0),
      recusados: resultado.recusados + (desfecho === 'recusado' ? 1 : 0),
    };
  }
  return resultado;
}
