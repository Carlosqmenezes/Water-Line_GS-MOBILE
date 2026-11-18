// Localização do agente. Só é consultada enquanto ele está em serviço e nunca é
// gravada no aparelho nem escrita em log.

import * as Location from 'expo-location';

import type { Coordenada } from '@/types/api';

/** Ponto fixo perto das bocas de lobo de exemplo (BL-0001), usado no modo de demonstração. */
export const POSICAO_DE_DEMONSTRACAO: Coordenada = { latitude: -23.5502, longitude: -46.6401 };

export type MotivoFalhaLocalizacao = 'permissao_negada' | 'gps_desligado' | 'indisponivel';

export class LocalizacaoErro extends Error {
  readonly motivo: MotivoFalhaLocalizacao;

  constructor(motivo: MotivoFalhaLocalizacao, mensagem: string) {
    super(mensagem);
    this.name = 'LocalizacaoErro';
    this.motivo = motivo;
  }
}

export async function obterPosicao(usarDemonstracao: boolean): Promise<Coordenada> {
  if (usarDemonstracao) {
    return POSICAO_DE_DEMONSTRACAO;
  }

  const permissao = await Location.requestForegroundPermissionsAsync();
  if (!permissao.granted) {
    throw new LocalizacaoErro(
      'permissao_negada',
      'Sem permissão de localização. Libere a localização para o app nas configurações do celular.',
    );
  }

  if (!(await Location.hasServicesEnabledAsync())) {
    throw new LocalizacaoErro('gps_desligado', 'O GPS está desligado. Ligue a localização do celular.');
  }

  try {
    const posicao = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High });
    return { latitude: posicao.coords.latitude, longitude: posicao.coords.longitude };
  } catch {
    throw new LocalizacaoErro('indisponivel', 'Não foi possível obter a sua localização. Tente em local aberto.');
  }
}
