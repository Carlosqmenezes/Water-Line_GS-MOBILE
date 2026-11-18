import { useCallback, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { usePreferencias } from '@/contexts/PreferenciasContext';
import { mensagemParaUsuario } from '@/services/apiErro';
import { criarHttpApi, normalizarUrl, urlValida } from '@/services/httpApi';
import type { FonteDados } from '@/types/preferencias';

import { Aviso } from './Aviso';
import { Botao } from './Botao';
import { CampoTexto } from './CampoTexto';
import { Cartao } from './Cartao';
import { SeletorOpcoes, type Opcao } from './SeletorOpcoes';
import { Texto } from './Texto';

const FONTES: readonly Opcao<FonteDados>[] = [
  { valor: 'api', rotulo: 'Central (API)' },
  { valor: 'demonstracao', rotulo: 'Demonstração' },
];

type Retorno = { tipo: 'sucesso' | 'erro'; mensagem: string };

/**
 * Escolha da central com que o app fala: a API C# (com o endereço dela) ou o modo demonstração.
 * Fica na tela de login porque trocar de central exige entrar de novo.
 */
export function ConfiguracaoConexao() {
  const { preferencias, atualizar } = usePreferencias();
  // As preferências já foram lidas do AsyncStorage quando este componente é montado.
  const [urlDigitada, setUrlDigitada] = useState(preferencias.apiUrl);
  const [testando, setTestando] = useState(false);
  const [retorno, setRetorno] = useState<Retorno | null>(null);

  const salvarETestar = useCallback(async () => {
    setRetorno(null);
    if (!urlValida(urlDigitada)) {
      setRetorno({ tipo: 'erro', mensagem: 'Endereço inválido. Use o formato http://192.168.0.10:5080' });
      return;
    }
    const url = normalizarUrl(urlDigitada);
    setTestando(true);
    try {
      await atualizar({ apiUrl: url });
      const bocas = await criarHttpApi(url).listarBocasDeLobo();
      setRetorno({ tipo: 'sucesso', mensagem: `Endereço salvo. A central respondeu com ${bocas.length} bocas de lobo.` });
    } catch (falha) {
      setRetorno({ tipo: 'erro', mensagem: `Endereço salvo, mas o teste falhou. ${mensagemParaUsuario(falha)}` });
    } finally {
      setTestando(false);
    }
  }, [atualizar, urlDigitada]);

  return (
    <Cartao>
      <Texto variante="subtitulo" accessibilityRole="header">
        Conexão
      </Texto>
      <Texto>De onde vêm os dados</Texto>
      <SeletorOpcoes
        rotulo="Origem dos dados"
        opcoes={FONTES}
        selecionada={preferencias.fonteDados}
        aoSelecionar={(fonteDados) => atualizar({ fonteDados }).catch(() => undefined)}
      />

      {preferencias.fonteDados === 'api' ? (
        <View style={estilos.grupo}>
          <CampoTexto
            rotulo="Endereço da API WaterLine"
            value={urlDigitada}
            onChangeText={setUrlDigitada}
            autoCapitalize="none"
            autoCorrect={false}
            keyboardType="url"
            inputMode="url"
            placeholder="http://192.168.0.10:5080"
            accessibilityHint="Endereço do computador onde a API WaterLine está rodando"
          />
          <Botao
            titulo="Salvar e testar conexão"
            icone="wifi"
            variante="secundario"
            onPress={() => salvarETestar().catch(() => undefined)}
            carregando={testando}
          />
          {retorno ? <Aviso tipo={retorno.tipo} mensagem={retorno.mensagem} /> : null}
        </View>
      ) : (
        <Aviso
          tipo="info"
          titulo="Modo demonstração"
          mensagem="O app usa dados fictícios guardados no próprio celular, com os mesmos formatos da API. Nada é enviado à central."
        />
      )}
    </Cartao>
  );
}

const estilos = StyleSheet.create({
  grupo: {
    gap: 8,
  },
});
