import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet, View } from 'react-native';

import { useTema } from '@/hooks/useTema';
import { ALTURA_MINIMA_TOQUE, espacos } from '@/themes/colors';
import type { TipoChamado, TipoDiagnostico } from '@/types/api';
import {
  ehServicoDeGaleria,
  formatarDistancia,
  rotuloDiagnostico,
  rotuloPrioridade,
  rotuloTipoChamado,
} from '@/utils/rotulos';

import { SeloDiagnostico } from './SeloDiagnostico';
import { Texto } from './Texto';

type Props = {
  codigoBocaDeLobo: string;
  endereco: string;
  diagnostico: TipoDiagnostico;
  tipo: TipoChamado;
  prioridade: number;
  /** Ausente nos chamados já aceitos, que não mostram distância. */
  distanciaMetros?: number;
  /** Linha extra, como "Aguardando envio". */
  observacao?: string;
  onPress: () => void;
};

/** Item da lista de chamados. O cartão inteiro é um botão grande. */
export function CartaoChamado({
  codigoBocaDeLobo,
  endereco,
  diagnostico,
  tipo,
  prioridade,
  distanciaMetros,
  observacao,
  onPress,
}: Props) {
  const { cores, escala } = useTema();
  const distancia = distanciaMetros === undefined ? null : formatarDistancia(distanciaMetros);
  const galeria = ehServicoDeGaleria(diagnostico);

  const descricao = [
    `Chamado ${rotuloTipoChamado[tipo]}`,
    rotuloDiagnostico[diagnostico],
    endereco,
    distancia ? `a ${distancia}` : null,
    rotuloPrioridade(prioridade),
    galeria ? 'Serviço da equipe de galeria' : null,
    observacao ?? null,
  ]
    .filter((parte): parte is string => parte !== null)
    .join('. ');

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={descricao}
      accessibilityHint="Abre os detalhes do chamado"
      style={({ pressed }) => [
        estilos.cartao,
        { backgroundColor: cores.superficie, borderColor: cores.borda, opacity: pressed ? 0.8 : 1 },
      ]}>
      <View style={estilos.cabecalho}>
        <View style={estilos.selo}>
          <SeloDiagnostico diagnostico={diagnostico} />
        </View>
        <Ionicons name="chevron-forward" size={28 * escala} color={cores.texto} />
      </View>

      <Texto variante="subtitulo">{endereco}</Texto>

      <View style={estilos.linha}>
        <Ionicons name="flag" size={20 * escala} color={cores.texto} />
        <Texto>
          {rotuloTipoChamado[tipo]} · {rotuloPrioridade(prioridade)}
        </Texto>
      </View>

      {distancia ? (
        <View style={estilos.linha}>
          <Ionicons name="walk" size={20 * escala} color={cores.texto} />
          <Texto>A {distancia} de você</Texto>
        </View>
      ) : null}

      <Texto variante="legenda">Boca de lobo {codigoBocaDeLobo}</Texto>

      {galeria ? <Texto variante="legenda">Serviço da equipe de galeria</Texto> : null}
      {observacao ? <Texto variante="destaque">{observacao}</Texto> : null}
    </Pressable>
  );
}

const estilos = StyleSheet.create({
  cartao: {
    minHeight: ALTURA_MINIMA_TOQUE,
    borderWidth: 2,
    borderRadius: 14,
    padding: espacos.medio,
    gap: espacos.pequeno,
  },
  cabecalho: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: espacos.pequeno,
  },
  selo: {
    flex: 1,
  },
  linha: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
});
