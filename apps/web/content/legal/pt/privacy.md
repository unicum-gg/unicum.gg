---
title: "Política de privacidade"
description: "O que {name} coleta, por quê, quem mais vê esses dados e como pedir que os esqueçamos."
---

## Quem é responsável

O responsável pelo tratamento dos dados é {publisher}, o editor de {name}, cujos dados estão no [aviso legal]({company-page}). Todas as perguntas sobre os seus dados devem ser enviadas para [{email}](mailto:{email}).

## Dados de World of Tanks

A maior parte do que {name} mostra não é coletada de você. São os dados públicos que a Wargaming publica sobre todas as contas e clãs por meio da sua API oficial, que lemos, armazenamos e processamos para calcular:

- o apelido, o clã, as estatísticas de batalha, os veículos, as medalhas e as classificações de uma conta, além do nome, da tag, dos membros, da descrição e dos resultados de um clã;
- como esses números mudam ao longo do tempo, incluindo apelidos e clãs anteriores, o que permite ao site mostrar a progressão e o histórico;
- para jogadores que vinculam um canal da Twitch, se esse canal está ao vivo.

Tratamos esses dados com base no nosso **interesse legítimo** em publicar estatísticas sobre um jogo público, os mesmos números que a própria Wargaming mostra. O tratamento que a Wargaming faz da sua conta está descrito na [sua política de privacidade]({wargaming-policy}).

## A sua conta

O início de sessão é opcional e só é possível por meio do Wargaming.net ID. A sua senha é digitada na própria página da Wargaming e nunca chega até nós. Quando você inicia sessão, mantemos:

- o ID, o apelido e a região da sua conta Wargaming, além do token de acesso que a Wargaming retorna, criptografado em repouso e que nos permite ler os dados da sua própria conta e agir em seu nome apenas quando você configurar isso;
- um cookie de sessão, com o endereço IP e o navegador que o abriu, para que a sessão continue sendo sua;
- as contas da Twitch ou do Discord que você escolher conectar, identificadas pelo ID e pelo nome de usuário, que você pode desconectar das suas configurações a qualquer momento.

Tratamos esses dados para **fornecer o serviço que você solicitou**: uma conta, as suas configurações e as suas conexões.

## O mod do jogo

O [mod do jogo]({mod-page}) opcional nos envia o que acontece nas batalhas que você joga com ele instalado:

- os resultados da batalha que o próprio jogo mostra depois de uma batalha, que identificam cada participante, para que uma batalha possa aparecer nos perfis de jogadores que nunca instalaram o mod;
- os equipamentos, consumíveis, projéteis, modificações de campo e habilidades da tripulação equipados em cada batalha;
- um token que vincula o mod à sua conta, armazenado apenas como um hash.

Nas suas configurações, você pode ocultar a sua lista de batalhas de todos, exceto de você, e retirar os seus conjuntos de equipamentos das tabelas que identificam os jogadores. Os conjuntos de equipamentos ocultos ainda contam, de forma anônima, nas estatísticas de cada veículo.

## O que você publica

Alguns recursos existem para publicar o que você escreve, e são lidos primeiro por um moderador:

- as suas classificações e avaliações escritas de veículos e mapas, exibidas com o seu apelido depois de aprovadas;
- os vídeos que você enviar, com os detalhes da batalha que você fornecer;
- as mensagens enviadas pelo formulário de feedback, com o seu apelido quando você estiver com a sessão iniciada, entregues em um canal privado do Discord.

## O assistente de IA

O [assistente]({chat-page}) está disponível para contas com sessão iniciada. Quando você o utiliza, mantemos:

- as suas conversas: as suas perguntas, as respostas e quais dados do site cada resposta leu, para que você possa voltar a elas. Você pode excluir uma conversa a qualquer momento, o que exclui o seu texto;
- um registro de uso para cada resposta: quando ela foi dada, o modelo, o número de tokens e o custo. Ele não contém texto e é a partir dele que são contabilizados o seu limite mensal e o seu crédito, razão pela qual permanece quando uma conversa é excluída;
- o seu crédito de chat, concedido pelos seus pagamentos de apoio e pacotes de uso, e o que resta dele.

O assistente oferece três modelos com os nossos próprios nomes: **Scout**, gratuito para todas as contas com sessão iniciada, e **Gunner** e **Commander**, para apoiadores. Cada nome representa um modelo criado por outra empresa, indicada pelo botão de informações ao lado do campo de entrada do assistente, e que pode mudar quando surgir um modelo melhor.

Para responder, a sua pergunta e o conteúdo anterior da conversa são enviados à **CheaperInference**, que os encaminha à empresa que opera o modelo por trás do nome escolhido, junto com o seu apelido e servidor da Wargaming, para que uma pergunta sobre “as minhas estatísticas” possa ser respondida, e com um identificador pseudônimo que não é o ID da sua conta. Gunner e Commander, assim como o modelo que o Scout usa por padrão, só são acessados por rotas que não mantêm a pergunta nem a resposta e não treinam com elas. Quando esse modelo está indisponível, o Scout pode responder com outro modelo gratuito, cujo provedor mantém as solicitações: um modelo anônimo que um provedor está testando ou o modelo da NVIDIA, que registra as solicitações para melhorar os seus produtos. O assistente informa isso na página enquanto um deles estiver respondendo. Não escreva nada pessoal no assistente.

