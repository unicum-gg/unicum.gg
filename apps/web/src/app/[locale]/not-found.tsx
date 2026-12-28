import { NotFoundView } from "@/components/not-found-view";

/**
 * The 404 for a URL that matches no route under a locale.
 *
 * **It deliberately renders no chrome, and that is worth 10% of every
 * navigation payload.** It used to wrap the view in `SiteChrome` itself, on the
 * reasoning that the root layout is chrome-less so `/docs` can stand alone.
 * The cost of that was invisible: Next serialises the applicable `not-found`
 * boundary beside the page, so every navigation to every site page carried a
 * SECOND copy of the whole chrome. Measured on a standalone build, 2026-12-28:
 * 22,055 bytes of a 218,911-byte clan payload, a `data-site-frame` tree whose
 * `page-content` holds `NotFoundView` directly, beside the real one of 29,824
 * bytes whose `page-content` holds the parallel router.
 *
 * Nothing is lost, because nothing reaches this boundary: `app/[locale]` holds
 * only the `(site)` group, its layout and this file, so every URL under a
 * locale resolves inside the group, where `(site)/not-found` already answers
 * with the chrome inherited from `(site)/layout`. This stays as the last resort
 * it always was, now without paying for the chrome twice on every page view.
 */
export default function NotFound() {
  return <NotFoundView />;
}
