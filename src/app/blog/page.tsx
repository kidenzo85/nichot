import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Clock, UserCheck } from "lucide-react";
import { listBlogPosts } from "@/db/repository";
import { PageBreadcrumb } from "@/components/page-breadcrumb";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Guides Pratiques Immigration, Emploi & CV ATS (Blog 2026)",
  description:
    "Analyses chiffrées, coûts officiels en FCFA/EUR, guides Entrée Express Canada, Lituanie MIGRIS, Passeport Talent France, Chine Visa Z et Russie HQS.",
};

export default async function BlogIndexPage() {
  const posts = await listBlogPosts();

  return (
    <div className="space-y-8">
      <PageBreadcrumb
        backHref="/"
        backLabel="← Retour à l'accueil"
        items={[{ label: "Accueil", href: "/" }, { label: "Guides & Blog" }]}
      />

      <header>
        <h1 className="font-display text-3xl font-extrabold text-[#0F2A4A] sm:text-4xl">
          Guides pratiques, coûts réels et conseils carrière
        </h1>
        <p className="mt-2 max-w-3xl text-base text-slate-600">
          Chaque article vérifie les montants officiels, compare les programmes et donne des étapes
          concrètes pour réussir sans te faire arnaquer.
        </p>
      </header>

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {posts.map((post) => (
          <article
            key={post.id}
            className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 shadow-xs transition hover:-translate-y-0.5 hover:shadow-md"
          >
            <div>
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-xs font-bold">
                <span className="rounded-full bg-teal-50 px-3 py-1 text-[#0F766E]">
                  {post.category}
                </span>
                <span className="inline-flex items-center gap-1 text-slate-500">
                  <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                  {post.readingTimeMinutes} min
                </span>
              </div>

              <h2 className="font-display text-xl font-bold leading-snug text-[#0F2A4A]">
                <Link href={`/blog/${post.slug}`} className="hover:underline">
                  {post.title}
                </Link>
              </h2>

              <p className="mt-2.5 text-sm leading-relaxed text-slate-600">{post.excerpt}</p>
            </div>

            <div className="mt-5 border-t border-slate-100 pt-4">
              <p className="mb-3 flex items-center gap-1.5 text-xs font-semibold text-slate-500">
                <UserCheck className="h-3.5 w-3.5 text-[#0D9488]" aria-hidden="true" />
                <span>
                  {post.authorName} · {post.authorRole}
                </span>
              </p>

              <Link
                href={`/blog/${post.slug}`}
                className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl bg-[#0F2A4A] px-4 py-2 text-sm font-bold text-white hover:bg-[#1E3A5F]"
              >
                <span>Lire l&apos;article complet</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
