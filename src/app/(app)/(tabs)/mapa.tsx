import { useFocusEffect } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { FlatList, StyleSheet, View } from 'react-native';

import { Aviso } from '@/components/Aviso';
import { Cartao } from '@/components/Cartao';
import { Carregando, EstadoVazio, MensagemErro } from '@/components/Estados';
import { MapaBocas } from '@/components/MapaBocas';
import { SeletorOpcoes, type Opcao } from '@/components/SeletorOpcoes';
import { SeloDiagnostico } from '@/components/SeloDiagnostico';
import { Tela } from '@/components/Tela';
import { Texto } from '@/components/Texto';
import { useJornada } from '@/contexts/JornadaContext';
import { usePreferencias } from '@/contexts/PreferenciasContext';
import { useBocasDeLobo } from '@/hooks/useBocasDeLobo';
import { useTema } from '@/hooks/useTema';
import { obterPosicao } from '@/services/localizacaoService';
import { espacos } from '@/themes/colors';
import type { BocaDeLobo, Coordenada } from '@/types/api';
import { formatarHora, orientacaoDiagnostico } from '@/utils/rotulos';

type Visao = 'mapa' | 'lista';

const VISOES: readonly Opcao<Visao>[] = [
  { valor: 'mapa', rotulo: 'Mapa' },
  { valor: 'lista', rotulo: 'Lista' },
];

export default function TelaMapa() {
  const { cores } = useTema();
  const { emServico } = useJornada();
  const { preferencias } = usePreferencias();
  const { bocas, carregando, erro, origem, atualizadoEm, atualizar } = useBocasDeLobo();
  const [visao, setVisao] = useState<Visao>('mapa');
  const [selecionadaId, setSelecionadaId] = useState<number | null>(null);
  const [posicao, setPosicao] = useState<Coordenada | null>(null);

  // A posição do agente só aparece no mapa enquanto ele está em serviço.
  useFocusEffect(
    useCallback(() => {
      if (!emServico) {
        setPosicao(null);
        return undefined;
      }
      let ativo = true;
      obterPosicao(preferencias.localizacaoDemonstracao)
        .then((atual) => {
          if (ativo) setPosicao(atual);
        })
        .catch(() => {
          if (ativo) setPosicao(null);
        });
      return () => {
        ativo = false;
      };
    }, [emServico, preferencias.localizacaoDemonstracao]),
  );

  // A boca selecionada é derivada da lista, então acompanha as atualizações de status.
  const selecionada = useMemo(
    () => bocas.find((boca) => boca.id === selecionadaId) ?? null,
    [bocas, selecionadaId],
  );

  const comProblema = useMemo(() => bocas.filter((boca) => boca.status !== 'Normal').length, [bocas]);

  const selecionar = useCallback((boca: BocaDeLobo) => setSelecionadaId(boca.id), []);

  if (carregando && bocas.length === 0) {
    return (
      <Tela rolavel={false}>
        <Carregando mensagem="Carregando as bocas de lobo..." />
      </Tela>
    );
  }

  if (erro && origem === null) {
    return (
      <Tela rolavel={false}>
        <MensagemErro mensagem={erro} aoTentarDeNovo={atualizar} />
      </Tela>
    );
  }

  return (
    <Tela rolavel={false}>
      <View style={estilos.cabecalho}>
        <Texto variante="titulo" accessibilityRole="header">
          Bocas de lobo
        </Texto>
        <Texto variante="legenda">
          {bocas.length} no total, {comProblema} com problema. Atualizado às {formatarHora(atualizadoEm)}.
        </Texto>
        {origem === 'aparelho' ? (
          <Aviso tipo="atencao" titulo="Sem conexão" mensagem="Mostrando os últimos dados guardados no aparelho." />
        ) : null}
        <SeletorOpcoes rotulo="Forma de ver" opcoes={VISOES} selecionada={visao} aoSelecionar={setVisao} emLinha />
      </View>

      {visao === 'mapa' ? (
        <>
          <View style={[estilos.mapa, { borderColor: cores.borda }]}>
            <MapaBocas bocas={bocas} posicaoDoAgente={posicao} aoSelecionar={selecionar} />
          </View>
          <View style={estilos.painel}>
            {selecionada ? (
              <ResumoDaBoca boca={selecionada} />
            ) : (
              <Cartao>
                <Texto variante="destaque">Toque em um marcador para ver a situação.</Texto>
                <Texto variante="legenda">
                  Verde: funcionando. Laranja: entrada tampada. Azul: equipe de galeria. Vermelho: água subindo ou
                  alagamento.{emServico ? ' Roxo: você.' : ''}
                </Texto>
              </Cartao>
            )}
          </View>
        </>
      ) : (
        <FlatList
          data={bocas}
          keyExtractor={(boca) => String(boca.id)}
          renderItem={({ item }) => <ResumoDaBoca boca={item} />}
          contentContainerStyle={estilos.lista}
          ItemSeparatorComponent={Separador}
          ListEmptyComponent={
            <EstadoVazio
              icone="map"
              titulo="Nenhuma boca de lobo"
              mensagem="A central ainda não tem bocas de lobo cadastradas."
              tituloDaAcao="Atualizar"
              aoAgir={atualizar}
            />
          }
        />
      )}
    </Tela>
  );
}

type ResumoProps = {
  boca: BocaDeLobo;
};

function ResumoDaBoca({ boca }: ResumoProps) {
  return (
    <Cartao>
      <SeloDiagnostico diagnostico={boca.status} />
      <Texto variante="destaque">{boca.endereco}</Texto>
      <Texto>{orientacaoDiagnostico[boca.status]}</Texto>
      <Texto variante="legenda">Boca de lobo {boca.codigo}</Texto>
    </Cartao>
  );
}

function Separador() {
  return <View style={estilos.separador} />;
}

const estilos = StyleSheet.create({
  cabecalho: {
    padding: espacos.medio,
    gap: espacos.pequeno,
  },
  mapa: {
    flex: 1,
    marginHorizontal: espacos.medio,
    borderWidth: 2,
    borderRadius: 14,
    overflow: 'hidden',
  },
  painel: {
    padding: espacos.medio,
  },
  lista: {
    paddingHorizontal: espacos.medio,
    paddingBottom: espacos.grande * 2,
    flexGrow: 1,
  },
  separador: {
    height: 12,
  },
});
