# WaterLine Gari — app mobile

Aplicativo do gari da **WaterLine** (FIAP · Global Solution 2026.2 · Mobile Development & IoT). O gari entra em serviço, vê os chamados de boca de lobo entupida perto dele, aceita, limpa e fecha o chamado com a foto de antes e a foto de depois. O app consome a **API WaterLine em C#** e continua funcionando com sinal fraco, guardando o trabalho no banco local.

## Integrantes

| Nome | RM |
| --- | --- |
| Carlos Eduardo de Queiroz Menezes | RM99849 |
| Leonardo Correia | RM550413 |

## Repositórios do projeto

| Parte | Repositório |
| --- | --- |
| App do gari (Mobile, Expo), este repositório | https://github.com/Carlosqmenezes/Water-Line_GS-MOBILE |
| API principal (C#), consumida pelo app | [https://github.com/Carlosqmenezes/Water-Line_GS_C-Sharp](https://github.com/Carlosqmenezes/GS_WATER-LINE_C-Sharp) |

## Ficha da CitizenTech

| Campo | Conteúdo |
| --- | --- |
| Nome da CitizenTech | WaterLine |
| Cidade e bairro | São Paulo, Centro (Sé/República) – Vale do Anhangabaú e Terminal Bandeira. Na chuva de 14/10/2026, o Túnel do Anhangabaú e o Terminal Bandeira alagaram, com carros boiando ([Agência Brasil](https://agenciabrasil.ebc.com.br/meio-ambiente/noticia/2026-10/chuva-alaga-ruas-do-centro-e-deixa-um-morto-na-zona-norte-de-sao-paulo), [TMC](https://tmc.com.br/brasil/chuva-sp-alaga-terminal-bandeira-metro-trianon-alertas/)). |
| Cidadão beneficiado | Morador e pequeno comerciante de rua com alagamento recorrente; gari e equipe de galeria como agentes públicos |
| Problema, em uma frase | Bocas de lobo entupidas transformam chuva comum em alagamento, e a limpeza e o aviso chegam tarde porque ninguém sabe a tempo onde agir. |
| Como funciona | Sensores na boca de lobo detectam entupimento externo e interno e a água subindo; o ML prevê chuva forte; a API despacha o agente certo mais próximo e alerta moradores e a central. |
| O que cada parte faz | ESP32 mede e diagnostica; API C# decide prioridade e despacho; **app do gari recebe e fecha chamados com foto**; ML prevê chuva forte com dados do INMET; módulo de segurança protege localização e fotos; Linux hospeda API e painel; Azure Boards organiza features e testes. |
| Link do repositório | https://github.com/Carlosqmenezes/Water-Line_GS-MOBILE (app) e https://github.com/Carlosqmenezes/Water-Line_GS_C-Sharp (API) |
| Indicador de impacto | Tempo entre a detecção e a limpeza; % de bocas de lobo prioritárias verificadas antes de chuva forte; minutos de antecedência entre o alerta e o nível crítico. |
| ODS conectados | 11, 13, 9, 3 e 8 (trabalho decente: a localização do trabalhador só é usada em serviço) |

## Tecnologias e versões

| Tecnologia | Versão | Para quê |
| --- | --- | --- |
| Expo SDK | 58 | Base do projeto |
| React Native | 0.88.1 | Interface |
| React | 19.3.0 | Hooks e componentes |
| TypeScript | 6.0 (modo `strict`, sem `any`) | Tipagem |
| Expo Router | 58.0 | Navegação por arquivos (abas + pilha) |
| expo-sqlite | 58.0 | Banco local: chamados aceitos, fotos pendentes e cópia das listas |
| AsyncStorage | 2.2.0 | Preferências: endereço da API, tema e tamanho do texto |
| expo-secure-store | 58.0 | Guarda o token do login no armazenamento seguro do aparelho (Keystore) |
| expo-location | 58.0 | Localização do agente, só em serviço |
| expo-image-picker | 58.0 | Câmera para as fotos de antes e de depois |
| expo-file-system | 58.0 | Guarda as fotos no aparelho até o envio |
| react-native-maps | 1.29.11 | Mapa das bocas de lobo |
| @expo/vector-icons | 15 | Ícones |

Nenhuma dessas bibliotecas está instalada sem uso.

## Funcionalidades

| Tela | O que faz | Endpoint da API C# |
| --- | --- | --- |
| **Login** | Matrícula e senha do agente; escolha da central (API ou demonstração) | `POST /auth/login` |
| **Início** | Entrar e sair de serviço; explica quando a localização é usada; avisos de segurança; chamados em andamento e fila de envio | `POST /agentes/{id}/servico`, `GET /alertas` |
| **Chamados** | Lista dos chamados próximos, por prioridade e distância, atualizada sozinha a cada 20 s | `GET /chamados/proximos?lat=&lng=` |
| **Mapa** | Bocas de lobo com o status de cada uma, em mapa ou em lista | `GET /bocas-de-lobo` |
| **Detalhe do chamado** | Tipo de entupimento, endereço, distância, rota a pé e botão **Aceitar** | `POST /chamados/{id}/aceitar` |
| **Concluir chamado** | Foto de antes, foto de depois e botão **Concluir** | `POST /chamados/{id}/concluir` (multipart) |
| **Ajustes** | Conta do agente e botão **Sair da conta**, tema claro/escuro, tamanho do texto, origem da localização | — |

### Login e sessão

O agente entra com a **matrícula** e a **senha**. A API C# confere a senha e devolve um **token JWT**, que o app envia no cabeçalho `Authorization: Bearer` de todas as rotas do agente (serviço, chamados próximos, aceitar e concluir). As consultas de bocas de lobo e de alertas são públicas.

- **O que fica no aparelho.** Só o token, o nome e a função do agente, no armazenamento seguro (`expo-secure-store`). A senha e a matrícula nunca são guardadas.
- **Rotas protegidas.** Sem sessão, o Expo Router só mostra a tela de login (`Stack.Protected`); com sessão, só as telas do app.
- **Sessão expirada.** O token vale 12 horas. Quando a central o recusa (401), o app volta ao login e avisa o agente. Os chamados e as fotos continuam guardados e são enviados depois que ele entra de novo.
- **Cada agente vê só o que é seu.** A jornada e os chamados aceitos ficam ligados ao agente do login. Outro agente no mesmo celular começa do zero, e a API recusa (403) qualquer ação em nome de outro agente.
- **Sair da conta** só é permitido fora de serviço, para a localização ser apagada na central antes.

### Regras que o app respeita

- **Localização só em serviço.** Ela é lida ao entrar em serviço, a cada consulta de chamados próximos e, a cada 60 s, enquanto houver chamado aceito. Fora de serviço nada é lido nem enviado. A localização nunca é gravada no aparelho nem escrita em log, e a tela Início explica isso ao gari.
- **O chamado só fecha com as duas fotos e a confirmação do sensor.** Se a API responder que o sensor ainda mostra a entrada tampada (422), o app mantém as fotos e tenta de novo sozinho.
- **Chuva cancela chamados.** Se a central cancelou o chamado, o app avisa o gari e encerra o chamado no aparelho.
- **Fotos sem GPS.** O app não solicita os metadados EXIF e reduz a qualidade para o arquivo subir com sinal fraco.

### Banco local e sinal fraco

O banco `waterline.db` (expo-sqlite) tem duas tabelas:

| Tabela | Conteúdo |
| --- | --- |
| `chamados_aceitos` | Cada chamado aceito, sua situação (`em_andamento`, `envio_pendente`, `concluido`, `cancelado`), o caminho das duas fotos e a última mensagem da central |
| `cache_listas` | Última resposta de chamados próximos e de bocas de lobo |

O que acontece sem conexão:

1. As listas mostram a última cópia guardada, com o aviso "Sem conexão" e o horário dos dados.
2. As fotos ficam salvas na pasta de documentos do app e o chamado vai para a fila `envio_pendente`.
3. O app tenta enviar a cada 30 s, quando volta ao primeiro plano ou pelo botão **Enviar agora**.
4. Se o gari sair de serviço sem conexão, o app para de usar a localização na hora e avisa a central quando o sinal voltar.

Aceitar um chamado exige conexão, porque outro agente pode aceitar o mesmo chamado ao mesmo tempo.

### Acessibilidade

- Texto base de 18 pt, com três tamanhos nos Ajustes (normal, grande e maior).
- Temas claro e escuro de alto contraste: todos os pares de texto e fundo passam de 7:1 (WCAG AAA).
- Botões com pelo menos 60 pt de altura.
- `accessibilityLabel`, `accessibilityRole`, `accessibilityHint` e `accessibilityState` em botões, cartões, seletores e avisos; erros são anunciados pelo leitor de tela.
- Nenhuma informação depende só de cor: cada situação tem ícone e texto.
- O mapa tem uma visão em **lista** com as mesmas informações, para quem usa leitor de tela.
- Frases curtas, sem termos técnicos ("Entrada tampada por lixo", e não "EntradaBloqueada").

## Como executar (passo a passo)

### Como as peças se conectam

```
Celular (Expo Go)  ──baixa o app──▶  Computador: Expo / Metro (porta 8081)
        │
        └──login, chamados, fotos──▶  Computador: API WaterLine C# (porta 5080)  ──▶  PostgreSQL (Docker)
```

O celular precisa alcançar o computador **pela rede Wi-Fi** em duas portas: a **8081**, de onde o Expo Go baixa o app, e a **5080**, onde fica a API. Por isso computador e celular precisam estar **no mesmo Wi-Fi**.

O caminho completo, na primeira vez, é: **instalar os programas → baixar o código → subir a API C# → descobrir o IP → configurar o `.env.local` → iniciar o Expo → abrir no Expo Go → entrar**. Se você só quer ver as telas, sem a API, pule para [Sem a API: modo demonstração](#sem-a-api-modo-demonstração).

### 1. Instalar os pré-requisitos (uma vez só)

**No computador (Windows):**

| Programa | Versão | Para quê | Onde baixar | Como conferir |
| --- | --- | --- | --- | --- |
| **Node.js** | 20 ou superior (testado com a 24 LTS) | Rodar o Expo e instalar as dependências | https://nodejs.org (versão LTS) | `node --version` e `npm --version` |
| **Git** | qualquer recente | Baixar o código | https://git-scm.com/downloads | `git --version` |
| **API WaterLine (C#)** e seus pré-requisitos (.NET 8 SDK, Docker Desktop) | — | Fornecer login, chamados e bocas de lobo | Veja o README da API: https://github.com/Carlosqmenezes/Water-Line_GS_C-Sharp | — |

Não é preciso instalar o Expo CLI globalmente nem o Android Studio: o `npx expo` usa a versão do próprio projeto, e o app roda no **Expo Go**.

**No celular (Android):**

- Instale o **Expo Go** pela Play Store e deixe-o **atualizado**. O projeto usa o **Expo SDK 58**, e uma versão antiga do Expo Go não consegue abrir o app (dá `Failed to download remote update`).
- Conecte o celular ao **mesmo Wi-Fi** do computador, com **dados móveis e VPN desligados** durante o teste.

> **"A execução de scripts foi desabilitada neste sistema"** ao rodar `npm` ou `npx` no PowerShell? É uma trava do Windows, não do projeto. Use `npm.cmd` e `npx.cmd` no lugar de `npm` e `npx` (os comandos abaixo já estão assim), ou libere os scripts só para o seu usuário, uma vez:
> ```powershell
> Set-ExecutionPolicy -Scope CurrentUser -ExecutionPolicy RemoteSigned
> ```

### 2. Baixar o código e instalar as dependências

```powershell
git clone https://github.com/Carlosqmenezes/Water-Line_GS-MOBILE.git
cd Water-Line_GS-MOBILE
npm.cmd install
```

O `npm install` baixa as bibliotecas para a pasta `node_modules` (leva alguns minutos na primeira vez). Avisos (`WARN`) podem ser ignorados; só pare se terminar com `ERR!`.

### 3. Subir a API C#

Siga o README da API até o passo **6 (Acesso pelo celular)**. Resumo, na pasta da API, com o Docker Desktop aberto:

```powershell
docker compose up -d
dotnet tool restore
dotnet tool run dotnet-ef database update --project src/WaterLine.Api
dotnet run --project src\WaterLine.Api --launch-profile http --urls http://0.0.0.0:5080
```

- O `--urls http://0.0.0.0:5080` é **obrigatório** para o celular: sem ele a API só aceita conexões do próprio computador (`localhost`).
- A API está pronta quando aparecer `Now listening on: http://0.0.0.0:5080`. Deixe esse terminal aberto.
- As duas linhas do meio (`tool restore` e `database update`) só são necessárias na primeira vez.

### 4. Descobrir o IP do computador

```powershell
ipconfig
```

Procure o bloco **Adaptador de Rede sem Fio Wi-Fi** e anote o **Endereço IPv4** (por exemplo `192.168.15.5`).

> Cuidado com os adaptadores virtuais: `vEthernet (WSL)` (`172.x.x.x`) e `VirtualBox`/`Ethernet 2` (`192.168.56.x`) **não** servem, porque o celular não alcança esses endereços. Use sempre o IP do Wi-Fi. Esse IP pode mudar quando o computador se reconecta à rede; se o app parar de conectar de um dia para o outro, confira de novo.

### 5. Apontar o app para a API

Crie o arquivo de configuração local a partir do exemplo:

```powershell
copy .env.example .env.local
```

Abra o `.env.local` num editor e troque o endereço pelo IP do passo 4, mantendo a porta `5080`:

```
EXPO_PUBLIC_API_URL=http://192.168.15.5:5080
```

O `.env.local` não vai para o GitHub (está no `.gitignore`), porque cada computador tem um IP diferente. O endereço também pode ser trocado depois, dentro do app, na tela de login em **Configurar conexão → Salvar e testar conexão**.

### 6. Liberar o Firewall do Windows (uma vez só)

Abra um PowerShell **como administrador** e rode:

```powershell
New-NetFirewallRule -DisplayName "WaterLine API 5080" -Direction Inbound -Protocol TCP -LocalPort 5080 -Action Allow
```

Na primeira vez que o Expo rodar, o Windows também pode perguntar se o **Node.js** pode acessar a rede: marque **redes privadas e públicas** e clique em **Permitir**.

**Teste rápido:** no navegador do celular, abra `http://192.168.15.5:5080/swagger` (com o seu IP e digitando o `http://`). Se a página abrir, o celular está alcançando a API.

### 7. Iniciar o Expo

Na pasta do app, no PowerShell:

```powershell
$env:REACT_NATIVE_PACKAGER_HOSTNAME = "192.168.15.5"
npx.cmd expo start -c
```

- A primeira linha força o Expo a anunciar o **IP do Wi-Fi** no QR code. Sem ela, em computadores com adaptadores virtuais, o Expo pode escolher um IP que o celular não alcança. Troque pelo seu IP do passo 4.
- O `-c` limpa o cache, para o app ler o `.env.local` atualizado. Use sempre que mudar o `.env.local`.
- Confira o endereço que aparece embaixo do QR code: deve ser `exp://SEU_IP:8081`.

Deixe esse terminal aberto. Para parar, **Ctrl+C**.

### 8. Abrir no celular

1. Abra o **Expo Go** e toque em **Scan QR code** para ler o QR code do terminal (ou em **Enter URL manually** e digite `exp://SEU_IP:8081`).
2. Na primeira abertura, o Expo monta o app: acompanhe no terminal a linha `Android Bundling...` até chegar a **100%**. Isso pode levar mais de um minuto; as próximas aberturas são rápidas.
3. A tela de login do WaterLine aparece.

> Abra o app **pelo Expo Go**, não pelo navegador do celular. No Chrome do celular, o endereço `http://SEU_IP:8081` carrega a versão web, que dá `navigator.storage not available`: o banco local do app só funciona na web em `https` ou `localhost`.

### 9. Entrar no app

O seed da API cria agentes fictícios, todos com a senha de demonstração definida em `Seed:SenhaDemonstracao` (`appsettings.Development.json` da API):

| Matrícula | Senha | Agente |
| --- | --- | --- |
| `GAR-0001` | `246810` | Gari Fictício Alfa |
| `GAR-0002` | `246810` | Gari Fictício Beta |
| `GAR-0003` | `246810` | Gari Fictício Gama |

### 10. Roteiro de demonstração

Com o banco da API recém-criado (seed):

1. No app: entre com `GAR-0001` e `246810`; depois **Início → Entrar em serviço**. O app usa o ponto de demonstração ao lado da boca de lobo BL-0001.
2. No Swagger (`http://localhost:5080/swagger`), `POST /leituras` simulando lixo na entrada:
   ```json
   { "bocaDeLoboId": 1, "distanciaExternaCm": 10, "distanciaInternaCm": 80, "chovendo": false }
   ```
3. No app: aba **Chamados**. O chamado aparece sozinho em até 20 s. Toque nele e em **Aceitar chamado**.
4. Tire a **foto de antes** e a **foto de depois** e toque em **Concluir chamado**. A central recusa, porque o sensor ainda mostra a entrada tampada; o chamado fica em **Aguardando envio**.
5. No Swagger, `POST /leituras` com a entrada livre:
   ```json
   { "bocaDeLoboId": 1, "distanciaExternaCm": 50, "distanciaInternaCm": 80, "chovendo": false }
   ```
6. No app: **Enviar agora** (ou aguarde 30 s). O chamado passa para **Concluído**.
7. Para mostrar o sinal fraco: desligue o Wi-Fi do celular antes do passo 4 e ligue depois.

### Sem a API: modo demonstração

Na tela de login, em **Configurar conexão → De onde vêm os dados → Demonstração**, o app usa um mock com os mesmos formatos e as mesmas regras principais da API (login, raio de 300 m, agente em serviço, chamado de galeria recusado para gari). As matrículas e a senha são as mesmas da tabela acima. Os dados são fictícios e ficam na memória do aparelho.

### Localização: GPS ou ponto de demonstração

A API só despacha chamados a até **300 m** do agente. Como as bocas de lobo de exemplo ficam em coordenadas fictícias, o app vem com **Ajustes → Localização → Ponto de demonstração**, que usa um ponto fixo ao lado da BL-0001 e não lê o GPS. Para usar a posição real, escolha **GPS do celular**; o app pede a permissão ao entrar em serviço.

### No navegador do computador (versão web)

Com o Expo rodando, aperte **w** no terminal (ou abra `http://localhost:8081` no navegador do **computador**). A versão web serve para olhar as telas no **modo demonstração**. Ela não substitui o celular: o mapa nativo e a câmera são do celular, e a API C# não libera CORS, então o navegador bloqueia as chamadas para ela.

### Problemas comuns

| Sintoma | Causa | Solução |
| --- | --- | --- |
| `npx : O arquivo ... npx.ps1 não pode ser carregado porque a execução de scripts foi desabilitada` | Política de scripts do PowerShell | Use `npx.cmd`/`npm.cmd`, ou rode `Set-ExecutionPolicy -Scope CurrentUser -ExecutionPolicy RemoteSigned` |
| Expo Go: `Something went wrong` / `java.io.IOException: Failed to download remote update` | O celular não consegue baixar o app do computador: QR code com IP errado, Expo Go desatualizado ou cache antigo | 1) Inicie o Expo com `REACT_NATIVE_PACKAGER_HOSTNAME` (passo 7) e confira se o QR code mostra o IP do Wi-Fi; 2) atualize o Expo Go; 3) em **Configurações do Android → Apps → Expo Go → Armazenamento**, toque em **Limpar dados**; 4) abra de novo pelo QR code novo |
| Ainda `Failed to download remote update` com o IP certo | O roteador isola os aparelhos (comum em redes de faculdade, de convidados e públicas) | Crie um hotspot no celular, conecte o computador nele, refaça os passos 4, 5 e 7 com o novo IP; ou use `npx.cmd expo start -c --tunnel` (a API continua precisando do Wi-Fi em comum) |
| Chrome do celular: `ERR_SSL_PROTOCOL_ERROR` | O navegador trocou o endereço para `https://`; o servidor de desenvolvimento só fala `http` | Digite o endereço começando com `http://` (ou use uma aba anônima). Esse erro mostra que o celular **chegou** no computador |
| Chrome do celular: `navigator.storage not available` | Você abriu a versão web do app no celular | Abra pelo **Expo Go** (passo 8) |
| Login: "Sem conexão com a central." | API desligada, sem `--urls http://0.0.0.0:5080`, IP errado no `.env.local` ou firewall | Refaça os passos 3 a 6 e reinicie o Expo com `-c` |
| Login: "Matrícula ou senha incorretas" | Dados errados | Use `GAR-0001` e `246810` |
| Login: "Muitas tentativas seguidas." | A API aceita 10 tentativas por minuto | Espere um minuto |
| Nenhum chamado aparece | O agente está fora de serviço, ou não há chamado a até 300 m | Toque em **Entrar em serviço**, use o **Ponto de demonstração** nos Ajustes e crie um chamado pelo Swagger (roteiro, passo 2) |
| Mudei o `.env.local` e nada mudou | O Expo guardou o valor antigo | Pare o Expo (Ctrl+C) e rode `npx.cmd expo start -c` |

