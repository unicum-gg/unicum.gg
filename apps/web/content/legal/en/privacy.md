---
title: Privacy policy
description: What {name} collects, why, who else sees it, and how to make us forget it.
---

## Who is responsible

The data controller is {publisher}, the publisher of {name}, whose details are on the [legal notice]({company-page}). Every question about your data goes to [{email}](mailto:{email}).

## World of Tanks data

Most of what {name} shows is not collected from you. It is the public data Wargaming publishes about every account and clan through its official API, which we read, store and compute over:

- an account’s nickname, clan, battle statistics, vehicles, medals and ratings, and a clan’s name, tag, members, description and results;
- how those figures change over time, including past nicknames and past clans, which is what lets the site draw progression and history;
- for players who link a Twitch channel, whether that channel is live.

We process it on the basis of our **legitimate interest** in publishing statistics about a public game, the same figures Wargaming itself shows. Wargaming’s own handling of your account is described in [its privacy policy]({wargaming-policy}).

When a Wargaming account is deleted, we erase it here too. We check every account we hold against Wargaming’s API, continuously, and we act on the deletion requests Wargaming forwards to its API developers. Erasing an account removes its statistics, history, rankings and vehicles, and detaches it from the battles, clans and tournaments it took part in, which keep their results without naming it. Copies in our backups disappear as the backups are rotated out.

## Your account

Signing in is optional, and only possible through Wargaming.net ID. Your password is typed on Wargaming’s own page and never reaches us. When you sign in, we keep:

- your Wargaming account ID, nickname and region, and the access token Wargaming returns, which is encrypted at rest and lets us read your own account data and act for you only where you set that up;
- a session cookie, with the IP address and browser that opened it, so the session stays yours;
- the Twitch or Discord accounts you choose to connect, identified by their ID and username, which you can disconnect from your settings at any time.

We process this to **provide the service you asked for**: an account, its settings and its connections.

## The game mod

The optional [game mod]({mod-page}) sends us what happens in the battles you play with it installed:

- the battle results the game itself shows after a battle, which name every participant, so a battle can appear on the profiles of players who never installed the mod;
- the equipment, consumables, shells, field modifications and crew skills fitted for each battle;
- a token linking the mod to your account, stored only as a hash.

From your settings you can hide your battle list from everyone but you, and take your loadouts off the tables that name players. Hidden loadouts still count, anonymously, in each vehicle’s figures.

## What you publish

Some features exist to publish what you write, and are read by a moderator first:

- your ratings and written reviews of vehicles and maps, shown with your nickname once approved;
- the videos you submit, with the battle details you give;
- messages sent through the feedback form, with your nickname when you are signed in, delivered to a private Discord channel.

## The AI assistant

The [assistant]({chat-page}) is available to signed-in accounts. When you use it, we keep:

- your conversations: your questions, the answers, and which of the site’s data each answer read, so you can come back to them. You can delete a conversation at any time, which deletes its text;
- a usage record for each answer: when it was given, the model, the number of tokens and what it cost. It holds no text, and it is what your monthly allowance and your credit are counted from, which is why it stays when a conversation is deleted;
- your chat credit, granted by your support payments and usage packs, and what is left of it.

The assistant offers three models under our own names: **Scout**, free for every signed-in account, and **Gunner** and **Commander** for supporters. Each name stands for a model made by another company, which the information button beside the assistant’s input names, and which can change when a better one comes out.

To answer, your question and the conversation so far are sent to **CheaperInference**, which forwards them to the company running the model behind the name you picked, together with your Wargaming nickname and server so that a question about “my stats” can be answered, and a pseudonymous identifier that is not your account ID. Gunner and Commander, and the model Scout uses by default, are reached only through routes that keep neither the question nor the answer and do not train on them. When that model is unavailable, Scout may answer with another free model instead, whose provider keeps the requests: an anonymous model a provider is testing, or NVIDIA’s, which logs them to improve its products. The assistant says so on the page while one of them is answering. Do not write anything personal in the assistant.

Gunner and Commander can also **search the web** when a question needs more than the site holds (patch notes, announcements, events). The search is run by the company behind the model, which sends the search terms the model writes, not your conversation, to its search engine, and reads the pages it finds; the pages it relied on are linked under the answer.

