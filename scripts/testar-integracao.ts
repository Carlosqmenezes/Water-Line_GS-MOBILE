/**
 * Teste de integração do cliente HTTP do app contra a API WaterLine (C#) em execução.
 *
 * Uso:  npx tsx scripts/testar-integracao.ts http://localhost:5080 [senha]
 *
 * A senha é a de demonstração do seed da API (Seed:SenhaDemonstracao); se for outra, passe-a
 * como segundo argumento.
 *
 * Percorre o mesmo caminho do gari: fazer login, entrar em serviço, ver os chamados próximos,
 * aceitar, concluir (recusado enquanto o sensor mostra a entrada tampada, aceito depois)
 * e sair de serviço. Usa o cliente real do app (src/services/httpApi.ts) e os dados do seed.
 *
 * Limite: o Node não tem o FormData do React Native, então o envio das fotos é feito aqui
 * com Blob, nos mesmos campos (agenteId, fotoAntes, fotoDepois) que o app usa.
 */
import { ApiErro } from '../src/services/apiErro';
import { criarHttpApi } from '../src/services/httpApi';
import { lerChamado } from '../src/services/validadores';

const urlBase = (process.argv[2] ?? 'http://localhost:5080').replace(/\/+$/, '');
const semLogin = criarHttpApi(urlBase);

const AGENTE = 1;
const MATRICULA = 'GAR-0001';
const SENHA = process.argv[3] ?? '246810';
const BOCA = 1;
const POSICAO = { latitude: -23.5502, longitude: -46.6401 };

// PNG de 1 x 1 pixel, só para o teste.
const PNG_MINIMO = Uint8Array.from(
  atob('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg=='),
  (letra) => letra.charCodeAt(0),
);

let falhas = 0;

function conferir(descricao: string, condicao: boolean, detalhe = ''): void {
  if (!condicao) falhas += 1;
  console.log(`${condicao ? 'OK   ' : 'FALHA'} ${descricao}${detalhe ? ` -> ${detalhe}` : ''}`);
}

/** Executa a chamada e devolve o tipo do ApiErro lançado (ou null se não houve erro). */
async function tipoDoErro(chamada: () => Promise<unknown>): Promise<string | null> {
  try {
    await chamada();
    return null;
  } catch (erro) {
    return erro instanceof ApiErro ? erro.tipo : 'outro';
  }
}

async function enviarLeitura(distanciaExternaCm: number): Promise<void> {
  const resposta = await fetch(`${urlBase}/leituras`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ bocaDeLoboId: BOCA, distanciaExternaCm, distanciaInternaCm: 80, chovendo: false }),
  });
  if (!resposta.ok) {
    throw new Error(`POST /leituras devolveu ${resposta.status}: ${await resposta.text()}`);
  }
}

async function concluirComBlob(chamadoId: number, token: string): Promise<{ status: number; corpo: unknown }> {
  const formulario = new FormData();
  formulario.append('agenteId', String(AGENTE));
  formulario.append('fotoAntes', new Blob([PNG_MINIMO], { type: 'image/png' }), 'antes.png');
  formulario.append('fotoDepois', new Blob([PNG_MINIMO], { type: 'image/png' }), 'depois.png');
  const resposta = await fetch(`${urlBase}/chamados/${chamadoId}/concluir`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
    body: formulario,
  });
  const texto = await resposta.text();
  return { status: resposta.status, corpo: texto.length > 0 ? JSON.parse(texto) : null };
}

