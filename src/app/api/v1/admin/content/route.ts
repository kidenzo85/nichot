import { revalidatePath } from "next/cache";
import { z } from "zod";
import {
  createOrUpdateJob,
  getUserById,
  upsertBlogPost,
  upsertMultinationalAlert,
} from "@/db/repository";
import { apiError, apiSuccess } from "@/lib/api-response";
import { getCurrentSession, isAdminRole } from "@/lib/auth";
import { resolveJobContactEmail } from "@/lib/job-email";
import type {
  BlogPostRecord,
  JobRecord,
  MultinationalAlertRecord,
} from "@/types/domain";

const jobPayloadSchema = z.object({
  type: z.literal("job"),
  title: z.string().min(3),
  company: z.string().min(2),
  countrySlug: z.string().min(2),
  city: z.string().min(2),
  jobScope: z.enum(["international", "local"]),
  visaSponsorship: z.boolean(),
  sector: z.string().min(2),
  contractType: z.string().min(2),
  salaryLabel: z.string().min(2),
  description: z.string().min(10),
  keywords: z.array(z.string()).default([]),
  applyUrl: z.string().url(),
  contactEmail: z.string().email().optional().or(z.literal("")),
});

const blogPayloadSchema = z.object({
  type: z.literal("blog"),
  locale: z.enum(["fr", "en"]).default("fr"),
  translationGroup: z.string().trim().min(2).optional(),
  title: z.string().min(5),
  excerpt: z.string().min(10),
  contentMarkdown: z.string().min(20),
  category: z.string().min(2),
  countrySlug: z.string().nullable().default(null),
  primaryKeyword: z.string().min(2),
  secondaryKeywords: z.array(z.string()).default([]),
  aioSummary: z.array(z.string()).default([]),
  coverImageUrl: z.string().nullable().optional(),
  coverImageAlt: z.string().nullable().optional(),
});

const multinationalPayloadSchema = z.object({
  type: z.literal("multinational"),
  companyName: z.string().min(2),
  originCountry: z.string().min(2).default("International"),
  targetCountrySlug: z.string().min(2),
  city: z.string().min(2),
  sector: z.string().min(2),
  investmentSummary: z.string().min(10),
  estimatedJobsCount: z.number().int().min(1).default(100),
  hiringTimeline: z.string().min(3).default("Recrutements ouverts"),
  targetProfiles: z.array(z.string()).min(1),
});

const payloadSchema = z.discriminatedUnion("type", [
  jobPayloadSchema,
  blogPayloadSchema,
  multinationalPayloadSchema,
]);

function slugify(value: string): string {
  return value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 72);
}

