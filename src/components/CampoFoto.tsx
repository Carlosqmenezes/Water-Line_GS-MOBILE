import { Ionicons } from '@expo/vector-icons';
import { Image, StyleSheet, View } from 'react-native';

import { useTema } from '@/hooks/useTema';
import { espacos } from '@/themes/colors';

import { Botao } from './Botao';
import { Texto } from './Texto';

type Props = {
  /** Número do passo mostrado ao gari (1 ou 2). */
  passo: number;
  titulo: string;
  instrucao: string;
  uri: string | null;
  carregando: boolean;
  desabilitado?: boolean;
  aoFotografar: () => void;
  /** Só no modo de demonstração: escolher uma imagem da galeria. */
  aoEscolherDaGaleria?: () => void;
};

/** Um passo do fluxo de conclusão: mostra a foto tirada ou o botão para tirá-la. */
export function CampoFoto({
  passo,
  titulo,
  instrucao,
  uri,
  carregando,
  desabilitado = false,
  aoFotografar,
  aoEscolherDaGaleria,
}: Props) {
  const { cores, escala } = useTema();
  const feita = uri !== null;

  return (
    <View style={[estilos.campo, { borderColor: cores.borda, backgroundColor: cores.superficie }]}>
      <View style={estilos.cabecalho}>
        <Ionicons
          name={feita ? 'checkmark-circle' : 'ellipse-outline'}
          size={30 * escala}
          color={feita ? cores.sucesso : cores.texto}
        />
        <Texto variante="subtitulo" accessibilityRole="header" style={estilos.titulo}>
          {passo}. {titulo}
        </Texto>
      </View>

      <Texto>{feita ? 'Foto registrada.' : instrucao}</Texto>

      {feita ? (
        <Image
          source={{ uri }}
          style={estilos.foto}
          resizeMode="cover"
          accessible
          accessibilityRole="image"
          accessibilityLabel={`${titulo} registrada`}
        />
      ) : null}

      <Botao
        titulo={feita ? 'Tirar outra foto' : 'Tirar foto'}
        icone="camera"
        variante={feita ? 'secundario' : 'primario'}
        onPress={aoFotografar}
        carregando={carregando}
        desabilitado={desabilitado}
        dica={`Abre a câmera para registrar a ${titulo.toLowerCase()}`}
      />

      {aoEscolherDaGaleria ? (
        <Botao
          titulo="Escolher da galeria (demonstração)"
          icone="images"
          variante="secundario"
          onPress={aoEscolherDaGaleria}
          desabilitado={desabilitado || carregando}
        />
      ) : null}
    </View>
  );
}

const estilos = StyleSheet.create({
  campo: {
    borderWidth: 2,
    borderRadius: 14,
    padding: espacos.medio,
    gap: 12,
  },
  cabecalho: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  titulo: {
    flex: 1,
  },
  foto: {
    width: '100%',
    height: 200,
    borderRadius: 10,
  },
});
