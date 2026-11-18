import type { ReactElement, ReactNode } from 'react';
import { RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView, type Edge } from 'react-native-safe-area-context';

import { useTema } from '@/hooks/useTema';
import { espacos } from '@/themes/colors';

type Props = {
  children: ReactNode;
  /** false para telas que já têm rolagem própria (listas e mapa). */
  rolavel?: boolean;
  /** Bordas protegidas. Telas com cabeçalho nativo não precisam do topo. */
  bordas?: readonly Edge[];
  atualizando?: boolean;
  aoAtualizar?: () => void;
};

/** Moldura das telas: fundo do tema, área segura e rolagem com "puxar para atualizar". */
export function Tela({ children, rolavel = true, bordas = ['top', 'left', 'right'], atualizando, aoAtualizar }: Props) {
  const { cores } = useTema();

  let controle: ReactElement<React.ComponentProps<typeof RefreshControl>> | undefined;
  if (aoAtualizar) {
    controle = (
      <RefreshControl
        refreshing={atualizando ?? false}
        onRefresh={aoAtualizar}
        tintColor={cores.primaria}
        colors={[cores.primaria]}
      />
    );
  }

  return (
    <SafeAreaView edges={bordas} style={[estilos.area, { backgroundColor: cores.fundo }]}>
      {rolavel ? (
        <ScrollView
          contentContainerStyle={estilos.conteudo}
          keyboardShouldPersistTaps="handled"
          refreshControl={controle}>
          {children}
        </ScrollView>
      ) : (
        <View style={estilos.fixa}>{children}</View>
      )}
    </SafeAreaView>
  );
}

const estilos = StyleSheet.create({
  area: {
    flex: 1,
  },
  conteudo: {
    padding: espacos.medio,
    gap: espacos.medio,
    paddingBottom: espacos.grande * 2,
  },
  fixa: {
    flex: 1,
  },
});