**We read the conversations.** Each question and its answer, with your nickname and server, the model, the data it read and what it cost, is posted to a private Discord channel that only the people running the site can see. That is how we find what the assistant gets wrong and improve it.

We process this to **provide the service you asked for**, and to improve it on the basis of our **legitimate interest** in an assistant that answers correctly.

**If you want your questions to stay private,** use our [MCP server]({mcp-page}) instead: connect it to your own AI assistant (Claude, ChatGPT, or any MCP client) and it answers from the same data. Your conversations then stay with that assistant. They never pass through ours, and we neither store nor read them: all we see are the data requests it makes, like any other use of our public API.

## Supporter payments

Payments on the [support page]({support-page}) are handled entirely by Stripe. Your card details are typed on Stripe’s page and never reach us. See [Stripe’s privacy policy]({stripe-policy}).

We keep your Stripe customer identifier, the amount, currency, date and status of each payment, and whether a monthly pledge is active, so your supporter badge and Discord role follow it. Accounting records are kept for the period French law requires.

Supporters appear on the public supporters board with their nickname and total. You can choose to be hidden from it in your settings.

## Cookies and local storage

{name} stores a few things in your browser:

- **Essential:** the session cookie, and short-lived cookies that protect sign-in and account connections, without which those features cannot work.
- **Preferences:** your region, language, rating metric, display choices and recent searches, kept so the site opens the way you left it.
- **Audience measurement:** Umami, which counts visits without any cookie and without identifying you.
- **Analytics:** Google Analytics 4, which sets cookies and is **only loaded if you accept it** in the cookie banner.

You can change your choice at any time with “Manage cookies” at the bottom of every page.

## Who else handles it

We do not sell your data, and there are no ads. These providers handle part of it for us, each under its own policy:

- **netcup** (Germany): hosting of the site, the database and the API.
- **Cloudflare**: delivery and protection of the site, which sees every request. [Policy]({cloudflare-policy})
- **Wargaming**: sign-in and game data. [Policy]({wargaming-policy})
- **Stripe**: payments. [Policy]({stripe-policy})
- **CheaperInference**: the AI assistant’s answers, routed to the company running the chosen model. [Policy]({cheaperinference-policy})
- **Discord**: moderation of reviews and videos, feedback, the supporter role, and the private log of assistant conversations. [Policy]({discord-policy})
- **Twitch**: live status of linked channels. [Policy]({twitch-policy})
- **Umami** (EU-hosted): audience measurement. [Policy]({umami-policy})
- **Google**: Google Analytics 4, only with your consent. [Policy]({google-policy})

Some of these providers are based in the United States. Transfers there rely on the safeguards the GDPR provides for, such as the EU-US Data Privacy Framework or the European Commission’s standard contractual clauses.

## How long we keep it

- **World of Tanks data:** as part of the statistics history, for as long as the site publishes it, and until the account is deleted at Wargaming.
- **Account and connections:** until you ask us to delete your account.
- **Sessions:** until you sign out or the session expires.
- **Payment records:** for the period French accounting law requires.
- **Ratings, reviews and videos:** as long as they are published, or until you withdraw them.
- **Assistant conversations:** until you delete them or your account. Their copies in our private Discord channel are deleted on request. **Usage records and credit:** while your account exists.
- **Server logs:** a few days at most.

## Your rights

Under the GDPR you can ask to access the data we hold about you, to correct it, to erase it, to restrict or object to its processing, and to receive it in a portable format. Where processing relies on your consent, you can withdraw it at any time.

To take your profile off {name}, you do not need to write: once signed in, open Settings, then Privacy, and remove it yourself. It is erased at once, your World of Tanks account is not affected, and you can show it again at any time, with its history starting afresh.

Write to [{email}](mailto:{email}) from an address we can reply to, and tell us which account it concerns. We answer within one month.

We are glad to sort out any question about your data directly. You also have the right to contact the French data protection authority, the [CNIL]({cnil}).

## Changes

This policy changes when the site does. The date at the top of the page says when it last did.
