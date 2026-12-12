import type { Metadata } from "next";
import { Suspense } from "react";
import { ChatView } from "@/components/chat/chat-view";
import { GuestChat } from "@/components/chat/guest-chat";
import { withDictionaries } from "@/components/dictionaries";
import APP from "@/constants/app";
import ROUTES from "@/constants/routes";
import { constructMetadata } from "@/lib/metadata";
import { getTranslation } from "@/lib/translations.server";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const { t } = await getTranslation("app/chat/page", locale);
  return constructMetadata({
    locale,
    title: t("title", { name: APP.NAME }),
    description: t("description", { name: APP.NAME }),
    ogTitle: t("title", { name: APP.NAME }),
    ogSubtitle: t("og-subtitle"),
    canonical: ROUTES.CHAT,
    // Everything on it belongs to the signed-in reader; signed out it is a
    // login prompt. Neither is a page worth indexing.
    noIndex: true,
  });
}

async function Page({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const { t } = await getTranslation("app/chat/page", locale);
  return (
    // No frame and no visible title: the chat is the page, and its welcome
    // says what it is. The heading stays for whoever reads the outline.
    <div className="mx-auto flex w-full max-w-7xl flex-1 flex-col">
      <h1 className="sr-only">{t("heading", { name: APP.NAME })}</h1>
      {/* The view reads the open conversation from `?c=`, which a static
          page only learns in the browser. */}
      {/* The fallback is the welcome itself, so the static HTML is the page a
          reader will use rather than a placeholder for it. */}
      <Suspense fallback={<GuestChat waiting />}>
        <ChatView />
      </Suspense>
    </div>
  );
}

// One static shell for every conversation: the content is the reader's and is
// fetched in the browser, so nothing here varies per request.
export const dynamic = "force-static";

export default withDictionaries("[locale]/(site)/chat", Page);
