---
title: "Política de privacidad"
description: "Qué recopila {name}, por qué, quién más lo ve y cómo hacer que lo olvidemos."
---

## Quién es responsable

El responsable del tratamiento es {publisher}, el editor de {name}, cuyos datos figuran en el [aviso legal]({company-page}). Todas las preguntas sobre tus datos deben dirigirse a [{email}](mailto:{email}).

## Datos de World of Tanks

La mayor parte de lo que muestra {name} no se recopila de ti. Son los datos públicos que Wargaming publica sobre cada cuenta y clan a través de su API oficial, que leemos, almacenamos y procesamos:

- el apodo, clan, estadísticas de batalla, vehículos, medallas y clasificaciones de una cuenta, y el nombre, etiqueta, miembros, descripción y resultados de un clan;
- cómo cambian esas cifras con el tiempo, incluidos los apodos y clanes anteriores, lo que permite al sitio mostrar la progresión y el historial;
- para los jugadores que vinculan un canal de Twitch, si ese canal está emitiendo en directo.

Tratamos estos datos sobre la base de nuestro **interés legítimo** en publicar estadísticas sobre un juego público, las mismas cifras que muestra la propia Wargaming. El tratamiento que Wargaming hace de tu cuenta se describe en [su política de privacidad]({wargaming-policy}).

## Tu cuenta

Iniciar sesión es opcional y solo es posible mediante Wargaming.net ID. Tu contraseña se introduce en la propia página de Wargaming y nunca llega a nosotros. Cuando inicias sesión, conservamos:

- el ID, el apodo y la región de tu cuenta de Wargaming, así como el token de acceso que devuelve Wargaming, cifrado en reposo y que nos permite leer los datos de tu propia cuenta y actuar en tu nombre únicamente cuando así lo hayas configurado;
- una cookie de sesión, junto con la dirección IP y el navegador que la abrió, para que la sesión siga siendo tuya;
- las cuentas de Twitch o Discord que elijas conectar, identificadas por su ID y nombre de usuario, que puedes desconectar de tus ajustes en cualquier momento.

Tratamos estos datos para **prestarte el servicio que has solicitado**: una cuenta, sus ajustes y sus conexiones.

## El mod del juego

El [mod del juego]({mod-page}) opcional nos envía lo que ocurre en las batallas que juegas con él instalado:

- los resultados de batalla que muestra el propio juego después de una batalla, en los que se nombra a cada participante, para que una batalla pueda aparecer en los perfiles de jugadores que nunca instalaron el mod;
- el equipamiento, los consumibles, los proyectiles, las modificaciones de campo y las habilidades de la tripulación equipados en cada batalla;
- un token que vincula el mod con tu cuenta, almacenado únicamente como hash.

Desde tus ajustes puedes ocultar tu lista de batallas a todos salvo a ti y retirar tus configuraciones de las tablas que nombran a los jugadores. Las configuraciones ocultas siguen contando, de forma anónima, en las cifras de cada vehículo.

## Lo que publicas

Algunas funciones permiten publicar lo que escribes y primero lo lee un moderador:

- tus valoraciones y reseñas escritas sobre vehículos y mapas, que se muestran con tu apodo una vez aprobadas;
- los vídeos que envías, con los detalles de la batalla que proporciones;
- los mensajes enviados a través del formulario de comentarios, con tu apodo cuando has iniciado sesión, entregados a un canal privado de Discord.

## El asistente de IA

El [asistente]({chat-page}) está disponible para las cuentas que han iniciado sesión. Cuando lo utilizas, conservamos:

- tus conversaciones: tus preguntas, las respuestas y qué datos del sitio leyó cada respuesta, para que puedas volver a ellas. Puedes eliminar una conversación en cualquier momento, lo que borra su texto;
- un registro de uso de cada respuesta: cuándo se proporcionó, el modelo, el número de tokens y su coste. No contiene ningún texto y es a partir de él como se contabilizan tu asignación mensual y tu crédito, por lo que permanece cuando se elimina una conversación;
- tu crédito de chat, concedido por tus pagos de apoyo y paquetes de uso, y lo que queda de él.

El asistente ofrece tres modelos con nuestros propios nombres: **Scout**, gratuito para todas las cuentas que han iniciado sesión, y **Gunner** y **Commander** para quienes nos apoyan. Cada nombre representa un modelo creado por otra empresa, que se identifica en el botón de información situado junto al campo de entrada del asistente, y que puede cambiar cuando aparece uno mejor.

Para responder, tu pregunta y la conversación hasta ese momento se envían a **CheaperInference**, que las reenvía a la empresa que ejecuta el modelo asociado al nombre que has elegido, junto con tu apodo de Wargaming y servidor para que pueda responder a una pregunta sobre “mis estadísticas”, y un identificador seudónimo que no es el ID de tu cuenta. Gunner y Commander, así como el modelo que Scout utiliza de forma predeterminada, solo se alcanzan mediante rutas que no conservan ni la pregunta ni la respuesta y no las utilizan para entrenar. Cuando ese modelo no está disponible, Scout puede responder con un modelo gratuito de NVIDIA: NVIDIA registra esas solicitudes para mejorar sus productos, y el asistente lo indica en la página mientras sea el modelo que responde. No escribas información personal en el asistente.

Gunner y Commander también pueden **buscar en la web** cuando una pregunta requiere más de lo que contiene el sitio, como notas de parche, anuncios o eventos. La búsqueda la realiza la empresa que está detrás del modelo, que envía al buscador los términos escritos por el modelo, no tu conversación, y lee las páginas que encuentra; las páginas en las que se basó están enlazadas debajo de la respuesta.