## Estrutura do projeto

```
src/
  app/                      Rotas do Expo Router
    _layout.tsx             Provedores (preferências, sessão, SQLite) e rotas protegidas
    login.tsx               Login com matrícula e senha
    (app)/                  Telas de quem já entrou
      _layout.tsx           Provedores do agente (jornada, chamados) e pilha
      (tabs)/               Abas: index (Início), chamados, mapa, ajustes
      chamado/[id].tsx      Detalhe do chamado
      concluir/[id].tsx     Fotos e conclusão
  components/               Texto, Botao, Aviso, Cartao, CartaoChamado, CampoFoto, CampoTexto,
                            ConfiguracaoConexao, SeloDiagnostico, SeletorOpcoes, MapaBocas,
                            Estados, Tela
  contexts/                 PreferenciasContext, SessaoContext, JornadaContext,
                            ChamadosAceitosContext
  hooks/                    useApi, useTema, useChamadosProximos, useBocasDeLobo, useAlertas
  services/
    waterLineApi.ts         Contrato usado pelas telas
    httpApi.ts              Cliente da API C# (fetch, token, tempo limite, erros)
    mockApi.ts              Mock de demonstração com os mesmos formatos
    validadores.ts          Validação de tudo o que chega da API
    apiErro.ts              Erros classificados (rede, conflito, regra...)
    database.ts             Banco local (expo-sqlite)
    storageService.ts       Preferências (AsyncStorage)
    sessaoStorage.ts        Token do login (expo-secure-store)
    localizacaoService.ts   Localização (expo-location)
    fotoService.ts          Câmera e arquivos das fotos
    sincronizacaoService.ts Envio das conclusões pendentes
  types/                    api.ts, chamado.ts, preferencias.ts, sessao.ts
  themes/colors.ts          Paletas de alto contraste e tamanhos
  utils/                    rotulos.ts (textos simples), distancia.ts (Haversine)
scripts/testar-integracao.ts  Teste do cliente HTTP contra a API em execução
docs/prints/                  Prints das telas
```

