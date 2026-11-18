import type {
  AgenteServico,
  Alerta,
  BocaDeLobo,
  Chamado,
  ChamadoProximo,
  Coordenada,
  FotoParaEnvio,
  Login,
} from '@/types/api';

/**
 * Contrato usado pelas telas. Tem duas implementações com os mesmos formatos:
 * a que fala com a API C# (httpApi) e o mock de demonstração (mockApi).
 * Só o login e as consultas de bocas de lobo e alertas funcionam sem o token da sessão.
 */
export interface WaterLineApi {
  /** POST /auth/login. Devolve o token e os dados do agente. */
  entrar(matricula: string, senha: string): Promise<Login>;

  /** POST /agentes/{id}/servico com emServico = true. Também atualiza a localização. */
  entrarEmServico(agenteId: number, posicao: Coordenada): Promise<AgenteServico>;

  /** POST /agentes/{id}/servico com emServico = false. Nenhuma localização é enviada. */
  sairDeServico(agenteId: number): Promise<AgenteServico>;

  /** GET /chamados/proximos?lat=&lng= */
  listarChamadosProximos(posicao: Coordenada): Promise<ChamadoProximo[]>;

  /** POST /chamados/{id}/aceitar */
  aceitarChamado(chamadoId: number, agenteId: number): Promise<Chamado>;

  /** POST /chamados/{id}/concluir (multipart/form-data com as duas fotos). */
  concluirChamado(
    chamadoId: number,
    agenteId: number,
    fotoAntes: FotoParaEnvio,
    fotoDepois: FotoParaEnvio,
  ): Promise<Chamado>;

  /** GET /bocas-de-lobo?ativa=true */
  listarBocasDeLobo(): Promise<BocaDeLobo[]>;

  /** GET /alertas */
  listarAlertas(limite: number): Promise<Alerta[]>;
}
