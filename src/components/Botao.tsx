import { Ionicons } from '@expo/vector-icons';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';

import { useTema } from '@/hooks/useTema';
import { ALTURA_MINIMA_TOQUE, espacos } from '@/themes/colors';

import { Texto } from './Texto';

type Variante = 'primario' | 'secundario' | 'sucesso' | 'perigo';

type Props = {
  titulo: string;
  onPress: () => void;
  variante?: Variante;
  icone?: keyof typeof Ionicons.glyphMap;
  carregando?: boolean;
  desabilitado?: boolean;
  /** Explica ao leitor de tela o que acontece ao tocar. */
  dica?: string;
};

/** Botão grande, com área de toque de no mínimo 60 pt, para uso na rua e com luva. */
export function Botao({
  titulo,
  onPress,
  variante = 'primario',
  icone,
  carregando = false,
  desabilitado = false,
  dica,
}: Props) {
  const { cores, escala } = useTema();
  const inativo = desabilitado || carregando;

  const fundo: Record<Variante, string> = {
    primario: cores.primaria,
    secundario: cores.fundo,
    sucesso: cores.sucesso,
    perigo: cores.perigo,
  };
  const corDoTexto: Record<Variante, string> = {
    primario: cores.textoSobrePrimaria,
    secundario: cores.texto,
    sucesso: cores.textoSobreSucesso,
    perigo: cores.textoSobrePerigo,
  };

  return (
    <Pressable
      onPress={onPress}
      disabled={inativo}
      accessibilityRole="button"
      accessibilityLabel={titulo}
      accessibilityHint={dica}
      accessibilityState={{ disabled: inativo, busy: carregando }}
      style={({ pressed }) => [
        estilos.botao,
        {
          backgroundColor: fundo[variante],
          borderColor: variante === 'secundario' ? cores.borda : fundo[variante],
          opacity: desabilitado ? 0.45 : pressed ? 0.8 : 1,
        },
      ]}>
      <View style={estilos.conteudo}>
        {carregando ? (
          <ActivityIndicator color={corDoTexto[variante]} />
        ) : icone ? (
          <Ionicons name={icone} size={26 * escala} color={corDoTexto[variante]} />
        ) : null}
        <Texto variante="destaque" cor={corDoTexto[variante]} style={estilos.titulo}>
          {titulo}
        </Texto>
      </View>
    </Pressable>
  );
}

const estilos = StyleSheet.create({
  botao: {
    minHeight: ALTURA_MINIMA_TOQUE,
    borderRadius: 12,
    borderWidth: 2,
    justifyContent: 'center',
    paddingHorizontal: espacos.medio,
    paddingVertical: 12,
  },
  conteudo: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  titulo: {
    textAlign: 'center',
    flexShrink: 1,
  },
});