A comunicação com a API fica isolada em `services/`; as telas só conhecem o contrato `WaterLineApi`. Intervalos, assinaturas do `AppState` e consultas em andamento são cancelados quando a tela perde o foco ou é desmontada.

## Verificações

```powershell
npm.cmd run typecheck                                   # TypeScript, sem erros
npm.cmd run lint                                        # ESLint, sem avisos
npx.cmd expo-doctor                                     # 20 de 20 verificações
npm.cmd run teste:integracao -- http://localhost:5080   # cliente HTTP contra a API C#
```

O teste de integração usa o cliente HTTP do próprio app e percorre o caminho do gari na API real: login (senha errada, rota sem token, token de outro agente e token inválido são recusados), entrar em serviço, chamados próximos, aceitar, conclusão recusada com 422 enquanto o sensor mostra a entrada tampada, conclusão aceita depois e saída de serviço. Ele precisa do seed da API (boca de lobo 1 e agente 1) e altera o banco.

## Prints das telas

Capturados na versão web do app, em modo demonstração. O mapa nativo só aparece no celular.

| Login | Início, fora de serviço | Início, em serviço |
| --- | --- | --- |
| ![Login](docs/prints/01-login.png) | ![Início fora de serviço](docs/prints/02-inicio-fora-de-servico.png) | ![Início em serviço](docs/prints/04-inicio-em-servico.png) |

