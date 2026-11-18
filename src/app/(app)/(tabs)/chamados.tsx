import { useRouter } from 'expo-router';
import { useCallback } from 'react';
import { FlatList, RefreshControl, StyleSheet, View } from 'react-native';

import { Aviso } from '@/components/Aviso';
import { CartaoChamado } from '@/components/CartaoChamado';
import { Carregando, EstadoVazio, MensagemErro } from '@/components/Estados';
import { Tela } from '@/components/Tela';
import { Texto } from '@/components/Texto';
import { useJornada } from '@/contexts/JornadaContext';
import { useChamadosProximos } from '@/hooks/useChamadosProximos';
import { useTema } from '@/hooks/useTema';
import { espacos } from '@/themes/colors';
import type { ChamadoProximo } from '@/types/api';
import { formatarHora } from '@/utils/rotulos';

export default function TelaChamados() {
  const router = useRouter();
  const { cores } = useTema();
  const { emServico } = useJornada();
  const { chamados, carregando, atualizando, erro, origem, atualizadoEm, atualizar } = useChamadosProximos();

  const abrir = useCallback(
    (chamado: ChamadoProximo) => {
      router.push({ pathname: '/chamado/[id]', params: { id: String(chamado.id) } });
    },
    [router],
  );

  const renderizarItem = useCallback(
    ({ item }: { item: ChamadoProximo }) => (
      <CartaoChamado
        codigoBocaDeLobo={item.codigoBocaDeLobo}
        endereco={item.endereco}
        diagnostico={item.diagnostico}
        tipo={item.tipo}
        prioridade={item.prioridade}
        distanciaMetros={item.distanciaMetros}
        onPress={() => abrir(item)}
      />
    ),
    [abrir],
  );

  if (!emServico) {
    return (
      <Tela rolavel={false}>
        <EstadoVazio
          icone="log-in"
          titulo="Você está fora de serviço"
          mensagem="Entre em serviço na tela Início para ver os chamados perto de você."
          tituloDaAcao="Ir para o Início"
          aoAgir={() => router.navigate('/')}
        />
      </Tela>
    );
  }

  if (carregando && chamados.length === 0) {
    return (
      <Tela rolavel={false}>
        <Carregando mensagem="Procurando chamados perto de você..." />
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
      <FlatList
        data={chamados}
        keyExtractor={(item) => String(item.id)}
        renderItem={renderizarItem}
        contentContainerStyle={estilos.lista}
        ItemSeparatorComponent={Separador}
        refreshControl={
          <RefreshControl
            refreshing={atualizando}
            onRefresh={atualizar}
            tintColor={cores.primaria}
            colors={[cores.primaria]}
          />
        }
        ListHeaderComponent={
          <View style={estilos.cabecalho}>
            <Texto variante="titulo" accessibilityRole="header">
              Chamados perto de você
            </Texto>
            {origem === 'aparelho' ? (
              <Aviso
                tipo="atencao"
                titulo="Sem conexão"
                mensagem={`Mostrando a última lista guardada no aparelho, das ${formatarHora(atualizadoEm)}. Ela pode estar desatualizada.`}
              />
            ) : (
              <Texto variante="legenda">
                Ordenados por prioridade e distância. Atualizado às {formatarHora(atualizadoEm)}; a lista se atualiza
                sozinha.
              </Texto>
            )}
          </View>
        }
        ListEmptyComponent={
          <EstadoVazio
            icone="checkmark-done-circle"
            titulo="Nenhum chamado por perto"
            mensagem="Não há chamados abertos a até 300 metros de você. A lista se atualiza sozinha."
            tituloDaAcao="Atualizar agora"
            aoAgir={atualizar}
          />
        }
      />
    </Tela>
  );
}

function Separador() {
  return <View style={estilos.separador} />;
}

const estilos = StyleSheet.create({
  lista: {
    padding: espacos.medio,
    paddingBottom: espacos.grande * 2,
    flexGrow: 1,
  },
  cabecalho: {
    gap: espacos.pequeno,
    marginBottom: espacos.medio,
  },
  separador: {
    height: 12,
  },
});
