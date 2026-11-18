import type { Coordenada } from '@/types/api';

const RAIO_DA_TERRA_METROS = 6_371_000;

function emRadianos(graus: number): number {
  return (graus * Math.PI) / 180;
}

/** Distância em metros entre dois pontos (fórmula de Haversine, a mesma da API). */
export function distanciaEmMetros(a: Coordenada, b: Coordenada): number {
  const dLat = emRadianos(b.latitude - a.latitude);
  const dLng = emRadianos(b.longitude - a.longitude);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(emRadianos(a.latitude)) * Math.cos(emRadianos(b.latitude)) * Math.sin(dLng / 2) ** 2;
  return 2 * RAIO_DA_TERRA_METROS * Math.asin(Math.sqrt(h));
}