async function executar(): Promise<void> {
  console.log(`API: ${urlBase}\n`);

  const bocas = await semLogin.listarBocasDeLobo();
  conferir('GET /bocas-de-lobo devolve as bocas no formato esperado', bocas.length > 0, `${bocas.length} bocas`);

  conferir(
    'POST /auth/login com senha errada vira ApiErro de não autorizado',
    (await tipoDoErro(() => semLogin.entrar(MATRICULA, 'senha-errada'))) === 'nao_autorizado',
  );
  conferir(
    'Sem token, GET /chamados/proximos vira ApiErro de não autorizado',
    (await tipoDoErro(() => semLogin.listarChamadosProximos(POSICAO))) === 'nao_autorizado',
  );

  const login = await semLogin.entrar(MATRICULA, SENHA);
  conferir(
    'POST /auth/login devolve o token e o agente',
    login.token.length > 0 && login.agente.id === AGENTE,
    `${login.agente.nome} (${login.agente.funcao}), expira em ${login.expiraEm}`,
  );
  const api = criarHttpApi(urlBase, { token: login.token });

  conferir(
    'Com o token do agente 1, agir como o agente 2 vira ApiErro de proibido',
    (await tipoDoErro(() => api.sairDeServico(AGENTE + 1))) === 'proibido',
  );

  let sessaoPerdida = false;
  const comTokenInvalido = criarHttpApi(urlBase, {
    token: 'token.invalido.123',
    aoPerderSessao: () => {
      sessaoPerdida = true;
    },
  });
  await tipoDoErro(() => comTokenInvalido.listarChamadosProximos(POSICAO));
  conferir('Token recusado avisa o app para voltar ao login', sessaoPerdida);

  const entrada = await api.entrarEmServico(AGENTE, POSICAO);
  conferir('POST /agentes/1/servico (entrar)', entrada.emServico, `${entrada.nome} (${entrada.funcao})`);

  await enviarLeitura(10);
  const proximos = await api.listarChamadosProximos(POSICAO);
  const chamado = proximos.find((item) => item.bocaDeLoboId === BOCA);
  conferir(
    'GET /chamados/proximos traz o chamado da BL-0001',
    chamado !== undefined,
    chamado ? `id ${chamado.id}, ${chamado.diagnostico}, ${chamado.distanciaMetros} m, prioridade ${chamado.prioridade}` : '',
  );
  if (chamado === undefined) return;

  // Longe das bocas de lobo a lista vem vazia (raio de despacho).
  const longe = await api.listarChamadosProximos({ latitude: -23.6, longitude: -46.7 });
  conferir('Fora do raio a lista vem vazia', longe.length === 0);

  const aceito = await api.aceitarChamado(chamado.id, AGENTE);
  conferir('POST /chamados/{id}/aceitar', aceito.status === 'Aceito' && aceito.agenteId === AGENTE, aceito.status);

  try {
    await api.aceitarChamado(chamado.id, AGENTE);
    conferir('Aceitar duas vezes é recusado', false);
  } catch (erro) {
    const classificado = erro instanceof ApiErro;
    conferir(
      'Aceitar duas vezes vira ApiErro de conflito',
      classificado && erro.tipo === 'conflito',
      classificado ? `${erro.status}: ${erro.message}` : String(erro),
    );
  }

  const recusada = await concluirComBlob(chamado.id, login.token);
  conferir('Concluir com a entrada ainda tampada devolve 422', recusada.status === 422, String(recusada.status));

  await enviarLeitura(50);
  const concluida = await concluirComBlob(chamado.id, login.token);
  conferir('Concluir depois da leitura de entrada livre devolve 200', concluida.status === 200, String(concluida.status));
  if (concluida.status === 200) {
    const final = lerChamado(concluida.corpo);
    conferir(
      'A resposta da conclusão passa pelo validador do app',
      final.status === 'Concluido' && final.possuiFotoAntes && final.possuiFotoDepois,
      final.status,
    );
  }

  const alertas = await api.listarAlertas(3);
  conferir('GET /alertas devolve uma lista no formato esperado', Array.isArray(alertas), `${alertas.length} alertas`);

  const saida = await api.sairDeServico(AGENTE);
  conferir('POST /agentes/1/servico (sair)', !saida.emServico);

  try {
    await criarHttpApi('http://127.0.0.1:59999').listarBocasDeLobo();
    conferir('API fora do ar vira ApiErro de rede', false);
  } catch (erro) {
    conferir('API fora do ar vira ApiErro de rede', erro instanceof ApiErro && erro.tipo === 'rede');
  }
}

executar()
  .catch((erro: unknown) => {
    falhas += 1;
    console.log(`FALHA inesperada -> ${erro instanceof Error ? erro.message : String(erro)}`);
  })
  .finally(() => {
    console.log(falhas === 0 ? '\nTodos os passos passaram.' : `\n${falhas} passo(s) falharam.`);
    process.exit(falhas === 0 ? 0 : 1);
  });
