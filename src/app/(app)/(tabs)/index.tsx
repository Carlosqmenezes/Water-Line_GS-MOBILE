import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { Alert, StyleSheet, View } from 'react-native';

import { Aviso } from '@/components/Aviso';
import { Botao } from '@/components/Botao';
import { Cartao } from '@/components/Cartao';
import { CartaoChamado } from '@/components/CartaoChamado';
import { Carregando } from '@/components/Estados';
import { Tela } from '@/components/Tela';
import { Texto } from '@/components/Texto';
import { useChamadosAceitos } from '@/contexts/ChamadosAceitosContext';
import { useJornada } from '@/contexts/JornadaContext';
import { usePreferencias } from '@/contexts/PreferenciasContext';
import { useAlertas } from '@/hooks/useAlertas';
import { useTema } from '@/hooks/useTema';
import { formatarHora, rotuloNivelAlerta, rotuloSituacao } from '@/utils/rotulos';

export default function TelaInicio() {
  const router = useRouter();
  const { cores, escala } = useTema();
  const { preferencias } = usePreferencias();
  const jornada = useJornada();
  const { emAndamento, aguardandoEnvio, encerrados, sincronizando, sincronizar, limparHistorico } =
    useChamadosAceitos();
  const alertas = useAlertas();
  const [resultadoDoEnvio, setResultadoDoEnvio] = useState<string | null>(null);

  const { emServico, sairDeServico } = jornada;

  const confirmarSaida = useCallback(() => {
    if (emAndamento.length === 0) {
      sairDeServico().catch(() => undefined);
      return;
    }
    Alert.alert(
      'Sair de serviço?',
      'Você tem chamado em andamento. Ele continua guardado no aparelho, mas a central deixa de receber a sua localização.',
      [
        { text: 'Continuar em serviço', style: 'cancel' },
        { text: 'Sair de serviço', style: 'destructive', onPress: () => sairDeServico().catch(() => undefined) },
      ],
    );
  }, [emAndamento.length, sairDeServico]);

  const enviarAgora = useCallback(async () => {
    setResultadoDoEnvio(null);
    const resultado = await sincronizar();
    if (resultado.enviados > 0 && resultado.pendentes === 0) {
      setResultadoDoEnvio('Tudo enviado para a central.');
    } else if (resultado.pendentes > 0) {
      setResultadoDoEnvio('Ainda não foi possível enviar. O app continua tentando sozinho.');
    }
  }, [sincronizar]);

  if (jornada.carregando) {
    return (
      <Tela rolavel={false}>
        <Carregando />
      </Tela>
    );
  }

  return (
    <Tela>
      <View>
        <Texto variante="titulo" accessibilityRole="header">
          WaterLine
        </Texto>
        <Texto variante="legenda">
          {`Olá, ${jornada.nomeAgente}`}
          {preferencias.fonteDados === 'demonstracao' ? ' · modo demonstração' : ''}
        </Texto>
      </View>

      {/* Situação de serviço */}
      <Cartao>
        <View style={estilos.linha} accessible accessibilityLabel={emServico ? 'Você está em serviço' : 'Você está fora de serviço'}>
          <Ionicons
            name={emServico ? 'radio-button-on' : 'radio-button-off'}
            size={32 * escala}
            color={emServico ? cores.sucesso : cores.textoSecundario}
          />
          <Texto variante="subtitulo" style={estilos.flexivel}>
            {emServico ? 'Você está em serviço' : 'Você está fora de serviço'}
          </Texto>
        </View>

        {emServico ? (
          <Botao
            titulo="Sair de serviço"
            icone="log-out"
            variante="perigo"
            onPress={confirmarSaida}
            carregando={jornada.processando}
            dica="Encerra a sua jornada. O app para de usar a sua localização."
          />
        ) : (
          <Botao
            titulo="Entrar em serviço"
            icone="log-in"
            variante="sucesso"
            onPress={() => jornada.entrarEmServico().catch(() => undefined)}
            carregando={jornada.processando}
            dica="Inicia a sua jornada e mostra os chamados perto de você."
          />
        )}
      </Cartao>

      {jornada.erro ? <Aviso tipo="erro" titulo="Não deu certo" mensagem={jornada.erro} /> : null}

      {jornada.saidaPendente ? (
        <Aviso
          tipo="atencao"
          titulo="Saída sem conexão"
          mensagem="Você já está fora de serviço neste aparelho. A central será avisada assim que a conexão voltar."
        />
      ) : null}

      {/* Avisos de segurança vindos da central */}
      {alertas.map((alerta) => (
        <Aviso
          key={alerta.id}
          tipo="atencao"
          titulo={`${rotuloNivelAlerta[alerta.nivel]} · ${alerta.codigoBocaDeLobo} · ${formatarHora(alerta.criadoEm)}`}
          mensagem={alerta.mensagem}
        />
      ))}

      {/* Chamados aceitos, lidos do banco local */}
      {emAndamento.length > 0 ? (
        <View style={estilos.secao}>
          <Texto variante="subtitulo" accessibilityRole="header">
            Seus chamados em andamento
          </Texto>
          {emAndamento.map((chamado) => (
            <CartaoChamado
              key={chamado.id}
              codigoBocaDeLobo={chamado.codigoBocaDeLobo}
              endereco={chamado.endereco}
              diagnostico={chamado.diagnostico}
              tipo={chamado.tipo}
              prioridade={chamado.prioridade}
              observacao={chamado.ultimoErro ?? 'Toque para tirar as fotos e concluir'}
              onPress={() => router.push({ pathname: '/concluir/[id]', params: { id: String(chamado.id) } })}
            />
          ))}
        </View>
      ) : null}

      {aguardandoEnvio.length > 0 ? (
        <View style={estilos.secao}>
          <Texto variante="subtitulo" accessibilityRole="header">
            Aguardando envio ({aguardandoEnvio.length})
          </Texto>
          <Texto>As fotos estão guardadas no aparelho. O app envia sozinho quando a conexão voltar.</Texto>
          {aguardandoEnvio.map((chamado) => (
            <CartaoChamado
              key={chamado.id}
              codigoBocaDeLobo={chamado.codigoBocaDeLobo}
              endereco={chamado.endereco}
              diagnostico={chamado.diagnostico}
              tipo={chamado.tipo}
              prioridade={chamado.prioridade}
              observacao={chamado.ultimoErro ?? rotuloSituacao[chamado.situacao]}
              onPress={() => router.push({ pathname: '/concluir/[id]', params: { id: String(chamado.id) } })}
            />
          ))}
          <Botao titulo="Enviar agora" icone="cloud-upload" onPress={enviarAgora} carregando={sincronizando} />
          {resultadoDoEnvio ? <Aviso tipo="info" mensagem={resultadoDoEnvio} /> : null}
        </View>
      ) : null}

      {emServico && emAndamento.length === 0 ? (
        <Botao
          titulo="Ver chamados perto de mim"
          icone="list"
          onPress={() => router.navigate('/chamados')}
          dica="Abre a lista de chamados próximos"
        />
      ) : null}

      {/* Transparência sobre a localização (privacidade do trabalhador) */}
      <Aviso
        tipo="info"
        titulo="Sua localização"
        mensagem={
          'O app só usa a sua localização enquanto você está em serviço: ao entrar, para achar os chamados perto de você e durante um chamado aceito. ' +
          'Fora de serviço, nenhuma localização é lida nem enviada. Ela não fica guardada no celular.'
        }
      />

      {encerrados.length > 0 ? (
        <View style={estilos.secao}>
          <Texto variante="subtitulo" accessibilityRole="header">
            Encerrados
          </Texto>
          {encerrados.slice(0, 5).map((chamado) => (
            <Cartao key={chamado.id}>
              <View style={estilos.linha}>
                <Ionicons
                  name={chamado.situacao === 'concluido' ? 'checkmark-circle' : 'close-circle'}
                  size={26 * escala}
                  color={chamado.situacao === 'concluido' ? cores.sucesso : cores.perigo}
                />
                <Texto variante="destaque" style={estilos.flexivel}>
                  {rotuloSituacao[chamado.situacao]} · {chamado.codigoBocaDeLobo}
                </Texto>
              </View>
              <Texto>{chamado.endereco}</Texto>
              {chamado.ultimoErro ? <Texto variante="legenda">{chamado.ultimoErro}</Texto> : null}
            </Cartao>
          ))}
          <Botao
            titulo="Limpar encerrados"
            icone="trash"
            variante="secundario"
            onPress={() => limparHistorico().catch(() => undefined)}
            dica="Apaga do aparelho os chamados concluídos e cancelados"
          />
        </View>
      ) : null}
    </Tela>
  );
}

const estilos = StyleSheet.create({
  linha: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  flexivel: {
    flex: 1,
  },
  secao: {
    gap: 12,
  },
});