| Chamados próximos | Detalhe do chamado | Concluir com fotos |
| --- | --- | --- |
| ![Chamados](docs/prints/05-chamados.png) | ![Detalhe](docs/prints/06-detalhe.png) | ![Concluir](docs/prints/07-concluir.png) |

| Início com chamado em andamento | Bocas de lobo em lista | Ajustes |
| --- | --- | --- |
| ![Início com chamado](docs/prints/08-inicio-com-chamado.png) | ![Lista](docs/prints/09-mapa-lista.png) | ![Ajustes](docs/prints/03-ajustes.png) |

| Tema escuro com texto maior |
| --- |
| ![Tema escuro](docs/prints/10-inicio-escuro-texto-maior.png) |

## Vídeo

Vídeo do app rodando no celular, conectado à API C#: https://youtu.be/pQqR8QZVwGQ

## Limitações conhecidas

- **Login simples.** Há uma senha por agente e um token de 12 horas, sem renovação automática, troca de senha pelo app nem recuperação de senha. As senhas do seed são de demonstração.
- **HTTP na rede local.** No Expo Go, o app fala com a API por HTTP, então a senha e o token trafegam sem criptografia na rede Wi-Fi; em produção a API precisa de HTTPS. Um build próprio para Android precisa liberar tráfego sem HTTPS (`usesCleartextTraffic`) ou publicar a API com HTTPS, e uma chave do Google Maps para o `react-native-maps`.
- **Aceitar exige conexão.** Só a conclusão funciona sem sinal.
- **Chamado cancelado.** O app descobre o cancelamento ao tentar concluir, porque a API não tem consulta de chamado por id.
- **Versão web.** Serve para testes; o mapa nativo e a câmera são do celular, e o navegador exigiria CORS na API.
- **Dados fictícios.** Nomes, endereços e coordenadas do seed e do mock são fictícios.
