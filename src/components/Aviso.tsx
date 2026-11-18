import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, View } from 'react-native';

import { useTema } from '@/hooks/useTema';
import { espacos } from '@/themes/colors';

import { Texto } from './Texto';

type Tipo = 'info' | 'atencao' | 'erro' | 'sucesso';

type Props = {
  tipo: Tipo;
  titulo?: string;
  mensagem: string;
};

const ICONES: Record<Tipo, keyof typeof Ionicons.glyphMap> = {
  info: 'information-circle',
  atencao: 'warning',
  erro: 'close-circle',
  sucesso: 'checkmark-circle',
};

const PREFIXOS: Record<Tipo, string> = {
  info: 'Informação',
  atencao: 'Atenção',
  erro: 'Erro',
  sucesso: 'Tudo certo',
};

/**
 * Faixa de aviso. O tipo é dito por ícone e por texto, nunca só pela cor,
 * e o leitor de tela anuncia a mensagem assim que ela aparece.
 */
export function Aviso({ tipo, titulo, mensagem }: Props) {
  const { cores, escala } = useTema();

  const fundo: Record<Tipo, string> = {
    info: cores.infoFundo,
    atencao: cores.avisoFundo,
    erro: cores.perigo,
    sucesso: cores.sucesso,
  };
  const corDoTexto: Record<Tipo, string> = {
    info: cores.infoTexto,
    atencao: cores.avisoTexto,
    erro: cores.textoSobrePerigo,
    sucesso: cores.textoSobreSucesso,
  };

  return (
    <View
      accessible
      accessibilityRole={tipo === 'erro' || tipo === 'atencao' ? 'alert' : 'text'}
      accessibilityLiveRegion="polite"
      accessibilityLabel={`${PREFIXOS[tipo]}. ${titulo ? `${titulo}. ` : ''}${mensagem}`}
      style={[estilos.faixa, { backgroundColor: fundo[tipo] }]}>
      <Ionicons name={ICONES[tipo]} size={28 * escala} color={corDoTexto[tipo]} />
      <View style={estilos.textos}>
        {titulo ? (
          <Texto variante="destaque" cor={corDoTexto[tipo]}>
            {titulo}
          </Texto>
        ) : null}
        <Texto cor={corDoTexto[tipo]}>{mensagem}</Texto>
      </View>
    </View>
  );
}

const estilos = StyleSheet.create({
  faixa: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    borderRadius: 12,
    padding: espacos.medio,
  },
  textos: {
    flex: 1,
    gap: 4,
  },
});
