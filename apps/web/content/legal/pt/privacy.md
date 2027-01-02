---
title: "Política de privacidade"
description: "O que {name} recolhe, porquê, quem mais o vê e como nos pedir para o esquecer."
---

## Quem é responsável

O responsável pelo tratamento é {publisher}, o editor de {name}, cujos dados estão no [aviso legal]({company-page}). Todas as questões sobre os seus dados devem ser enviadas para [{email}](mailto:{email}).

## Dados de World of Tanks

A maior parte do que {name} mostra não é recolhida de si. Trata-se de dados públicos que a Wargaming publica sobre todas as contas e clãs através da sua API oficial, que lemos, armazenamos e processamos:

- o nickname, clã, estatísticas de batalhas, veículos, medalhas e classificações de uma conta, e o nome, etiqueta, membros, descrição e resultados de um clã;
- a forma como esses valores mudam ao longo do tempo, incluindo nicknames e clãs anteriores, o que permite ao site mostrar a progressão e o histórico;
- para os jogadores que associam um canal Twitch, se esse canal está em direto.

Tratamos estes dados com base no nosso **interesse legítimo** em publicar estatísticas sobre um jogo público, os mesmos valores que a própria Wargaming mostra. O tratamento da sua conta pela Wargaming é descrito na [sua política de privacidade]({wargaming-policy}).

Quando uma conta Wargaming é eliminada, eliminamo-la também aqui. Verificamos continuamente todas as contas que mantemos através da API da Wargaming e damos seguimento aos pedidos de eliminação que a Wargaming encaminha para os seus desenvolvedores da API. A eliminação de uma conta remove as suas estatísticas, histórico, classificações e veículos, e desassocia-a das batalhas, clãs e torneios em que participou, que mantêm os seus resultados sem a identificar. As cópias nas nossas cópias de segurança desaparecem à medida que estas são substituídas.

## A sua conta

Iniciar sessão é opcional e só é possível através do Wargaming.net ID. A sua palavra-passe é introduzida na própria página da Wargaming e nunca chega até nós. Quando inicia sessão, mantemos:

- o ID da sua conta Wargaming, o nickname e a região, bem como o token de acesso que a Wargaming devolve, encriptado quando armazenado e que nos permite ler os dados da sua própria conta e agir em seu nome apenas quando o autoriza;
- um cookie de sessão, com o endereço IP e o navegador que o abriu, para que a sessão permaneça sua;
- as contas Twitch ou Discord que escolher associar, identificadas pelo respetivo ID e nome de utilizador, que pode desligar das suas definições a qualquer momento.

Tratamos estes dados para **prestar o serviço que solicitou**: uma conta, as suas definições e as suas ligações.

## O mod do jogo

O [mod do jogo]({mod-page}) opcional envia-nos o que acontece nas batalhas que joga com ele instalado:

- os resultados da batalha que o próprio jogo mostra depois de uma batalha, que identificam todos os participantes, permitindo que uma batalha apareça nos perfis de jogadores que nunca instalaram o mod;
- o equipamento, consumíveis, munições, modificações de campo e competências da tripulação instalados em cada batalha;
- um token que liga o mod à sua conta, armazenado apenas como hash.

Nas suas definições, pode ocultar a sua lista de batalhas de todos menos de si e retirar os seus equipamentos das tabelas que identificam os jogadores. Os equipamentos ocultos continuam a contar, anonimamente, nas estatísticas de cada veículo.

## O que publica

Algumas funcionalidades existem para publicar o que escreve e são primeiro lidas por um moderador:

- as suas classificações e avaliações escritas de veículos e mapas, mostradas com o seu nickname depois de aprovadas;
- os vídeos que envia, com os detalhes da batalha que fornecer;
- as mensagens enviadas através do formulário de feedback, com o seu nickname quando tem sessão iniciada, entregues num canal privado do Discord.

## O assistente de IA

O [assistente]({chat-page}) está disponível para contas com sessão iniciada. Quando o utiliza, mantemos:

