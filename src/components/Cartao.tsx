import type { ReactNode } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { useTema } from '@/hooks/useTema';
import { espacos } from '@/themes/colors';

type Props = {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
};

/** Bloco com borda bem marcada, usado para agrupar informações relacionadas. */
export function Cartao({ children, style }: Props) {
  const { cores } = useTema();
  return (
    <View style={[estilos.cartao, { backgroundColor: cores.superficie, borderColor: cores.borda }, style]}>
      {children}
    </View>
  );
}

const estilos = StyleSheet.create({
  cartao: {
    borderWidth: 2,
    borderRadius: 14,
    padding: espacos.medio,
    gap: espacos.pequeno,
  },
});
