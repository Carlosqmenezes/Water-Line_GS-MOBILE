import { StyleSheet, View } from 'react-native';

import type { MapaBocasProps } from './MapaBocas';
import { Texto } from './Texto';

/**
 * O mapa nativo (react-native-maps) não existe no navegador.
 * Na web o app mostra este aviso; a opção Lista traz as mesmas informações.
 */
export function MapaBocas({ bocas }: MapaBocasProps) {
  return (
    <View style={estilos.caixa}>
      <Texto variante="subtitulo" style={estilos.texto}>
        O mapa só aparece no celular.
      </Texto>
      <Texto style={estilos.texto}>Use a opção Lista para ver as {bocas.length} bocas de lobo.</Texto>
    </View>
  );
}

const estilos = StyleSheet.create({
  caixa: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    gap: 8,
  },
  texto: {
    textAlign: 'center',
  },
});
