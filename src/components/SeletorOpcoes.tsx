import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet, View } from 'react-native';

import { useTema } from '@/hooks/useTema';
import { ALTURA_MINIMA_TOQUE } from '@/themes/colors';

import { Texto } from './Texto';

export type Opcao<T extends string> = {
  valor: T;
  rotulo: string;
};

type Props<T extends string> = {
  /** Nome do grupo, lido pelo leitor de tela (ex.: "Tema"). */
  rotulo: string;
  opcoes: readonly Opcao<T>[];
  selecionada: T;
  aoSelecionar: (valor: T) => void;
  desabilitado?: boolean;
  /** Opções lado a lado. Só para rótulos curtos, como "Mapa" e "Lista". */
  emLinha?: boolean;
};

/**
 * Escolha única entre poucas opções. Cada opção ocupa a largura inteira,
 * para o texto caber mesmo no maior tamanho de letra, e a selecionada é
 * marcada por ícone e por cor.
 */
export function SeletorOpcoes<T extends string>({ rotulo, opcoes, selecionada, aoSelecionar, desabilitado = false, emLinha = false }: Props<T>) {
  const { cores, escala } = useTema();

  return (
    <View accessibilityRole="radiogroup" accessibilityLabel={rotulo} style={[estilos.grupo, emLinha && estilos.grupoEmLinha]}>
      {opcoes.map((opcao) => {
        const ativa = opcao.valor === selecionada;
        const corDoTexto = ativa ? cores.textoSobrePrimaria : cores.texto;
        return (
          <Pressable
            key={opcao.valor}
            onPress={() => aoSelecionar(opcao.valor)}
            disabled={desabilitado}
            accessibilityRole="radio"
            accessibilityLabel={opcao.rotulo}
            accessibilityState={{ selected: ativa, checked: ativa, disabled: desabilitado }}
            style={[
              estilos.opcao,
              emLinha && estilos.opcaoEmLinha,
              {
                backgroundColor: ativa ? cores.primaria : cores.fundo,
                borderColor: ativa ? cores.primaria : cores.borda,
                opacity: desabilitado ? 0.45 : 1,
              },
            ]}>
            <Ionicons name={ativa ? 'radio-button-on' : 'radio-button-off'} size={26 * escala} color={corDoTexto} />
            <Texto variante="destaque" cor={corDoTexto} style={estilos.texto}>
              {opcao.rotulo}
            </Texto>
          </Pressable>
        );
      })}
    </View>
  );
}

const estilos = StyleSheet.create({
  grupo: {
    gap: 8,
  },
  grupoEmLinha: {
    flexDirection: 'row',
  },
  opcaoEmLinha: {
    flex: 1,
  },
  opcao: {
    minHeight: ALTURA_MINIMA_TOQUE,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderWidth: 2,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  texto: {
    flex: 1,
  },
});
