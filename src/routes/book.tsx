import { useEffect } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { cmsPage } from "@/site/PageRoute";

const page = cmsPage("book", "/book/");

/**
 * The old booking hub. Every booking button now opens the wedding enquiry form, so this address forwards there
 * (Cloudflare does it with a 301 in public/_redirects; this covers in-app visits). The portrait and Tplum Kiddies
 * pages are reached from the menu only.
 */
export const Route = createFileRoute("/book")({
  loader: page.loader,
  head: page.head,
  component: Forward,
});

function Forward() {
  useEffect(() => { window.location.replace("/booking/wedding/#book"); }, []);
  return <page.component data={Route.useLoaderData()} />;
}
