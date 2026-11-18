import { useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';

import { Aviso } from '@/components/Aviso';
import { Botao } from '@/components/Botao';
import { CampoFoto } from '@/components/CampoFoto';
import { Carregando, EstadoVazio } from '@/components/Estados';
import { SeloDiagnostico } from '@/components/SeloDiagnostico';
import { Tela } from '@/components/Tela';
import { Texto } from '@/components/Texto';
import { useChamadosAceitos } from '@/contexts/ChamadosAceitosContext';
import { usePreferencias } from '@/contexts/PreferenciasContext';
import { FotoErro, type OrigemFoto } from '@/services/fotoService';
import type { EtapaFoto } from '@/types/chamado';
import { orientacaoDiagnostico } from '@/utils/rotulos';

export default function TelaConcluirChamado() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const chamadoId = Number(id);
  const { preferencias } = usePreferencias();
  const { chamados, carregando, sincronizando, registrarFoto, concluir, sincronizar } = useChamadosAceitos();

  const [fotografando, setFotografando] = useState<EtapaFoto | null>(null);
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  const chamado = useMemo(() => chamados.find((item) => item.id === chamadoId) ?? null, [chamados, chamadoId]);
  const emDemonstracao = preferencias.fonteDados === 'demonstracao';

  const fotografar = useCallback(
    async (etapa: EtapaFoto, origem: OrigemFoto) => {
      setFotografando(etapa);
      setErro(null);
      try {
        await registrarFoto(chamadoId, etapa, origem);
      } catch (falha) {
        setErro(falha instanceof FotoErro ? falha.message : 'Não foi possível registrar a foto. Tente de novo.');
      } finally {
        setFotografando(null);
      }
    },
    [chamadoId, registrarFoto],
  );

  const aoConcluir = useCallback(async () => {
    setEnviando(true);
    setErro(null);
    try {
      await concluir(chamadoId);
    } catch {
      setErro('Não foi possível guardar a conclusão no aparelho. Tente de novo.');
    } finally {
      setEnviando(false);
    }
  }, [chamadoId, concluir]);

  if (carregando) {
    return (
      <Tela rolavel={false} bordas={['left', 'right', 'bottom']}>
        <Carregando />
      </Tela>
    );
  }

  if (chamado === null) {
    return (
      <Tela rolavel={false} bordas={['left', 'right', 'bottom']}>
        <EstadoVazio
          icone="help-circle"
          titulo="Chamado não encontrado"
          mensagem="Esse chamado não está entre os seus chamados aceitos."
          tituloDaAcao="Ir para o Início"
          aoAgir={() => router.navigate('/')}
        />
      </Tela>
    );
  }

  if (chamado.situacao === 'concluido') {
    return (
      <Tela bordas={['left', 'right', 'bottom']}>
        <Aviso
          tipo="sucesso"
          titulo="Chamado concluído"
          mensagem="A central recebeu as fotos e o sensor confirmou a entrada livre. Bom trabalho!"
        />
        <Texto>{chamado.endereco}</Texto>
        <Botao titulo="Voltar ao Início" icone="home" onPress={() => router.navigate('/')} />
      </Tela>
    );
  }

  if (chamado.situacao === 'cancelado') {
    return (
      <Tela bordas={['left', 'right', 'bottom']}>
        <Aviso
          tipo="erro"
          titulo="Chamado cancelado"
          mensagem={
            chamado.ultimoErro ??
            'A central cancelou este chamado. Quando começa a chover, os chamados são cancelados por segurança.'
          }
        />
        <Texto>{chamado.endereco}</Texto>
        <Botao titulo="Voltar ao Início" icone="home" onPress={() => router.navigate('/')} />
      </Tela>
    );
  }

  if (chamado.situacao === 'envio_pendente') {
    return (
      <Tela bordas={['left', 'right', 'bottom']}>
        <Aviso
          tipo="atencao"
          titulo="Aguardando envio"
          mensagem={
            `${chamado.ultimoErro ?? 'Ainda não foi possível enviar.'} ` +
            'As duas fotos estão guardadas no aparelho e o app tenta enviar de novo sozinho. Você pode seguir o seu trabalho.'
          }
        />
        <Texto>{chamado.endereco}</Texto>
        <Botao
          titulo="Tentar enviar agora"
          icone="cloud-upload"
          onPress={() => sincronizar().catch(() => undefined)}
          carregando={sincronizando}
        />
        <Botao titulo="Voltar ao Início" icone="home" variante="secundario" onPress={() => router.navigate('/')} />
      </Tela>
    );
  }

  const temAntes = chamado.fotoAntes !== null;
  const temDepois = chamado.fotoDepois !== null;

  return (
    <Tela bordas={['left', 'right', 'bottom']}>
      <SeloDiagnostico diagnostico={chamado.diagnostico} />
      <Texto variante="titulo" accessibilityRole="header">
        {chamado.endereco}
      </Texto>
      <Texto>{orientacaoDiagnostico[chamado.diagnostico]}</Texto>

      {chamado.ultimoErro ? <Aviso tipo="erro" titulo="A central recusou" mensagem={chamado.ultimoErro} /> : null}
      {erro ? <Aviso tipo="erro" titulo="Não deu certo" mensagem={erro} /> : null}

      <CampoFoto
        passo={1}
        titulo="Foto de antes"
        instrucao="Antes de limpar, tire uma foto da boca de lobo como ela está."
        uri={chamado.fotoAntes}
        carregando={fotografando === 'antes'}
        desabilitado={fotografando !== null || enviando}
        aoFotografar={() => fotografar('antes', 'camera')}
        aoEscolherDaGaleria={emDemonstracao ? () => fotografar('antes', 'galeria') : undefined}
      />

      <CampoFoto
        passo={2}
        titulo="Foto de depois"
        instrucao={
          temAntes
            ? 'Depois de limpar, tire uma foto da boca de lobo limpa.'
            : 'Primeiro tire a foto de antes. Depois de limpar, volte aqui.'
        }
        uri={chamado.fotoDepois}
        carregando={fotografando === 'depois'}
        desabilitado={!temAntes || fotografando !== null || enviando}
        aoFotografar={() => fotografar('depois', 'camera')}
        aoEscolherDaGaleria={emDemonstracao && temAntes ? () => fotografar('depois', 'galeria') : undefined}
      />

      <Texto variante="subtitulo" accessibilityRole="header">
        3. Concluir
      </Texto>
      <Texto>
        {temAntes && temDepois
          ? 'As duas fotos estão prontas. O chamado fecha quando a central recebe as fotos e o sensor confirma a entrada livre.'
          : 'O botão libera quando as duas fotos estiverem prontas.'}
      </Texto>
      <Botao
        titulo="Concluir chamado"
        icone="checkmark-done"
        variante="sucesso"
        onPress={aoConcluir}
        carregando={enviando}
        desabilitado={!temAntes || !temDepois || fotografando !== null}
        dica="Envia as duas fotos para a central. Sem conexão, elas ficam guardadas e são enviadas depois."
      />
    </Tela>
  );
}