export async function POST(request: Request) {
  const session = await getCurrentSession();
  if (!session) {
    return apiError("UNAUTHORIZED", "Connexion requise.", 401);
  }
  const user = await getUserById(session.userId, { bypassCache: true });
  if (!user || !isAdminRole(user.role)) {
    return apiError("FORBIDDEN", "Accès administrateur requis.", 403);
  }

  try {
    const body = await request.json();
    const parsed = payloadSchema.safeParse(body);
    if (!parsed.success) {
      return apiError(
        "VALIDATION_ERROR",
        "Vérifiez les champs du contenu à publier.",
        400,
        parsed.error.flatten().fieldErrors
      );
    }

    const nowIso = new Date().toISOString();

    if (parsed.data.type === "job") {
      const slug = `${slugify(parsed.data.title)}-${Date.now().toString().slice(-4)}`;
      const job: JobRecord = {
        id: `job-${Date.now()}`,
        slug,
        externalId: null,
        title: parsed.data.title,
        company: parsed.data.company,
        countrySlug: parsed.data.countrySlug,
        city: parsed.data.city,
        jobScope: parsed.data.jobScope,
        visaSponsorship: parsed.data.visaSponsorship,
        remoteAllowed: false,
        sector: parsed.data.sector,
        contractType: parsed.data.contractType,
        salaryLabel: parsed.data.salaryLabel,
        experienceLevel: "2+ ans",
        languages: ["Français", "Anglais"],
        description: parsed.data.description,
        requirements: parsed.data.keywords,
        keywords: parsed.data.keywords,
        applyUrl: parsed.data.applyUrl,
        contactEmail: resolveJobContactEmail({
          company: parsed.data.company,
          applyUrl: parsed.data.applyUrl,
          countrySlug: parsed.data.countrySlug,
          description: parsed.data.description,
          explicitEmail: parsed.data.contactEmail || null,
        }),
        sourceName: "Admin Nichot",
        isFeatured: true,
        isActive: true,
        publishedAt: nowIso,
        syncedAt: nowIso,
      };
      await createOrUpdateJob(job);
      try {
        revalidatePath("/emplois");
        revalidatePath("/en/jobs");
        revalidatePath("/");
        revalidatePath("/en");
        revalidatePath("/sitemap.xml");
      } catch {
        // Ignoré hors contexte Next
      }
      return apiSuccess(job, "Offre publiée avec succès.", 201);
    }

    if (parsed.data.type === "multinational") {
      const slug = `${slugify(parsed.data.companyName)}-${Date.now().toString().slice(-4)}`;
      const alert: MultinationalAlertRecord = {
        id: `mn-${Date.now()}`,
        slug,
        companyName: parsed.data.companyName,
        originCountry: parsed.data.originCountry,
        targetCountrySlug: parsed.data.targetCountrySlug,
        city: parsed.data.city,
        sector: parsed.data.sector,
        investmentSummary: parsed.data.investmentSummary,
        estimatedJobsCount: parsed.data.estimatedJobsCount,
        hiringTimeline: parsed.data.hiringTimeline,
        targetProfiles: parsed.data.targetProfiles,
        status: "recrutement_ouvert",
        sourceLabel: "Veille Admin Nichot",
        sourceUrl: `https://nichot.vercel.app/emplois?country=${parsed.data.targetCountrySlug}`,
        publishedAt: nowIso,
        updatedAt: nowIso,
      };
      await upsertMultinationalAlert(alert);
      try {
        revalidatePath("/implantations");
        revalidatePath("/en/multinationals");
        revalidatePath("/");
        revalidatePath("/en");
        revalidatePath("/llms.txt");
        revalidatePath("/llms-full.txt");
      } catch {
        // Ignoré hors contexte Next
      }
      return apiSuccess(alert, "Implantation multinationale publiée avec succès.", 201);
    }

    const slugBase = slugify(parsed.data.title);
    const slug = `${slugBase}-${Date.now().toString().slice(-4)}`;
    const translationGroup = parsed.data.translationGroup
      ? slugify(parsed.data.translationGroup)
      : slugBase;
    const isEn = parsed.data.locale === "en";
    const post: BlogPostRecord = {
      id: `blog-${Date.now()}`,
      slug,
      locale: parsed.data.locale,
      translationGroup,
      title: parsed.data.title,
      excerpt: parsed.data.excerpt,
      aioSummary:
        parsed.data.aioSummary.length > 0
          ? parsed.data.aioSummary
          : [parsed.data.excerpt],
      contentMarkdown: parsed.data.contentMarkdown,
      category: parsed.data.category,
      countrySlug: parsed.data.countrySlug,
      authorName: session.fullName,
      authorRole: isEn ? "Nichot Editorial Team" : "Équipe Éditoriale Nichot",
      readingTimeMinutes: Math.max(
        3,
        Math.ceil(parsed.data.contentMarkdown.split(/\s+/).length / 180)
      ),
      primaryKeyword: parsed.data.primaryKeyword,
      secondaryKeywords: parsed.data.secondaryKeywords,
      faq: [],
      affiliateLinks: [],
      seoTitle: parsed.data.title,
      seoDescription: parsed.data.excerpt,
      coverImageUrl: parsed.data.coverImageUrl ?? null,
      coverImageAlt: parsed.data.coverImageAlt ?? null,
      isPublished: true,
      publishedAt: nowIso,
      updatedAt: nowIso,
    };
    await upsertBlogPost(post);
    try {
      revalidatePath("/blog");
      revalidatePath("/en/blog");
      revalidatePath(`/blog/${post.slug}`);
      revalidatePath(`/en/blog/${post.slug}`);
      revalidatePath("/sitemap.xml");
      revalidatePath("/llms.txt");
      revalidatePath("/llms-full.txt");
    } catch {
      // Ignoré hors contexte Next
    }
    return apiSuccess(post, "Article publié et indexé dans le sitemap.", 201);
  } catch {
    return apiError("INTERNAL_ERROR", "Erreur lors de la publication.", 500);
  }
}