**Leemos las conversaciones.** Cada pregunta y su respuesta, junto con tu apodo y servidor, el modelo, los datos que leyó y su coste, se publica en un canal privado de Discord que solo pueden ver las personas que administran el sitio. Así descubrimos en qué se equivoca el asistente y lo mejoramos.

Tratamos estos datos para **prestarte el servicio que has solicitado** y para mejorarlo sobre la base de nuestro **interés legítimo** en contar con un asistente que responda correctamente.

**Si quieres que tus preguntas permanezcan privadas,** utiliza en su lugar nuestro [servidor MCP]({mcp-page}): conéctalo a tu propio asistente de IA, como Claude, ChatGPT o cualquier cliente MCP, y responderá a partir de los mismos datos. Tus conversaciones permanecerán entonces con ese asistente. Nunca pasarán por el nuestro y no las almacenamos ni leemos: todo lo que vemos son las solicitudes de datos que realiza, como en cualquier otro uso de nuestra API pública.

## Pagos de apoyo

Los pagos realizados en la [página de apoyo]({support-page}) son gestionados íntegramente por Stripe. Los datos de tu tarjeta se introducen en la página de Stripe y nunca llegan a nosotros. Consulta la [política de privacidad de Stripe]({stripe-policy}).

Conservamos el identificador de cliente de Stripe, el importe, la moneda, la fecha y el estado de cada pago, y si hay un apoyo mensual activo, para que tu distintivo de apoyo y tu rol de Discord se actualicen en consecuencia. Los registros contables se conservan durante el periodo que exige la legislación francesa.

Los colaboradores aparecen en el panel público de colaboradores con su apodo y el total. Puedes elegir ocultarte en él desde tus ajustes.

## Cookies y almacenamiento local

{name} almacena algunas cosas en tu navegador:

- **Esenciales:** la cookie de sesión y las cookies de corta duración que protegen el inicio de sesión y las conexiones de cuentas, sin las cuales esas funciones no pueden funcionar.
- **Preferencias:** tu región, idioma, métrica de valoración, opciones de visualización y búsquedas recientes, conservadas para que el sitio se abra como lo dejaste.
- **Medición de audiencia:** Umami, que cuenta las visitas sin ninguna cookie y sin identificarte.
- **Analítica:** Google Analytics 4, que establece cookies y **solo se carga si lo aceptas** en el banner de cookies.

Puedes cambiar tu elección en cualquier momento mediante «Gestionar cookies», en la parte inferior de cada página.

## Quién más lo trata

No vendemos tus datos y no hay anuncios. Estos proveedores tratan parte de ellos en nuestro nombre, cada uno conforme a su propia política:

- **netcup** (Alemania): alojamiento del sitio, la base de datos y la API.
- **Cloudflare**: entrega y protección del sitio, que recibe todas las solicitudes. [Política]({cloudflare-policy})
- **Wargaming**: inicio de sesión y datos del juego. [Política]({wargaming-policy})
- **Stripe**: pagos. [Política]({stripe-policy})
- **CheaperInference**: respuestas del asistente de IA, reenviadas a la empresa que ejecuta el modelo elegido. [Política]({cheaperinference-policy})
- **Discord**: moderación de reseñas y vídeos, comentarios, el rol de colaborador y el registro privado de las conversaciones del asistente. [Política]({discord-policy})
- **Twitch**: estado en directo de los canales vinculados. [Política]({twitch-policy})
- **Umami** (alojado en la UE): medición de audiencia. [Política]({umami-policy})
- **Google**: Google Analytics 4, solo con tu consentimiento. [Política]({google-policy})

Algunos de estos proveedores tienen su sede en Estados Unidos. Las transferencias se basan en las garantías previstas por el RGPD, como el Marco de Privacidad de Datos UE-EE. UU. o las cláusulas contractuales tipo de la Comisión Europea.

## Durante cuánto tiempo lo conservamos

- **Datos de World of Tanks:** como parte del historial de estadísticas, mientras el sitio los publique.
- **Cuenta y conexiones:** hasta que nos pidas que eliminemos tu cuenta.
- **Sesiones:** hasta que cierres sesión o expire la sesión.
- **Registros de pagos:** durante el periodo que exige la legislación contable francesa.
- **Valoraciones, reseñas y vídeos:** mientras estén publicados o hasta que los retires.
- **Conversaciones del asistente:** hasta que las elimines o elimines tu cuenta. Sus copias en nuestro canal privado de Discord se eliminan previa solicitud. **Registros de uso y crédito:** mientras exista tu cuenta.
- **Registros del servidor:** como máximo unos días.

## Tus derechos

En virtud del RGPD, puedes solicitar acceso a los datos que conservamos sobre ti, su rectificación, supresión o limitación del tratamiento, oponerte a su tratamiento y recibirlos en un formato portable. Cuando el tratamiento se base en tu consentimiento, puedes retirarlo en cualquier momento.

Escribe a [{email}](mailto:{email}) desde una dirección a la que podamos responder e indícanos a qué cuenta se refiere. Responderemos en el plazo de un mes.

Nos complace resolver directamente cualquier pregunta sobre tus datos. También tienes derecho a ponerte en contacto con la autoridad francesa de protección de datos, la [CNIL]({cnil}).

## Cambios

Esta política cambia cuando cambia el sitio. La fecha que aparece en la parte superior de la página indica cuándo se modificó por última vez.