- as suas conversas: as suas perguntas, as respostas e quais dos dados do site cada resposta leu, para que possa voltar a elas. Pode eliminar uma conversa a qualquer momento, o que elimina o seu texto;
- um registo de utilização para cada resposta: quando foi dada, o modelo, o número de tokens e o respetivo custo. Não contém texto e é a partir dele que são contabilizados o seu limite mensal e o seu crédito, razão pela qual permanece quando uma conversa é eliminada;
- o seu crédito de chat, concedido pelos seus pagamentos de apoio e pacotes de utilização, e o que dele resta.

O assistente disponibiliza três modelos com os nossos próprios nomes: **Scout**, gratuito para todas as contas com sessão iniciada, e **Gunner** e **Commander**, para apoiantes. Cada nome corresponde a um modelo criado por outra empresa, identificada pelo botão de informação junto ao campo de introdução do assistente, e pode mudar quando surge um modelo melhor.

Para responder, a sua pergunta e a conversa até esse momento são enviadas para **CheaperInference**, que as reencaminha para a empresa que opera o modelo por detrás do nome que escolheu, juntamente com o seu nickname e servidor Wargaming, para que uma pergunta sobre “as minhas estatísticas” possa ser respondida, e com um identificador pseudónimo que não é o ID da sua conta. O Gunner e o Commander, bem como o modelo que o Scout utiliza por predefinição, são acedidos apenas através de rotas que não conservam nem a pergunta nem a resposta e não as utilizam para treinar. Quando esse modelo não está disponível, o Scout pode responder com outro modelo gratuito, cujo fornecedor conserva os pedidos: um modelo anónimo que um fornecedor está a testar ou o da NVIDIA, que os regista para melhorar os seus produtos. O assistente informa-o na página enquanto um deles está a responder. Não escreva nada pessoal no assistente.

O Gunner e o Commander também podem **pesquisar na web** quando uma pergunta exige mais do que aquilo que o site contém (notas de atualização, anúncios, eventos). A pesquisa é realizada pela empresa responsável pelo modelo, que envia ao seu motor de pesquisa os termos de pesquisa escritos pelo modelo, não a sua conversa, e lê as páginas encontradas; as páginas utilizadas são indicadas por ligações sob a resposta.

**Lemos as conversas.** Cada pergunta e a respetiva resposta, com o seu nickname e servidor, o modelo, os dados que leu e o respetivo custo, são publicados num canal privado do Discord a que apenas as pessoas que gerem o site podem aceder. É assim que descobrimos os erros do assistente e o melhoramos.

Tratamos estes dados para **prestar o serviço que solicitou** e para o melhorar com base no nosso **interesse legítimo** num assistente que responda corretamente.

**Se quiser que as suas perguntas permaneçam privadas,** utilize antes o nosso [servidor MCP]({mcp-page}): ligue-o ao seu próprio assistente de IA (Claude, ChatGPT ou qualquer cliente MCP), e ele responderá com base nos mesmos dados. As suas conversas permanecem então com esse assistente. Nunca passam pelo nosso e nós não as armazenamos nem lemos: tudo o que vemos são os pedidos de dados que ele faz, como em qualquer outra utilização da nossa API pública.

## Pagamentos de apoiantes

Os pagamentos na [página de apoio]({support-page}) são processados inteiramente pela Stripe. Os dados do seu cartão são introduzidos na página da Stripe e nunca chegam até nós. Consulte a [política de privacidade da Stripe]({stripe-policy}).

Mantemos o identificador de cliente Stripe, o montante, a moeda, a data e o estado de cada pagamento, bem como a indicação de que está ativa uma contribuição mensal, para que o seu distintivo de apoiante e o cargo no Discord acompanhem essa situação. Os registos contabilísticos são mantidos durante o período exigido pela legislação francesa.

Os apoiantes aparecem no quadro público de apoiantes com o seu nickname e total. Pode escolher ficar oculto nesse quadro nas suas definições.

