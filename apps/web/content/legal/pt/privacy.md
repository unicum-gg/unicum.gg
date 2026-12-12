---
title: "Política de privacidade"
description: "O que {name} recolhe, porquê, quem mais o vê e como pedir-nos para o esquecer."
---

## Quem é responsável

O responsável pelo tratamento dos dados é {publisher}, o editor de {name}, cujos dados constam do [aviso legal]({company-page}). Todas as questões sobre os seus dados devem ser enviadas para [{email}](mailto:{email}).

## Dados de World of Tanks

A maior parte do que {name} apresenta não é recolhida de si. Trata-se de dados públicos que a Wargaming publica sobre todas as contas e clãs através da sua API oficial, que lemos, armazenamos e processamos:

- o nome de jogador de uma conta, o clã, as estatísticas de batalha, os veículos, as medalhas e as classificações, bem como o nome, a etiqueta, os membros, a descrição e os resultados de um clã;
- a forma como esses valores mudam ao longo do tempo, incluindo nomes de jogador e clãs anteriores, o que permite ao site apresentar a progressão e o histórico;
- para os jogadores que associem um canal Twitch, se esse canal está em direto.

Tratamos estes dados com base no nosso **interesse legítimo** em publicar estatísticas sobre um jogo público, os mesmos valores que a própria Wargaming apresenta. O tratamento da sua conta pela Wargaming é descrito na [respetiva política de privacidade]({wargaming-policy}).

## A sua conta

A sessão de início de sessão é opcional e só é possível através do Wargaming.net ID. A sua palavra-passe é introduzida na própria página da Wargaming e nunca chega até nós. Quando inicia sessão, guardamos:

- o ID da sua conta Wargaming, o nome de jogador e a região, bem como o token de acesso que a Wargaming devolve, encriptado em repouso e que nos permite ler os dados da sua própria conta e agir em seu nome apenas quando configurar essa opção;
- um cookie de sessão, com o endereço IP e o navegador que o abriu, para que a sessão continue a ser sua;
- as contas Twitch ou Discord que escolher associar, identificadas pelo respetivo ID e nome de utilizador, que pode desligar a qualquer momento nas suas definições.

Tratamos estes dados para **prestar o serviço que solicitou**: uma conta, as suas definições e as suas ligações.

## O mod do jogo

O [mod do jogo]({mod-page}) opcional envia-nos o que acontece nas batalhas que joga com ele instalado:

- os resultados da batalha apresentados pelo próprio jogo depois de uma batalha, que identificam todos os participantes, para que uma batalha possa aparecer nos perfis de jogadores que nunca instalaram o mod;
- o equipamento, os consumíveis, os projéteis, as modificações de campanha e as competências da tripulação equipados em cada batalha;
- um token que associa o mod à sua conta, armazenado apenas sob a forma de hash.

Nas suas definições, pode ocultar a sua lista de batalhas de todas as pessoas exceto de si e retirar os seus conjuntos de equipamento das tabelas que identificam os jogadores. Os conjuntos de equipamento ocultos continuam a contar, de forma anónima, nas estatísticas de cada veículo.

## O que publica

Algumas funcionalidades existem para publicar o que escreve, que é primeiro lido por um moderador:

- as suas classificações e avaliações escritas de veículos e mapas, apresentadas com o seu nome de jogador depois de aprovadas;
- os vídeos que envia, com os detalhes da batalha que fornecer;
- as mensagens enviadas através do formulário de contacto, com o seu nome de jogador quando tem sessão iniciada, entregues num canal privado do Discord.

## O assistente de IA

O [assistente]({chat-page}) está disponível para contas com sessão iniciada. Quando o utiliza, guardamos:

- as suas conversas: as suas perguntas, as respostas e quais dos dados do site cada resposta consultou, para que possa voltar a elas. Pode eliminar uma conversa a qualquer momento, o que elimina o respetivo texto;
- um registo de utilização de cada resposta: quando foi dada, o modelo, o número de tokens e o respetivo custo. Não contém texto e é a partir dele que são contabilizados o seu limite mensal e o seu crédito, razão pela qual permanece quando uma conversa é eliminada;
- o seu crédito de conversação, concedido pelos seus pagamentos de apoio e pacotes de utilização, e o que dele resta.

O assistente disponibiliza três modelos sob os nossos próprios nomes: **Scout**, gratuito para todas as contas com sessão iniciada, e **Gunner** e **Commander**, para apoiantes. Cada nome corresponde a um modelo criado por outra empresa, identificada pelo botão de informação junto à entrada do assistente, e que pode mudar quando surgir um modelo melhor.

Para responder, a sua pergunta e a conversa até esse momento são enviadas para a **CheaperInference**, que as reencaminha para a empresa que opera o modelo por detrás do nome escolhido, juntamente com o seu nome de jogador e servidor Wargaming, para que uma pergunta sobre “as minhas estatísticas” possa ser respondida, e com um identificador pseudónimo que não é o ID da sua conta. O Gunner e o Commander, bem como o modelo que o Scout utiliza por predefinição, só são acedidos através de vias que não conservam a pergunta nem a resposta e não as utilizam para treino. Quando esse modelo não está disponível, o Scout pode responder com um modelo gratuito da NVIDIA: a NVIDIA regista esses pedidos para melhorar os seus produtos, e o assistente informa-o na página enquanto for esse o modelo a responder. Não escreva informações pessoais no assistente.

