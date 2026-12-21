import { createFileRoute } from "@tanstack/react-router";
import { getPageContent, useLiveContent } from "@/cms/content";
import type { StoriesContent } from "@/cms/types";
import { AppShell } from "@/site/AppShell";
import Weddings from "@/pages/Weddings";

/** Weddings (Services → Wedding, and where every booking button leads): the couples' albums, the wedding films, then the enquiry form (#book). */
const load = async () => {
  const d = await getPageContent({ data: "wedding-stories" });
  return { ...d, page: d.page as StoriesContent };
};

export const Route = createFileRoute("/booking/wedding")({
  loader: load,
  head: () => ({ meta: [{ title: "Book Your Wedding | Tplum Photography" }, { name: "description", content: "Book Tplum Photography for your wedding: send your details and we will arrange a consultation. Calgary, Edmonton, Toronto and destination weddings." }] }),
  component: () => {
    const live = useLiveContent("wedding-stories", Route.useLoaderData());
    return <AppShell site={live.site}><Weddings site={live.site} stories={live.page as StoriesContent} videos={live.videos ?? []} /></AppShell>;
  },
});
