import { createFileRoute } from "@tanstack/react-router";
import { useLiveContent } from "@/cms/content";
import type { StoriesContent } from "@/cms/types";
import { cmsPage } from "@/site/PageRoute";
import { AppShell } from "@/site/AppShell";
import Weddings from "@/pages/Weddings";

/**
 * /wedding-stories/: the Wedding Portfolio (Portfolio → Wedding Portfolio). The old wedding page and the Wedding
 * Stories page merged: every couple's album, the wedding films, then Contact us. Each album opens /wedding-stories/<couple>/.
 * Share/SEO tags come from the Wedding Stories content (Dashboard → Website).
 */
const page = cmsPage("wedding-stories", "/wedding-stories/");

export const Route = createFileRoute("/wedding-stories/")({
  loader: page.loader,
  head: page.head,
  component: () => {
    const live = useLiveContent("wedding-stories", Route.useLoaderData());
    return <AppShell site={live.site}><Weddings site={live.site} stories={live.page as StoriesContent} videos={live.videos ?? []} /></AppShell>;
  },
});
