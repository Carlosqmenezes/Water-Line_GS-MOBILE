import { Ionicons } from '@expo/vector-icons';
import { useCallback, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Aviso } from '@/components/Aviso';
import { Botao } from '@/components/Botao';
import { CampoTexto } from '@/components/CampoTexto';
import { Cartao } from '@/components/Cartao';
import { ConfiguracaoConexao } from '@/components/ConfiguracaoConexao';
import { Tela } from '@/components/Tela';
import { Texto } from '@/components/Texto';
import { usePreferencias } from '@/contexts/PreferenciasContext';
import { useSessao } from '@/contexts/SessaoContext';
import { useTema } from '@/hooks/useTema';
import { ehApiErro, mensagemParaUsuario } from '@/services/apiErro';
import { LOGIN_DE_DEMONSTRACAO } from '@/services/mockApi';
import { ALTURA_MINIMA_TOQUE } from '@/themes/colors';

const TAMANHO_MAXIMO_MATRICULA = 20;
const TAMANHO_MAXIMO_SENHA = 64;

export default function TelaLogin() {
  const { cores, escala } = useTema();
  const { preferencias } = usePreferencias();
  const { entrar, motivoDaSaida } = useSessao();

  const [matricula, setMatricula] = useState('');
  const [senha, setSenha] = useState('');
  const [senhaVisivel, setSenhaVisivel] = useState(false);
  const [entrando, setEntrando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [conexaoAberta, setConexaoAberta] = useState(false);

  const emDemonstracao = preferencias.fonteDados === 'demonstracao';

  const fazerLogin = useCallback(async () => {
    setErro(null);
    if (matricula.trim().length === 0 || senha.length === 0) {
      setErro('Digite a matrícula e a senha.');
      return;
    }
    setEntrando(true);
    try {
      await entrar(matricula, senha);
      // Com o login aceito, a navegação troca sozinha para as telas do app.
    } catch (falha) {
      // A senha é apagada a cada tentativa recusada; a matrícula fica para corrigir.
      setSenha('');
      const semConexao = ehApiErro(falha) && falha.tipo === 'rede';
      setErro(
        semConexao
          ? `${mensagemParaUsuario(falha)} Se o endereço da central mudou, toque em "Configurar conexão".`
          : mensagemParaUsuario(falha),
      );
      setEntrando(false);
    }
  }, [entrar, matricula, senha]);

  return (
    <Tela bordas={['top', 'left', 'right', 'bottom']}>
      <View style={estilos.cabecalho}>
        <Ionicons name="water" size={56 * escala} color={cores.primaria} accessibilityElementsHidden importantForAccessibility="no" />
        <Texto variante="titulo" accessibilityRole="header">
          WaterLine
        </Texto>
        <Texto>Entre com a sua matrícula e a sua senha.</Texto>
      </View>

      {motivoDaSaida === 'sessao_expirada' ? (
        <Aviso
          tipo="atencao"
          titulo="Sua sessão acabou"
          mensagem="Entre de novo para continuar. O que você fez continua guardado no celular."
        />
      ) : null}

      {emDemonstracao ? (
        <Aviso
          tipo="info"
          titulo="Modo demonstração"
          mensagem={`Use a matrícula ${LOGIN_DE_DEMONSTRACAO.matricula} e a senha ${LOGIN_DE_DEMONSTRACAO.senha}. Nada é enviado à central.`}
        />
      ) : null}

      <Cartao>
        <CampoTexto
          rotulo="Matrícula"
          value={matricula}
          onChangeText={setMatricula}
          editable={!entrando}
          autoCapitalize="characters"
          autoCorrect={false}
          autoComplete="username"
          textContentType="username"
          maxLength={TAMANHO_MAXIMO_MATRICULA}
          placeholder="GAR-0001"
          returnKeyType="next"
          accessibilityHint="Sua matrícula de agente, como aparece no crachá"
        />
        <CampoTexto
          rotulo="Senha"
          value={senha}
          onChangeText={setSenha}
          editable={!entrando}
          secureTextEntry={!senhaVisivel}
          keyboardType="number-pad"
          autoCapitalize="none"
          autoCorrect={false}
          autoComplete="current-password"
          textContentType="password"
          maxLength={TAMANHO_MAXIMO_SENHA}
          returnKeyType="done"
          onSubmitEditing={() => fazerLogin().catch(() => undefined)}
          accessibilityHint="Sua senha numérica"
        />
        <Pressable
          onPress={() => setSenhaVisivel((visivel) => !visivel)}
          accessibilityRole="checkbox"
          accessibilityLabel="Mostrar a senha"
          accessibilityState={{ checked: senhaVisivel }}
          style={estilos.mostrarSenha}>
          <Ionicons name={senhaVisivel ? 'checkbox' : 'square-outline'} size={28 * escala} color={cores.texto} />
          <Texto style={estilos.flexivel}>Mostrar a senha</Texto>
        </Pressable>

        {erro ? <Aviso tipo="erro" mensagem={erro} /> : null}

        <Botao
          titulo="Entrar"
          icone="log-in"
          onPress={() => fazerLogin().catch(() => undefined)}
          carregando={entrando}
          dica="Confere a matrícula e a senha na central"
        />
      </Cartao>

      <Texto variante="legenda">
        A senha não fica guardada no celular. O app só usa a sua localização depois que você entra em serviço.
      </Texto>

      <Botao
        titulo={conexaoAberta ? 'Fechar configuração' : 'Configurar conexão'}
        icone="settings"
        variante="secundario"
        onPress={() => setConexaoAberta((aberta) => !aberta)}
        desabilitado={entrando}
        dica="Escolhe a central ou o modo demonstração"
      />
      {conexaoAberta ? <ConfiguracaoConexao /> : null}
    </Tela>
  );
}

const estilos = StyleSheet.create({
  cabecalho: {
    alignItems: 'center',
    gap: 4,
    paddingTop: 16,
  },
  mostrarSenha: {
    minHeight: ALTURA_MINIMA_TOQUE,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  flexivel: {
    flex: 1,
  },
});