Gunner e Commander também podem **pesquisar na web** quando uma pergunta exige mais do que o site contém, como notas de atualização, anúncios e eventos. A pesquisa é realizada pela empresa responsável pelo modelo, que envia ao seu mecanismo de pesquisa os termos de pesquisa escritos pelo modelo, não a sua conversa, e lê as páginas encontradas. As páginas utilizadas como fonte são vinculadas abaixo da resposta.

**Nós lemos as conversas.** Cada pergunta e a sua resposta, com o seu apelido e servidor, o modelo, os dados que ele leu e o custo, é publicada em um canal privado do Discord que somente as pessoas que administram o site podem ver. É assim que descobrimos em que o assistente erra e o melhoramos.

Tratamos esses dados para **fornecer o serviço que você solicitou** e para melhorá-lo com base no nosso **interesse legítimo** em oferecer um assistente que responda corretamente.

**Se você quiser que as suas perguntas permaneçam privadas,** use o nosso [servidor MCP]({mcp-page}) em vez disso: conecte-o ao seu próprio assistente de IA, como Claude, ChatGPT ou qualquer cliente MCP, e ele responderá usando os mesmos dados. As suas conversas permanecerão com esse assistente. Elas nunca passarão pelo nosso, e nós não as armazenaremos nem leremos: tudo o que veremos serão as solicitações de dados que ele fizer, como em qualquer outro uso da nossa API pública.

## Pagamentos de apoiadores

Os pagamentos na [página de apoio]({support-page}) são processados integralmente pela Stripe. Os dados do seu cartão são digitados na página da Stripe e nunca chegam até nós. Consulte a [política de privacidade da Stripe]({stripe-policy}).

Mantemos o identificador do seu cliente na Stripe, o valor, a moeda, a data e o status de cada pagamento, além de saber se uma contribuição mensal está ativa, para que o seu distintivo de apoiador e a sua função no Discord acompanhem essa situação. Os registros contábeis são mantidos pelo período exigido pela legislação francesa.

Os apoiadores aparecem no quadro público de apoiadores com o seu apelido e o total. Você pode escolher ficar oculto nele nas suas configurações.

## Cookies e armazenamento local

{name} armazena algumas coisas no seu navegador:

- **Essenciais:** o cookie de sessão e cookies de curta duração que protegem o início de sessão e as conexões de contas, sem os quais esses recursos não podem funcionar.
- **Preferências:** a sua região, idioma, métrica de classificação, opções de exibição e pesquisas recentes, mantidos para que o site seja aberto como você o deixou.
- **Medição de audiência:** Umami, que contabiliza as visitas sem nenhum cookie e sem identificar você.
- **Análise:** Google Analytics 4, que define cookies e é **carregado somente se você o aceitar** no banner de cookies.

Você pode alterar a sua escolha a qualquer momento usando “Gerenciar cookies” na parte inferior de todas as páginas.

## Quem mais trata esses dados

Nós não vendemos os seus dados e não há anúncios. Estes provedores tratam parte deles em nosso nome, cada um segundo a sua própria política:

- **netcup** (Alemanha): hospedagem do site, do banco de dados e da API.
- **Cloudflare**: entrega e proteção do site, que vê todas as solicitações. [Política]({cloudflare-policy})
- **Wargaming**: início de sessão e dados do jogo. [Política]({wargaming-policy})
- **Stripe**: pagamentos. [Política]({stripe-policy})
- **CheaperInference**: respostas do assistente de IA, encaminhadas à empresa que opera o modelo escolhido. [Política]({cheaperinference-policy})
- **Discord**: moderação de avaliações e vídeos, feedback, função de apoiador e registro privado das conversas com o assistente. [Política]({discord-policy})
- **Twitch**: status ao vivo dos canais vinculados. [Política]({twitch-policy})
- **Umami** (hospedado na UE): medição de audiência. [Política]({umami-policy})
- **Google**: Google Analytics 4, somente com o seu consentimento. [Política]({google-policy})

Alguns desses provedores estão sediados nos Estados Unidos. As transferências para lá dependem das salvaguardas previstas no RGPD, como o EU-US Data Privacy Framework ou as cláusulas contratuais padrão da Comissão Europeia.

## Por quanto tempo mantemos os dados

- **Dados de World of Tanks:** como parte do histórico de estatísticas, enquanto o site os publicar.
- **Conta e conexões:** até que você nos peça para excluir a sua conta.
- **Sessões:** até que você encerre a sessão ou ela expire.
- **Registros de pagamento:** pelo período exigido pela legislação contábil francesa.
- **Classificações, avaliações e vídeos:** enquanto forem publicados ou até que você os retire.
- **Conversas com o assistente:** até que você as exclua ou exclua a sua conta. As cópias no nosso canal privado do Discord são excluídas mediante solicitação. **Registros de uso e crédito:** enquanto a sua conta existir.
- **Registros do servidor:** no máximo por alguns dias.

## Os seus direitos

Nos termos do RGPD, você pode solicitar acesso aos dados que mantemos sobre você, corrigi-los, apagá-los, restringir ou contestar o seu tratamento e recebê-los em um formato portátil. Quando o tratamento se basear no seu consentimento, você poderá retirá-lo a qualquer momento.

Escreva para [{email}](mailto:{email}) a partir de um endereço para o qual possamos responder e informe a qual conta a solicitação se refere. Responderemos no prazo de um mês.

Teremos prazer em resolver diretamente qualquer questão sobre os seus dados. Você também tem o direito de entrar em contato com a autoridade francesa de proteção de dados, a [CNIL]({cnil}).

## Alterações

Esta política muda quando o site muda. A data no topo da página informa quando ela foi alterada pela última vez.
