import { StyleSheet, TextInput, View, type TextInputProps } from 'react-native';

import { useTema } from '@/hooks/useTema';
import { ALTURA_MINIMA_TOQUE } from '@/themes/colors';

import { Texto } from './Texto';

type Props = Omit<TextInputProps, 'style' | 'accessibilityLabel'> & {
  /** Nome do campo, mostrado acima dele e lido pelo leitor de tela. */
  rotulo: string;
};

/** Campo de texto grande, com rótulo sempre visível (não depende do placeholder). */
export function CampoTexto({ rotulo, ...resto }: Props) {
  const { cores, escala } = useTema();

  return (
    <View style={estilos.grupo}>
      <Texto>{rotulo}</Texto>
      <TextInput
        {...resto}
        accessibilityLabel={rotulo}
        placeholderTextColor={cores.textoSecundario}
        style={[
          estilos.campo,
          { color: cores.texto, borderColor: cores.borda, backgroundColor: cores.fundo, fontSize: 18 * escala },
        ]}
      />
    </View>
  );
}

const estilos = StyleSheet.create({
  grupo: {
    gap: 6,
  },
  campo: {
    minHeight: ALTURA_MINIMA_TOQUE,
    borderWidth: 2,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
});
