import { Stack } from 'expo-router';

import { ChamadosAceitosProvider } from '@/contexts/ChamadosAceitosContext';
import { JornadaProvider } from '@/contexts/JornadaContext';
import { useSessao } from '@/contexts/SessaoContext';
import { useTema } from '@/hooks/useTema';

/**
 * Telas de quem já entrou. A jornada e os chamados aceitos pertencem ao agente da sessão,
 * então os provedores só existem aqui dentro e são desmontados na saída.
 */
export default function LayoutDoApp() {
  const { sessao } = useSessao();
  const { cores, escala } = useTema();

  // A sessão acabou: o layout raiz já está trocando para a tela de login.
  if (sessao === null) {
    return null;
  }

  return (
    <JornadaProvider agente={sessao.agente}>
      <ChamadosAceitosProvider>
        <Stack
          screenOptions={{
            headerStyle: { backgroundColor: cores.fundo },
            headerTintColor: cores.texto,
            headerTitleStyle: { fontSize: 20 * escala, fontWeight: '700' },
            headerBackTitle: 'Voltar',
            contentStyle: { backgroundColor: cores.fundo },
          }}>
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
          <Stack.Screen name="chamado/[id]" options={{ title: 'Chamado' }} />
          <Stack.Screen name="concluir/[id]" options={{ title: 'Concluir chamado' }} />
        </Stack>
      </ChamadosAceitosProvider>
    </JornadaProvider>
  );
}
