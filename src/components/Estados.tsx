// Estados de tela reutilizáveis: carregando, vazio e erro.

import { Ionicons } from '@expo/vector-icons';
import { ActivityIndicator, StyleSheet, View } from 'react-native';

import { useTema } from '@/hooks/useTema';
import { espacos } from '@/themes/colors';

import { Botao } from './Botao';
import { Texto } from './Texto';

type CarregandoProps = {
  mensagem?: string;
};

export function Carregando({ mensagem = 'Carregando...' }: CarregandoProps) {
  const { cores } = useTema();
  return (
    <View style={estilos.centro} accessible accessibilityRole="progressbar" accessibilityLabel={mensagem}>
      <ActivityIndicator size="large" color={cores.primaria} />
      <Texto style={estilos.centralizado}>{mensagem}</Texto>
    </View>
  );
}

type EstadoVazioProps = {
  icone: keyof typeof Ionicons.glyphMap;
  titulo: string;
  mensagem: string;
  tituloDaAcao?: string;
  aoAgir?: () => void;
};

export function EstadoVazio({ icone, titulo, mensagem, tituloDaAcao, aoAgir }: EstadoVazioProps) {
  const { cores, escala } = useTema();
  return (
    <View style={estilos.centro}>
      <Ionicons name={icone} size={64 * escala} color={cores.textoSecundario} accessibilityElementsHidden />
      <Texto variante="subtitulo" style={estilos.centralizado} accessibilityRole="header">
        {titulo}
      </Texto>
      <Texto style={estilos.centralizado}>{mensagem}</Texto>
      {tituloDaAcao && aoAgir ? (
        <View style={estilos.acao}>
          <Botao titulo={tituloDaAcao} onPress={aoAgir} variante="secundario" />
        </View>
      ) : null}
    </View>
  );
}

type MensagemErroProps = {
  mensagem: string;
  aoTentarDeNovo?: () => void;
};

export function MensagemErro({ mensagem, aoTentarDeNovo }: MensagemErroProps) {
  const { cores, escala } = useTema();
  return (
    <View style={estilos.centro} accessible={false}>
      <Ionicons name="cloud-offline" size={64 * escala} color={cores.perigo} accessibilityElementsHidden />
      <Texto
        variante="subtitulo"
        style={estilos.centralizado}
        accessibilityRole="alert"
        accessibilityLiveRegion="assertive">
        {mensagem}
      </Texto>
      {aoTentarDeNovo ? (
        <View style={estilos.acao}>
          <Botao titulo="Tentar de novo" onPress={aoTentarDeNovo} icone="refresh" />
        </View>
      ) : null}
    </View>
  );
}

const estilos = StyleSheet.create({
  centro: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: espacos.grande,
    gap: 12,
  },
  centralizado: {
    textAlign: 'center',
  },
  acao: {
    alignSelf: 'stretch',
    marginTop: espacos.pequeno,
  },
});
