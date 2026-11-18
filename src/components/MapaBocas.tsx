import { useMemo } from 'react';
import { StyleSheet } from 'react-native';
import MapView, { Marker, type Region } from 'react-native-maps';

import type { BocaDeLobo, Coordenada, TipoDiagnostico } from '@/types/api';
import { rotuloDiagnostico } from '@/utils/rotulos';

export type MapaBocasProps = {
  bocas: readonly BocaDeLobo[];
  /** Posição do agente; só é informada enquanto ele está em serviço. */
  posicaoDoAgente: Coordenada | null;
  aoSelecionar: (boca: BocaDeLobo) => void;
};

// Cores dos marcadores. O painel abaixo do mapa repete a situação em texto e ícone.
export const corDoMarcador: Record<TipoDiagnostico, string> = {
  Normal: 'green',
  EntradaBloqueada: 'orange',
  SedimentoAcumulando: 'blue',
  TuboEntupido: 'blue',
  AguaSubindo: 'red',
  NivelCritico: 'red',
};

const ABERTURA_MINIMA = 0.006;

function calcularRegiao(pontos: readonly Coordenada[]): Region {
  if (pontos.length === 0) {
    // Centro de São Paulo, usado só enquanto nenhuma boca de lobo foi carregada.
    return { latitude: -23.5505, longitude: -46.6333, latitudeDelta: 0.05, longitudeDelta: 0.05 };
  }
  const latitudes = pontos.map((p) => p.latitude);
  const longitudes = pontos.map((p) => p.longitude);
  const minLat = Math.min(...latitudes);
  const maxLat = Math.max(...latitudes);
  const minLng = Math.min(...longitudes);
  const maxLng = Math.max(...longitudes);
  return {
    latitude: (minLat + maxLat) / 2,
    longitude: (minLng + maxLng) / 2,
    latitudeDelta: Math.max((maxLat - minLat) * 1.5, ABERTURA_MINIMA),
    longitudeDelta: Math.max((maxLng - minLng) * 1.5, ABERTURA_MINIMA),
  };
}

/** Mapa nativo (Google no Android, Apple no iOS) com um marcador por boca de lobo. */
export function MapaBocas({ bocas, posicaoDoAgente, aoSelecionar }: MapaBocasProps) {
  const regiao = useMemo(() => calcularRegiao(bocas), [bocas]);

  return (
    <MapView
      style={estilos.mapa}
      // A chave muda quando chega a primeira lista, para o mapa enquadrar as bocas de lobo.
      key={bocas.length === 0 ? 'vazio' : 'com-bocas'}
      initialRegion={regiao}
      toolbarEnabled={false}
      accessibilityLabel="Mapa das bocas de lobo. Use a opção Lista para ouvir cada uma.">
      {bocas.map((boca) => (
        <Marker
          key={boca.id}
          coordinate={{ latitude: boca.latitude, longitude: boca.longitude }}
          title={`${boca.codigo} · ${rotuloDiagnostico[boca.status]}`}
          description={boca.endereco}
          pinColor={corDoMarcador[boca.status]}
          onPress={() => aoSelecionar(boca)}
        />
      ))}
      {posicaoDoAgente ? (
        <Marker coordinate={posicaoDoAgente} title="Você está aqui" pinColor="violet" />
      ) : null}
    </MapView>
  );
}

const estilos = StyleSheet.create({
  mapa: {
    flex: 1,
  },
});
