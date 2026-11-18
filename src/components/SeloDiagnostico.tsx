import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, View } from 'react-native';

import { useTema } from '@/hooks/useTema';
import type { Cores } from '@/themes/colors';
import type { TipoDiagnostico } from '@/types/api';
import { rotuloDiagnostico } from '@/utils/rotulos';

import { Texto } from './Texto';

type Aparencia = {
  icone: keyof typeof Ionicons.glyphMap;
  fundo: (cores: Cores) => string;
  texto: (cores: Cores) => string;
};

/** Cada situação tem ícone e texto próprios; a cor só reforça. */
export const aparenciaDiagnostico: Record<TipoDiagnostico, Aparencia> = {
  Normal: { icone: 'checkmark-circle', fundo: (c) => c.sucesso, texto: (c) => c.textoSobreSucesso },
  EntradaBloqueada: { icone: 'trash', fundo: (c) => c.avisoFundo, texto: (c) => c.avisoTexto },
  SedimentoAcumulando: { icone: 'layers', fundo: (c) => c.infoFundo, texto: (c) => c.infoTexto },
  TuboEntupido: { icone: 'construct', fundo: (c) => c.infoFundo, texto: (c) => c.infoTexto },
  AguaSubindo: { icone: 'water', fundo: (c) => c.perigo, texto: (c) => c.textoSobrePerigo },
  NivelCritico: { icone: 'alert-circle', fundo: (c) => c.perigo, texto: (c) => c.textoSobrePerigo },
};

type Props = {
  diagnostico: TipoDiagnostico;
};

export function SeloDiagnostico({ diagnostico }: Props) {
  const { cores, escala } = useTema();
  const aparencia = aparenciaDiagnostico[diagnostico];
  const corDoTexto = aparencia.texto(cores);

  return (
    <View
      accessible
      accessibilityLabel={`Situação: ${rotuloDiagnostico[diagnostico]}`}
      style={[estilos.selo, { backgroundColor: aparencia.fundo(cores) }]}>
      <Ionicons name={aparencia.icone} size={22 * escala} color={corDoTexto} />
      <Texto variante="destaque" cor={corDoTexto} style={estilos.texto}>
        {rotuloDiagnostico[diagnostico]}
      </Texto>
    </View>
  );
}

const estilos = StyleSheet.create({
  selo: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 8,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
    maxWidth: '100%',
  },
  texto: {
    flexShrink: 1,
  },
});
