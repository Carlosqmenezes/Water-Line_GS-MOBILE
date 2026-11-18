// Fotos de antes e de depois da limpeza. A foto é copiada para a pasta de documentos do app,
// porque a pasta temporária da câmera pode ser apagada antes de o envio acontecer.

import { Directory, File, Paths } from 'expo-file-system';
import * as ImagePicker from 'expo-image-picker';

import type { FotoParaEnvio } from '@/types/api';
import type { EtapaFoto } from '@/types/chamado';

const PASTA_DAS_FOTOS = 'fotos-chamados';

export type OrigemFoto = 'camera' | 'galeria';

export class FotoErro extends Error {
  constructor(mensagem: string) {
    super(mensagem);
    this.name = 'FotoErro';
  }
}

const OPCOES: ImagePicker.ImagePickerOptions = {
  mediaTypes: ['images'],
  // Qualidade reduzida: o arquivo fica pequeno para subir com sinal fraco (limite da API: 5 MB).
  quality: 0.5,
  // Os metadados (EXIF) podem conter o GPS do trabalhador; o app não os solicita.
  exif: false,
  allowsEditing: false,
};

function extensaoPorTipo(tipo: string): string {
  if (tipo === 'image/png') return 'png';
  if (tipo === 'image/webp') return 'webp';
  return 'jpg';
}

function tipoPorExtensao(uri: string): string {
  const extensao = uri.split('.').pop()?.toLowerCase();
  if (extensao === 'png') return 'image/png';
  if (extensao === 'webp') return 'image/webp';
  return 'image/jpeg';
}

/**
 * Abre a câmera (ou a galeria, no modo de demonstração) e guarda a foto no aparelho.
 * Devolve a URI definitiva ou null se o usuário cancelou.
 */
export async function capturarFoto(chamadoId: number, etapa: EtapaFoto, origem: OrigemFoto): Promise<string | null> {
  if (origem === 'camera') {
    const permissao = await ImagePicker.requestCameraPermissionsAsync();
    if (!permissao.granted) {
      throw new FotoErro('Sem permissão para usar a câmera. Libere a câmera para o app nas configurações do celular.');
    }
  }

  let resultado: ImagePicker.ImagePickerResult;
  try {
    resultado =
      origem === 'camera'
        ? await ImagePicker.launchCameraAsync(OPCOES)
        : await ImagePicker.launchImageLibraryAsync(OPCOES);
  } catch {
    throw new FotoErro('Não foi possível abrir a câmera. Tente de novo.');
  }

  if (resultado.canceled || resultado.assets.length === 0) {
    return null;
  }

  const foto = resultado.assets[0];
  const tipo = foto.mimeType ?? tipoPorExtensao(foto.uri);

  try {
    const pasta = new Directory(Paths.document, PASTA_DAS_FOTOS);
    if (!pasta.exists) {
      pasta.create({ intermediates: true });
    }
    const destino = new File(pasta, `chamado-${chamadoId}-${etapa}-${Date.now()}.${extensaoPorTipo(tipo)}`);
    await new File(foto.uri).copy(destino);
    return destino.uri;
  } catch {
    throw new FotoErro('Não foi possível guardar a foto no aparelho. Confira o espaço livre.');
  }
}

/** Monta a parte de arquivo do multipart a partir da URI guardada. */
export function montarFotoParaEnvio(uri: string, chamadoId: number, etapa: EtapaFoto): FotoParaEnvio {
  const tipo = tipoPorExtensao(uri);
  return {
    uri,
    nome: `chamado-${chamadoId}-${etapa}.${extensaoPorTipo(tipo)}`,
    tipo,
    lerBytes: () => new File(uri).bytes(),
  };
}

/** Apaga do aparelho as fotos de um chamado já encerrado. */
export function apagarFotos(uris: readonly (string | null)[]): void {
  for (const uri of uris) {
    if (uri === null) {
      continue;
    }
    try {
      const arquivo = new File(uri);
      if (arquivo.exists) {
        arquivo.delete();
      }
    } catch {
      // Falhar ao apagar não atrapalha o trabalho; o arquivo fica para a próxima limpeza.
    }
  }
}
