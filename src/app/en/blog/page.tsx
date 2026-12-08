import type { Metadata } from "next";
import { buildPageMetadata } from "@/lib/i18n/keywords";
import { BlogListView } from "@/components/views/blog-list-view";

export const dynamic = "force-dynamic";

export const metadata: Metadata = buildPageMetadata(
  "blog",
  "en",
  "/blog",
  "/en/blog"
);

export default function EnglishBlogIndexPage() {
  return <BlogListView locale="en" />;
}
