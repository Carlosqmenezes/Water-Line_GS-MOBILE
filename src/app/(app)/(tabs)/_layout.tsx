import { Ionicons } from '@expo/vector-icons';
import { Tabs } from 'expo-router';

import { useChamadosAceitos } from '@/contexts/ChamadosAceitosContext';
import { useTema } from '@/hooks/useTema';

type NomeDoIcone = keyof typeof Ionicons.glyphMap;

type IconeDaAbaProps = {
  nome: NomeDoIcone;
  ativa: boolean;
};

function IconeDaAba({ nome, ativa }: IconeDaAbaProps) {
  const { cores, escala } = useTema();
  return (
    <Ionicons
      name={nome}
      size={28 * Math.min(escala, 1.2)}
      color={ativa ? cores.primaria : cores.textoSecundario}
    />
  );
}

/** Cria a função de ícone que o navegador de abas espera, usando as cores do tema. */
function icone(nome: NomeDoIcone) {
  return function renderizar({ focused }: { focused: boolean }) {
    return <IconeDaAba nome={nome} ativa={focused} />;
  };
}

export default function LayoutDasAbas() {
  const { cores, escala } = useTema();
  const { emAndamento, aguardandoEnvio } = useChamadosAceitos();
  const trabalhosAbertos = emAndamento.length + aguardandoEnvio.length;

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: cores.primaria,
        tabBarInactiveTintColor: cores.textoSecundario,
        tabBarStyle: {
          backgroundColor: cores.fundo,
          borderTopColor: cores.borda,
          borderTopWidth: 2,
          height: 64 + 22 * escala,
          paddingTop: 6,
        },
        tabBarLabelStyle: { fontSize: 14 * Math.min(escala, 1.2), fontWeight: '700' },
        sceneStyle: { backgroundColor: cores.fundo },
      }}>
      <Tabs.Screen
        name="index"
        options={{
          title: 'Início',
          tabBarIcon: icone('home'),
          tabBarAccessibilityLabel:
            trabalhosAbertos > 0 ? `Início, ${trabalhosAbertos} chamados seus em aberto` : 'Início',
          tabBarBadge: trabalhosAbertos > 0 ? trabalhosAbertos : undefined,
        }}
      />
      <Tabs.Screen
        name="chamados"
        options={{
          title: 'Chamados',
          tabBarIcon: icone('list'),
          tabBarAccessibilityLabel: 'Chamados perto de você',
        }}
      />
      <Tabs.Screen
        name="mapa"
        options={{
          title: 'Mapa',
          tabBarIcon: icone('map'),
          tabBarAccessibilityLabel: 'Mapa das bocas de lobo',
        }}
      />
      <Tabs.Screen
        name="ajustes"
        options={{
          title: 'Ajustes',
          tabBarIcon: icone('settings'),
          tabBarAccessibilityLabel: 'Ajustes',
        }}
      />
    </Tabs>
  );
}