## Cookies e armazenamento local

{name} armazena algumas coisas no seu navegador:

- **Essenciais:** o cookie de sessão e cookies de curta duração que protegem o início de sessão e as ligações de contas, sem os quais essas funcionalidades não podem funcionar.
- **Preferências:** a sua região, idioma, métrica de classificação, opções de apresentação e pesquisas recentes, mantidos para que o site abra como o deixou.
- **Medição de audiência:** Umami, que contabiliza as visitas sem qualquer cookie e sem o identificar.
- **Análise:** Google Analytics 4, que define cookies e é **carregado apenas se o aceitar** no banner de cookies.

Pode alterar a sua escolha a qualquer momento através de «Gerir cookies», no fundo de todas as páginas.

## Quem mais trata os dados

Não vendemos os seus dados e não existem anúncios. Estes fornecedores tratam parte deles por nossa conta, cada um ao abrigo da sua própria política:

- **netcup** (Alemanha): alojamento do site, da base de dados e da API.
- **Cloudflare**: entrega e proteção do site, vendo todos os pedidos. [Política]({cloudflare-policy})
- **Wargaming**: início de sessão e dados do jogo. [Política]({wargaming-policy})
- **Stripe**: pagamentos. [Política]({stripe-policy})
- **CheaperInference**: respostas do assistente de IA, encaminhadas para a empresa que opera o modelo escolhido. [Política]({cheaperinference-policy})
- **Discord**: moderação de avaliações e vídeos, feedback, cargo de apoiante e registo privado das conversas com o assistente. [Política]({discord-policy})
- **Twitch**: estado em direto dos canais associados. [Política]({twitch-policy})
- **Umami** (alojado na UE): medição de audiência. [Política]({umami-policy})
- **Google**: Google Analytics 4, apenas com o seu consentimento. [Política]({google-policy})

Alguns destes fornecedores estão sediados nos Estados Unidos. As transferências baseiam-se nas garantias previstas no RGPD, como o EU-US Data Privacy Framework ou as cláusulas contratuais-tipo da Comissão Europeia.

## Durante quanto tempo mantemos os dados

- **Dados de World of Tanks:** como parte do histórico de estatísticas, durante o tempo em que o site os publicar e até a conta ser eliminada na Wargaming.
- **Conta e ligações:** até nos pedir para eliminar a sua conta.
- **Sessões:** até terminar sessão ou a sessão expirar.
- **Registos de pagamentos:** durante o período exigido pela legislação contabilística francesa.
- **Classificações, avaliações e vídeos:** enquanto forem publicados ou até os retirar.
- **Conversas com o assistente:** até as eliminar ou eliminar a sua conta. As suas cópias no nosso canal privado do Discord são eliminadas mediante pedido. **Registos de utilização e crédito:** enquanto a sua conta existir.
- **Registos do servidor:** no máximo, alguns dias.

## Os seus direitos

Ao abrigo do RGPD, pode solicitar acesso aos dados que mantemos sobre si, a sua retificação, eliminação ou limitação, ou opor-se ao seu tratamento, bem como recebê-los num formato portátil. Quando o tratamento se basear no seu consentimento, pode retirá-lo a qualquer momento.

Para retirar o seu perfil de {name}, não precisa de escrever: depois de iniciar sessão, abra Settings, depois Privacy, e retire-o pessoalmente. Será eliminado de imediato, a sua conta de World of Tanks não será afetada e poderá voltar a mostrá-lo a qualquer momento, com o histórico a começar de novo.

Escreva para [{email}](mailto:{email}) a partir de um endereço para o qual possamos responder e indique a que conta diz respeito. Responderemos no prazo de um mês.

Teremos todo o gosto em esclarecer diretamente qualquer questão sobre os seus dados. Tem também o direito de contactar a autoridade francesa de proteção de dados, a [CNIL]({cnil}).

## Alterações

Esta política é alterada quando o site muda. A data no topo da página indica quando foi alterada pela última vez.
