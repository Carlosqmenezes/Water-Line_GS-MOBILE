import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Linking, StyleSheet, View } from 'react-native';

import { Aviso } from '@/components/Aviso';
import { Botao } from '@/components/Botao';
import { Cartao } from '@/components/Cartao';
import { Carregando, EstadoVazio } from '@/components/Estados';
import { SeloDiagnostico } from '@/components/SeloDiagnostico';
import { Tela } from '@/components/Tela';
import { Texto } from '@/components/Texto';
import { useChamadosAceitos } from '@/contexts/ChamadosAceitosContext';
import { useJornada } from '@/contexts/JornadaContext';
import { usePreferencias } from '@/contexts/PreferenciasContext';
import { chaveDoCacheDeChamados } from '@/hooks/useChamadosProximos';
import { useTema } from '@/hooks/useTema';
import { lerListaEmCache } from '@/services/database';
import { lerChamadoProximo } from '@/services/validadores';
import type { ChamadoProximo } from '@/types/api';
import {
  ehServicoDeGaleria,
  formatarDistancia,
  formatarHora,
  orientacaoDiagnostico,
  rotuloPrioridade,
  rotuloTipoChamado,
} from '@/utils/rotulos';

export default function TelaDetalheDoChamado() {
  const router = useRouter();
  const db = useSQLiteContext();
  const { id } = useLocalSearchParams<{ id: string }>();
  const chamadoId = Number(id);
  const { cores, escala } = useTema();
  const { preferencias } = usePreferencias();
  const { emServico } = useJornada();
  const { chamados: aceitos, aceitar } = useChamadosAceitos();

  const [chamado, setChamado] = useState<ChamadoProximo | null>(null);
  const [carregando, setCarregando] = useState(true);
  const [aceitando, setAceitando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  // O detalhe vem da lista guardada no banco local, então abre mesmo com sinal fraco.
  useEffect(() => {
    let ativo = true;
    lerListaEmCache(db, chaveDoCacheDeChamados(preferencias.fonteDados), lerChamadoProximo)
      .then((guardada) => {
        if (ativo) setChamado(guardada?.itens.find((item) => item.id === chamadoId) ?? null);
      })
      .catch(() => {
        if (ativo) setChamado(null);
      })
      .finally(() => {
        if (ativo) setCarregando(false);
      });
    return () => {
      ativo = false;
    };
  }, [chamadoId, db, preferencias.fonteDados]);

  const jaAceito = useMemo(() => aceitos.some((item) => item.id === chamadoId), [aceitos, chamadoId]);

  const aoAceitar = useCallback(async () => {
    if (chamado === null) return;
    setAceitando(true);
    setErro(null);
    try {
      await aceitar(chamado);
      router.replace({ pathname: '/concluir/[id]', params: { id: String(chamado.id) } });
    } catch (falha) {
      setErro(falha instanceof Error ? falha.message : 'Não foi possível aceitar o chamado.');
    } finally {
      setAceitando(false);
    }
  }, [aceitar, chamado, router]);

  const abrirRota = useCallback(() => {
    if (chamado === null) return;
    const destino = `${chamado.latitude},${chamado.longitude}`;
    Linking.openURL(`https://www.google.com/maps/dir/?api=1&destination=${destino}&travelmode=walking`).catch(() =>
      setErro('Não foi possível abrir o aplicativo de mapas.'),
    );
  }, [chamado]);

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
          mensagem="Esse chamado não está mais na lista. Ele pode ter sido aceito por outro agente ou cancelado."
          tituloDaAcao="Voltar para a lista"
          aoAgir={() => router.back()}
        />
      </Tela>
    );
  }

  return (
    <Tela bordas={['left', 'right', 'bottom']}>
      <SeloDiagnostico diagnostico={chamado.diagnostico} />

      <Texto variante="titulo" accessibilityRole="header">
        {chamado.endereco}
      </Texto>

      <Cartao>
        <Linha icone="alert-circle" rotulo="O que fazer" valor={orientacaoDiagnostico[chamado.diagnostico]} />
        <Linha icone="walk" rotulo="Distância" valor={`${formatarDistancia(chamado.distanciaMetros)} de você`} />
        <Linha
          icone="flag"
          rotulo="Tipo"
          valor={`${rotuloTipoChamado[chamado.tipo]} · ${rotuloPrioridade(chamado.prioridade)}`}
        />
        <Linha icone="pricetag" rotulo="Boca de lobo" valor={chamado.codigoBocaDeLobo} />
        <Linha icone="time" rotulo="Aberto às" valor={formatarHora(chamado.abertoEm)} />
      </Cartao>

      {ehServicoDeGaleria(chamado.diagnostico) ? (
        <Aviso
          tipo="info"
          titulo="Serviço da equipe de galeria"
          mensagem="Esse problema é dentro da galeria. Só a equipe de galeria consegue aceitar este chamado."
        />
      ) : null}

      {erro ? <Aviso tipo="erro" titulo="Não deu certo" mensagem={erro} /> : null}

      <Botao titulo="Como chegar" icone="navigate" variante="secundario" onPress={abrirRota} dica="Abre a rota a pé no aplicativo de mapas" />

      {jaAceito ? (
        <Botao
          titulo="Continuar este chamado"
          icone="camera"
          onPress={() => router.replace({ pathname: '/concluir/[id]', params: { id: String(chamado.id) } })}
        />
      ) : (
        <>
          <Botao
            titulo="Aceitar chamado"
            icone="checkmark-circle"
            variante="sucesso"
            onPress={aoAceitar}
            carregando={aceitando}
            desabilitado={!emServico}
            dica="Avisa a central que você vai atender este chamado"
          />
          {!emServico ? (
            <View style={estilos.linha}>
              <Ionicons name="information-circle" size={22 * escala} color={cores.texto} />
              <Texto style={estilos.flexivel}>Entre em serviço na tela Início para aceitar chamados.</Texto>
            </View>
          ) : null}
        </>
      )}
    </Tela>
  );
}

type LinhaProps = {
  icone: keyof typeof Ionicons.glyphMap;
  rotulo: string;
  valor: string;
};

function Linha({ icone, rotulo, valor }: LinhaProps) {
  const { cores, escala } = useTema();
  return (
    <View style={estilos.linha} accessible accessibilityLabel={`${rotulo}: ${valor}`}>
      <Ionicons name={icone} size={24 * escala} color={cores.texto} />
      <View style={estilos.flexivel}>
        <Texto variante="legenda">{rotulo}</Texto>
        <Texto variante="destaque">{valor}</Texto>
      </View>
    </View>
  );
}

const estilos = StyleSheet.create({
  linha: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 4,
  },
  flexivel: {
    flex: 1,
  },
});
