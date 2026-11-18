import { StyleSheet, Text, type StyleProp, type TextProps, type TextStyle } from 'react-native';

import { useTema } from '@/hooks/useTema';

type Variante = 'titulo' | 'subtitulo' | 'corpo' | 'destaque' | 'legenda';

type Props = Omit<TextProps, 'style'> & {
  variante?: Variante;
  /** Cor do texto; por padrão usa a cor principal do tema. */
  cor?: string;
  style?: StyleProp<TextStyle>;
};

// Tamanhos base já grandes; o multiplicador dos Ajustes aumenta ainda mais.
const TAMANHOS: Record<Variante, number> = {
  titulo: 26,
  subtitulo: 21,
  corpo: 18,
  destaque: 18,
  legenda: 16,
};

/** Texto do app: aplica tema, alto contraste e o tamanho escolhido nos Ajustes. */
export function Texto({ variante = 'corpo', cor, style, children, ...resto }: Props) {
  const { cores, escala } = useTema();
  const tamanho = TAMANHOS[variante] * escala;

  return (
    <Text
      {...resto}
      style={[
        {
          color: cor ?? (variante === 'legenda' ? cores.textoSecundario : cores.texto),
          fontSize: tamanho,
          lineHeight: tamanho * 1.35,
        },
        (variante === 'titulo' || variante === 'subtitulo' || variante === 'destaque') && estilos.negrito,
        style,
      ]}>
      {children}
    </Text>
  );
}

const estilos = StyleSheet.create({
  negrito: {
    fontWeight: '700',
  },
});
