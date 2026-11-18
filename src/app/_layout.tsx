import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { SQLiteProvider } from 'expo-sqlite';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';

import { PreferenciasProvider, usePreferencias } from '@/contexts/PreferenciasContext';
import { SessaoProvider, useSessao } from '@/contexts/SessaoContext';
import { useTema } from '@/hooks/useTema';
import { migrarBanco, NOME_DO_BANCO } from '@/services/database';

SplashScreen.preventAutoHideAsync().catch(() => undefined);

export default function LayoutRaiz() {
  return (
    <PreferenciasProvider>
      <SessaoProvider>
        <Aplicativo />
      </SessaoProvider>
    </PreferenciasProvider>
  );
}

/**
 * Só monta a navegação depois de ler as preferências e a sessão salva, para não piscar
 * o tema errado nem a tela de login para quem já entrou.
 */
function Aplicativo() {
  const preferencias = usePreferencias();
  const { sessao, carregando: carregandoSessao } = useSessao();
  const { tema, cores } = useTema();

  const carregando = preferencias.carregando || carregandoSessao;
  const logado = sessao !== null;

  useEffect(() => {
    if (!carregando) {
      SplashScreen.hideAsync().catch(() => undefined);
    }
  }, [carregando]);

  if (carregando) {
    return null;
  }

  return (
    <SQLiteProvider databaseName={NOME_DO_BANCO} onInit={migrarBanco}>
      <StatusBar style={tema === 'escuro' ? 'light' : 'dark'} />
      {/* Rotas protegidas: as telas do app só existem para quem entrou; o login, só para quem saiu. */}
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: cores.fundo } }}>
        <Stack.Protected guard={logado}>
          <Stack.Screen name="(app)" />
        </Stack.Protected>
        <Stack.Protected guard={!logado}>
          <Stack.Screen name="login" />
        </Stack.Protected>
      </Stack>
    </SQLiteProvider>
  );
}
