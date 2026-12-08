import UMAMI from "@/constants/umami";

/**
 * How many pageviews a session has to reach before any of them is sent. Two:
 * the first is held, the second releases both.
 */
const PAGES_TO_QUALIFY = 2;

/**
 * The one prefix no pageview is ever reported for.
 *
 * Wargaming redirects a player onto `/connect/start` with their access token
 * in the query, so the address of that page IS a credential for as long as
 * the token lives. Reporting it would copy that token to an analytics vendor
 * for nothing: these pages are read once, inside a game client, by someone
 * who is in the middle of a sign-in rather than reading the site.
 *
 * Cancelled rather than scrubbed. A rule that strips a parameter has to know
 * every parameter worth stripping, and the next one added to these pages
 * would be reported until somebody noticed.
 */
const ANALYTICS_BLIND = "/connect/";

/**
 * Holds a session's first pageview until it turns a second page, so the plan's
 * event budget is spent on readers rather than on the automation fleet.
 *
 * WHY THIS REPLACED COUNTING EVERYTHING. Umami Cloud bills EVENTS, the Hobby
 * plan includes 100,000 a month, and this site sends them for a population
 * that is almost entirely automated. November ran out on the 3rd (21,204
 * pageviews that day) and collected NOTHING from the 5th to the 30th, which is
 * the part that matters: an exhausted quota is not an overcharge, it is 26 days
 * of a dashboard that cannot answer anything. December was at 57.7% of the
 * month on its second day.
 *
 * WHY THE SECOND PAGE IS THE TEST. Measured on 2026-12-02 over 24 hours: 6,669
 * pageviews across 5,304 visits, so 1.26 pages a visit, and 1.07 on the slice
 * the headless probes tag. Readers run 2.4 to 7.2. The fleet also arrives one
 * URL at a time, each in a fresh document, so a counter living in the page
 * never reaches two for it even across a hundred of its hits, while a reader
 * following a link inside the site reaches it on their first click, the
 * tracker reporting SPA navigations into the same document.
 *
 * WHAT IT COSTS, said plainly. A reader who lands on one page, reads it and
 * leaves is not counted at all. That is a real loss and it falls hardest on
 * arrivals from search, so the dashboard's visitor count now means "people who
 * turned at least one page" and nothing wider. It is the right trade only
 * because the alternative measured worse: a quota spent in three days leaves
 * every reader uncounted for the rest of the month, single-page or not.
 *
 * WHY NOT A TIMER INSTEAD, which would keep those readers. A dwell threshold
 * assumes the fleet leaves, and nothing here measures that: a pooled headless
 * browser can hold a tab open for minutes at no cost, and a timer that it
 * outlasts leaks the whole quota again with no way to tell from the dashboard
 * which half of the trade failed. The page count is the one discriminator this
 * site has actually measured, twice. A timer can be added later, against the
 * numbers this gate produces, which is the order the engagement event should
 * have been built in.
 *
 * WHAT THIS REPLACED. An `engaged` custom event reported the first gesture of
 * each page, to find out whether a real gesture separated readers from the
 * fleet. It answered, and the answer is no: over the same 24 hours it sent
 * 10,420 events carrying two properties each, so 31,260 of the month's 100,000
 * units in a single day, and 91% of them were the fleet's own `wheel` and
 * `scroll`. `wheel` had been 0 when the event shipped on 2026-10-27 and is now
 * 5,169, the largest signal of either class, so the fleet scrolls with the
 * wheel and a gate built on a deliberate gesture would have passed it through.
 * The instrumentation cost four times what it measured and the measurement
 * retired the idea it was built for, which is a success for the question and a
 * reason to delete the code.
 *
 * ORDER IS PRESERVED RATHER THAN APPROXIMATED. On the second pageview the hook
 * returns the HELD first one, so the send already in flight carries the entry
 * page with its own url and referrer, and the current page is re-sent on the
 * next tick through `umami.track`. Releasing them the other way round would
 * have made every qualified session look as though it started on its second
 * page, which is the kind of wrong that reads as data.
 *
 * It composes over whatever hook is already installed rather than replacing
 * it: `bot-signals` owns the same global and cancels the payloads carrying a
 * headless signal, so this runs after it and a cancelled payload is never
 * held, never counted and never released. The two files stay one subject each.
 *
 * A REFERRER OPENS IT ON THE FIRST PAGE, which is what keeps the cost above
 * from falling on the readers who matter most. Of 3,333 sessions measured over
 * the 24 hours to 2026-12-02, eighteen carried a referrer of any kind: bing 4,
 * api.worldoftanks.eu 3, google 3, yandex 3, cn.bing 2, sogou 1, yandex.com.tr
 * 1, duckduckgo 1. The fleet sends none at all, on any of its hits, so the
 * signal costs about eighteen events a day against a budget of 3,333 and buys
 * back every arrival from search, Discord or a link, counted on the page they
 * actually landed on.
 *
 * ONLY AN EXTERNAL ONE, and that restriction is not caution, it is a measured
 * failure. A referrer from our own origin qualified too in the first version,
 * on the reasoning that it means a full page load from one of our own pages
 * and therefore a reader who already turned one. Tested against production on
 * 2026-12-02 while the Cloudflare challenge was on, the referrer came back as
 * `https://unicum.gg/<the same path>?__cf_chl_tk=...`: the challenge
 * interstitial sends the visitor to the page it is protecting, so EVERY load
 * carries a self-referrer for as long as the challenge is up, and the gate
 * would have opened for the whole fleet during exactly the hours it runs. The
 * origin test drops that case with the rest of the self-referrals, and what
 * it gives up is the reader doing a full page load inside the site, who is
 * rare here because navigation is client-side.
 *
 * The day the fleet starts sending an external referrer this leaks, and the
 * way to see that is the referrer table, which is short enough to read at a
 * glance.
 *
 * `QUALIFY_GLOBAL` is the manual way in, for a reader neither test catches:
 * the feedback widget calls it when its panel opens, which is a gesture no
 * crawler makes, and the pageview it releases is what gives that submission a
 * session to link to.
 *
 * Written as a string and inlined for the reason the two scripts beside it
 * are: the tracker is deferred but reads the global as soon as it runs.
 */
export const PAGEVIEW_GATE_SCRIPT = `(function(){
var W=window;
if(W.${UMAMI.QUALIFY_GLOBAL})return;
var prev=W.${UMAMI.BEFORE_SEND_GLOBAL};
var held=null,seen=0,open=false;
try{var R=document.referrer||"";if(R&&R.indexOf(location.origin)!==0)open=true}catch(e){}
function later(p){try{setTimeout(function(){try{if(W.umami&&W.umami.track)W.umami.track(p)}catch(e){}},0)}catch(e){}}
function qualify(){
if(open)return;
open=true;
var p=held;held=null;
if(p)later(p);
}
W.${UMAMI.QUALIFY_GLOBAL}=qualify;
W.${UMAMI.BEFORE_SEND_GLOBAL}=function(type,payload){
var p=payload;
try{if(prev)p=prev(type,payload)}catch(e){}
if(!p)return null;
try{if(String(p.url||"").indexOf("${ANALYTICS_BLIND}")===0)return null}catch(e){}
if(open)return p;
try{
if(type!=="event")return p;
if(p.name){qualify();return p}
seen++;
if(seen<${PAGES_TO_QUALIFY}){held=p;return null}
open=true;
var first=held;held=null;
if(first){later(p);return first}
}catch(e){}
return p;
};
})();`;