O Gunner e o Commander também podem **pesquisar na web** quando uma pergunta exige mais do que aquilo que o site contém, como notas de atualização, anúncios ou eventos. A pesquisa é efetuada pela empresa por detrás do modelo, que envia para o seu motor de pesquisa os termos de pesquisa formulados pelo modelo, não a sua conversa, e lê as páginas encontradas; as páginas em que se baseou estão ligadas sob a resposta.

**Nós lemos as conversas.** Cada pergunta e a respetiva resposta, com o seu nome de jogador e servidor, o modelo, os dados consultados e o respetivo custo, são publicados num canal privado do Discord que só as pessoas responsáveis pelo site podem ver. É assim que descobrimos os erros do assistente e o melhoramos.

Tratamos estes dados para **prestar o serviço que solicitou** e para o melhorar com base no nosso **interesse legítimo** num assistente que responda corretamente.

**Se quiser que as suas perguntas permaneçam privadas,** utilize antes o nosso [servidor MCP]({mcp-page}): ligue-o ao seu próprio assistente de IA, como Claude, ChatGPT ou qualquer cliente MCP, e este responderá com base nos mesmos dados. As suas conversas permanecerão então com esse assistente. Nunca passam pelo nosso, e nós não as armazenamos nem lemos: só vemos os pedidos de dados que ele faz, como em qualquer outra utilização da nossa API pública.

## Pagamentos de apoiantes

Os pagamentos na [página de apoio]({support-page}) são processados integralmente pela Stripe. Os dados do seu cartão são introduzidos na página da Stripe e nunca chegam até nós. Consulte a [política de privacidade da Stripe]({stripe-policy}).

Guardamos o identificador de cliente da Stripe, o montante, a moeda, a data e o estado de cada pagamento, bem como se está ativo um apoio mensal, para que o seu distintivo de apoiante e o seu cargo no Discord acompanhem essa situação. Os registos contabilísticos são conservados durante o período exigido pela lei francesa.

Os apoiantes aparecem no quadro público de apoiantes com o seu nome de jogador e o total. Pode escolher ocultar-se desse quadro nas suas definições.

## Cookies e armazenamento local

{name} armazena alguns dados no seu navegador:

- **Essenciais:** o cookie de sessão e cookies de curta duração que protegem o início de sessão e as ligações de contas, sem os quais essas funcionalidades não podem funcionar.
- **Preferências:** a sua região, idioma, métrica de classificação, opções de apresentação e pesquisas recentes, guardados para que o site abra como o deixou.
- **Medição de audiência:** o Umami, que contabiliza as visitas sem qualquer cookie e sem o identificar.
- **Analítica:** o Google Analytics 4, que define cookies e é **carregado apenas se o aceitar** no aviso de cookies.

Pode alterar a sua escolha a qualquer momento através de “Gerir cookies”, no fundo de todas as páginas.

## Quem mais o trata

Não vendemos os seus dados e não existem anúncios. Estes fornecedores tratam parte dos dados por nós, cada um ao abrigo da sua própria política:

- **netcup** (Alemanha): alojamento do site, da base de dados e da API.
- **Cloudflare**: distribuição e proteção do site, que vê todos os pedidos. [Política]({cloudflare-policy})
- **Wargaming**: início de sessão e dados do jogo. [Política]({wargaming-policy})
- **Stripe**: pagamentos. [Política]({stripe-policy})
- **CheaperInference**: respostas do assistente de IA, encaminhadas para a empresa que opera o modelo escolhido. [Política]({cheaperinference-policy})
- **Discord**: moderação de avaliações e vídeos, feedback, cargo de apoiante e registo privado das conversas com o assistente. [Política]({discord-policy})
- **Twitch**: estado em direto dos canais associados. [Política]({twitch-policy})
- **Umami** (alojado na UE): medição de audiência. [Política]({umami-policy})
- **Google**: Google Analytics 4, apenas com o seu consentimento. [Política]({google-policy})

Alguns destes fornecedores estão sediados nos Estados Unidos. As transferências para esse país baseiam-se nas garantias previstas no RGPD, como o EU-US Data Privacy Framework ou as cláusulas contratuais-tipo da Comissão Europeia.

## Durante quanto tempo o conservamos

- **Dados de World of Tanks:** como parte do histórico de estatísticas, enquanto o site os publicar.
- **Conta e ligações:** até nos pedir para eliminar a sua conta.
- **Sessões:** até terminar sessão ou a sessão expirar.
- **Registos de pagamentos:** durante o período exigido pela legislação contabilística francesa.
- **Classificações, avaliações e vídeos:** enquanto forem publicados ou até os retirar.
- **Conversas com o assistente:** até as eliminar ou eliminar a sua conta. As respetivas cópias no nosso canal privado do Discord são eliminadas mediante pedido. **Registos de utilização e crédito:** enquanto a sua conta existir.
- **Registos do servidor:** no máximo durante alguns dias.

## Os seus direitos

Ao abrigo do RGPD, pode pedir acesso aos dados que temos sobre si, a sua retificação, eliminação ou limitação do tratamento, opor-se ao respetivo tratamento e recebê-los num formato portátil. Quando o tratamento se basear no seu consentimento, pode retirá-lo a qualquer momento.

Escreva para [{email}](mailto:{email}) a partir de um endereço para o qual possamos responder e indique a conta a que diz respeito. Responderemos no prazo de um mês.

Teremos todo o gosto em esclarecer diretamente qualquer questão sobre os seus dados. Tem também o direito de contactar a autoridade francesa de proteção de dados, a [CNIL]({cnil}).

## Alterações

Esta política muda quando o site muda. A data no topo da página indica quando foi alterada pela última vez.
