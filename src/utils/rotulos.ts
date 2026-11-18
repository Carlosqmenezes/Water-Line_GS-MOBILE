// Textos simples para o gari. Nenhum termo técnico da API aparece na tela.

import type { NivelAlerta, TipoChamado, TipoDiagnostico } from '@/types/api';
import type { SituacaoLocal } from '@/types/chamado';

export const rotuloDiagnostico: Record<TipoDiagnostico, string> = {
  Normal: 'Funcionando',
  EntradaBloqueada: 'Entrada tampada por lixo',
  SedimentoAcumulando: 'Terra acumulando no fundo',
  TuboEntupido: 'Tubo entupido',
  AguaSubindo: 'Água subindo',
  NivelCritico: 'Alagamento',
};

export const orientacaoDiagnostico: Record<TipoDiagnostico, string> = {
  Normal: 'Nenhuma ação necessária.',
  EntradaBloqueada: 'Retire o lixo da entrada da boca de lobo.',
  SedimentoAcumulando: 'Serviço da equipe de galeria: limpeza do fundo.',
  TuboEntupido: 'Serviço da equipe de galeria: desentupir o tubo.',
  AguaSubindo: 'Não se aproxime. A água está subindo.',
  NivelCritico: 'Não se aproxime. Local alagado.',
};

export const rotuloTipoChamado: Record<TipoChamado, string> = {
  Preventivo: 'Preventivo',
  Manutencao: 'Manutenção',
  Urgente: 'Urgente',
  Emergencia: 'Emergência',
};

export const rotuloNivelAlerta: Record<NivelAlerta, string> = {
  AlertaPrecoce: 'Água subindo rápido',
  Emergencia: 'Emergência',
};

export const rotuloSituacao: Record<SituacaoLocal, string> = {
  em_andamento: 'Em andamento',
  envio_pendente: 'Aguardando envio',
  concluido: 'Concluído',
  cancelado: 'Cancelado',
};

/** Diagnósticos resolvidos pela equipe de galeria, e não pelo gari. */
export function ehServicoDeGaleria(diagnostico: TipoDiagnostico): boolean {
  return diagnostico === 'SedimentoAcumulando' || diagnostico === 'TuboEntupido';
}

export function rotuloPrioridade(prioridade: number): string {
  if (prioridade >= 5) return 'Prioridade máxima';
  if (prioridade === 4) return 'Prioridade alta';
  if (prioridade === 3) return 'Prioridade média';
  return 'Prioridade baixa';
}

export function formatarDistancia(metros: number): string {
  if (metros < 1000) {
    return `${Math.round(metros)} metros`;
  }
  return `${(metros / 1000).toFixed(1).replace('.', ',')} km`;
}

export function formatarHora(dataIso: string | null): string {
  if (dataIso === null) {
    return '--:--';
  }
  // A API devolve UTC; sem o "Z" o JavaScript trataria como hora local.
  const comFuso = /[zZ]|[+-]\d{2}:\d{2}$/.test(dataIso) ? dataIso : `${dataIso}Z`;
  const data = new Date(comFuso);
  if (Number.isNaN(data.getTime())) {
    return '--:--';
  }
  const horas = String(data.getHours()).padStart(2, '0');
  const minutos = String(data.getMinutes()).padStart(2, '0');
  return `${horas}:${minutos}`;
}
