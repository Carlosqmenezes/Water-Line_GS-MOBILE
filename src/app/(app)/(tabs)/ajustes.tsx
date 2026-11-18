import { useCallback, useState } from 'react';
import { Alert } from 'react-native';

import { Aviso } from '@/components/Aviso';
import { Botao } from '@/components/Botao';
import { Cartao } from '@/components/Cartao';
import { SeletorOpcoes, type Opcao } from '@/components/SeletorOpcoes';
import { Tela } from '@/components/Tela';
import { Texto } from '@/components/Texto';
import { useChamadosAceitos } from '@/contexts/ChamadosAceitosContext';
import { useJornada } from '@/contexts/JornadaContext';
import { usePreferencias } from '@/contexts/PreferenciasContext';
import { useSessao } from '@/contexts/SessaoContext';
import { reiniciarMock } from '@/services/mockApi';
import type { TamanhoTexto, Tema } from '@/types/preferencias';

const TEMAS: readonly Opcao<Tema>[] = [
  { valor: 'claro', rotulo: 'Claro' },
  { valor: 'escuro', rotulo: 'Escuro' },
];

const TAMANHOS: readonly Opcao<TamanhoTexto>[] = [
  { valor: 'normal', rotulo: 'Normal' },
  { valor: 'grande', rotulo: 'Grande' },
  { valor: 'maior', rotulo: 'Maior' },
];

type OrigemLocalizacao = 'gps' | 'demonstracao';

const LOCALIZACOES: readonly Opcao<OrigemLocalizacao>[] = [
  { valor: 'gps', rotulo: 'GPS do celular' },
  { valor: 'demonstracao', rotulo: 'Ponto de demonstração' },
];

export default function TelaAjustes() {
  const { preferencias, atualizar } = usePreferencias();
  const { sair } = useSessao();
  const { nomeAgente, funcaoAgente, emServico, saidaPendente, reenviarSaidaPendente } = useJornada();
  const { emAndamento, aguardandoEnvio } = useChamadosAceitos();
  const [saindo, setSaindo] = useState(false);
  const [mockReiniciado, setMockReiniciado] = useState(false);

  const emDemonstracao = preferencias.fonteDados === 'demonstracao';
  const trabalhosGuardados = emAndamento.length + aguardandoEnvio.length;

  const sairDaConta = useCallback(async () => {
    setSaindo(true);
    // Última tentativa de avisar a central de uma saída de serviço feita sem conexão,
    // enquanto o token ainda está à mão.
    if (saidaPendente) {
      await reenviarSaidaPendente();
    }
    sair();
  }, [reenviarSaidaPendente, saidaPendente, sair]);

  const confirmarSaidaDaConta = useCallback(() => {
    if (trabalhosGuardados === 0) {
      sairDaConta().catch(() => undefined);
      return;
    }
    Alert.alert(
      'Sair da conta?',
      'Você tem chamados guardados neste celular. Eles continuam aqui e voltam a aparecer quando você entrar de novo com a mesma matrícula.',
      [
        { text: 'Continuar na conta', style: 'cancel' },
        { text: 'Sair da conta', style: 'destructive', onPress: () => sairDaConta().catch(() => undefined) },
      ],
    );
  }, [sairDaConta, trabalhosGuardados]);

  return (
    <Tela>
      <Texto variante="titulo" accessibilityRole="header">
        Ajustes
      </Texto>

      <Cartao>
        <Texto variante="subtitulo" accessibilityRole="header">
          Conta
        </Texto>
        <Texto variante="destaque">{nomeAgente}</Texto>
        <Texto>{funcaoAgente}</Texto>
        <Texto variante="legenda">
          {emDemonstracao ? 'Modo demonstração: nada é enviado à central.' : `Central: ${preferencias.apiUrl}`}
        </Texto>
        {emServico ? (
          <Aviso tipo="info" mensagem="Você está em serviço. Para sair da conta, saia de serviço primeiro." />
        ) : null}
        <Botao
          titulo="Sair da conta"
          icone="log-out"
          variante="perigo"
          onPress={confirmarSaidaDaConta}
          carregando={saindo}
          desabilitado={emServico}
          dica="Volta para a tela de login. Para trocar de central, saia da conta."
        />
      </Cartao>

      <Cartao>
        <Texto variante="subtitulo" accessibilityRole="header">
          Aparência
        </Texto>
        <Texto>Tema</Texto>
        <SeletorOpcoes
          rotulo="Tema"
          opcoes={TEMAS}
          selecionada={preferencias.tema}
          aoSelecionar={(tema) => atualizar({ tema }).catch(() => undefined)}
        />
        <Texto>Tamanho do texto</Texto>
        <SeletorOpcoes
          rotulo="Tamanho do texto"
          opcoes={TAMANHOS}
          selecionada={preferencias.tamanhoTexto}
          aoSelecionar={(tamanhoTexto) => atualizar({ tamanhoTexto }).catch(() => undefined)}
        />
      </Cartao>

      <Cartao>
        <Texto variante="subtitulo" accessibilityRole="header">
          Localização
        </Texto>
        {emServico ? (
          <Aviso tipo="info" mensagem="Para trocar a origem da localização, saia de serviço primeiro." />
        ) : null}
        <SeletorOpcoes
          rotulo="Origem da localização"
          opcoes={LOCALIZACOES}
          selecionada={preferencias.localizacaoDemonstracao ? 'demonstracao' : 'gps'}
          desabilitado={emServico}
          aoSelecionar={(origem) =>
            atualizar({ localizacaoDemonstracao: origem === 'demonstracao' }).catch(() => undefined)
          }
        />
        <Texto variante="legenda">
          {preferencias.localizacaoDemonstracao
            ? 'O app usa um ponto fixo ao lado das bocas de lobo de exemplo, para testar sem ir até lá. O GPS não é lido.'
            : 'O app usa o GPS do celular, somente enquanto você está em serviço.'}
        </Texto>
      </Cartao>

      {emDemonstracao ? (
        <Cartao>
          <Texto variante="subtitulo" accessibilityRole="header">
            Demonstração
          </Texto>
          <Botao
            titulo="Reiniciar dados de demonstração"
            icone="refresh"
            variante="secundario"
            desabilitado={emServico}
            onPress={() => {
              reiniciarMock();
              setMockReiniciado(true);
            }}
          />
          {mockReiniciado ? <Aviso tipo="info" mensagem="Dados de demonstração reiniciados." /> : null}
        </Cartao>
      ) : null}

      <Texto variante="legenda">
        Estes ajustes ficam guardados neste aparelho. O app não guarda a sua senha nem a sua localização.
      </Texto>
    </Tela>
  );
}
