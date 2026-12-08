import { neon } from "@neondatabase/serverless";
import bcrypt from "bcryptjs";
import { INITIAL_COUNTRIES, INITIAL_PROGRAMS } from "./seed-countries";
import { INITIAL_JOBS } from "./seed-jobs";
import { INITIAL_BLOG_POSTS } from "./seed-blog";
import { INITIAL_MULTINATIONAL_ALERTS } from "./seed-multinationals";

let bootstrappedUrl: string | null = null;

/**
 * Initialise les tables Neon PostgreSQL et synchronise de manière idempotente
 * les données de référence (pays, programmes, offres, alertes multinationales).
 */
export async function ensureNeonBootstrap(): Promise<void> {
  const url = process.env.DATABASE_URL?.trim();
  if (!url || bootstrappedUrl === url) return;

  const sql = neon(url);

  await sql`
    CREATE TABLE IF NOT EXISTS countries (
      id TEXT PRIMARY KEY,
      slug TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL,
      flag_emoji TEXT NOT NULL,
      country_code TEXT NOT NULL,
      region TEXT NOT NULL,
      open_status TEXT NOT NULL,
      summary TEXT NOT NULL,
      hero_highlight TEXT NOT NULL,
      average_salary_monthly TEXT NOT NULL,
      processing_speed_label TEXT NOT NULL,
      official_portal_url TEXT NOT NULL,
      language_requirements TEXT NOT NULL,
      cv_standard_code TEXT NOT NULL,
      cv_standard_notes TEXT NOT NULL,
      seo_title TEXT NOT NULL,
      seo_description TEXT NOT NULL,
      is_featured BOOLEAN NOT NULL DEFAULT TRUE,
      sort_order INTEGER NOT NULL DEFAULT 0,
      synced_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `;

  await sql`
    CREATE TABLE IF NOT EXISTS immigration_programs (
      id TEXT PRIMARY KEY,
      country_id TEXT NOT NULL REFERENCES countries(id) ON DELETE CASCADE,
      country_slug TEXT NOT NULL,
      slug TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL,
      category TEXT NOT NULL,
      status TEXT NOT NULL,
      short_summary TEXT NOT NULL,
      eligibility_criteria JSONB NOT NULL,
      required_documents JSONB NOT NULL,
      estimated_cost_label TEXT NOT NULL,
      estimated_cost_eur INTEGER NOT NULL,
      processing_time_label TEXT NOT NULL,
      official_url TEXT NOT NULL,
      is_paid_guide BOOLEAN NOT NULL DEFAULT TRUE,
      guide_price_eur INTEGER NOT NULL DEFAULT 25,
      guide_price_xaf INTEGER NOT NULL DEFAULT 14900,
      steps JSONB NOT NULL,
      faq JSONB NOT NULL,
      seo_title TEXT NOT NULL,
      seo_description TEXT NOT NULL,
      synced_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `;

  await sql`
    CREATE TABLE IF NOT EXISTS jobs (
      id TEXT PRIMARY KEY,
      slug TEXT NOT NULL UNIQUE,
      external_id TEXT UNIQUE,
      title TEXT NOT NULL,
      company TEXT NOT NULL,
      country_slug TEXT NOT NULL,
      city TEXT NOT NULL,
      job_scope TEXT NOT NULL,
      visa_sponsorship BOOLEAN NOT NULL DEFAULT FALSE,
      remote_allowed BOOLEAN NOT NULL DEFAULT FALSE,
      sector TEXT NOT NULL,
      contract_type TEXT NOT NULL,
      salary_label TEXT NOT NULL,
      experience_level TEXT NOT NULL,
      languages JSONB NOT NULL,
      description TEXT NOT NULL,
      requirements JSONB NOT NULL,
      keywords JSONB NOT NULL,
      apply_url TEXT NOT NULL,
      source_name TEXT NOT NULL,
      is_featured BOOLEAN NOT NULL DEFAULT FALSE,
      is_active BOOLEAN NOT NULL DEFAULT TRUE,
      published_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      synced_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `;

  await sql`
    CREATE TABLE IF NOT EXISTS multinational_alerts (
      id TEXT PRIMARY KEY,
      slug TEXT NOT NULL UNIQUE,
      company_name TEXT NOT NULL,
      origin_country TEXT NOT NULL,
      target_country_slug TEXT NOT NULL,
      city TEXT NOT NULL,
      sector TEXT NOT NULL,
      investment_summary TEXT NOT NULL,
      estimated_jobs_count INTEGER NOT NULL DEFAULT 50,
      hiring_timeline TEXT NOT NULL,
      target_profiles JSONB NOT NULL,
      status TEXT NOT NULL DEFAULT 'recrutement_ouvert',
      source_label TEXT NOT NULL,
      source_url TEXT NOT NULL,
      published_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `;

  await sql`
    CREATE TABLE IF NOT EXISTS blog_posts (
      id TEXT PRIMARY KEY,
      slug TEXT NOT NULL UNIQUE,
      locale TEXT NOT NULL DEFAULT 'fr',
      translation_group TEXT NOT NULL DEFAULT 'default',
      title TEXT NOT NULL,
      excerpt TEXT NOT NULL,
      aio_summary JSONB NOT NULL,
      content_markdown TEXT NOT NULL,
      category TEXT NOT NULL,
      country_slug TEXT,
      author_name TEXT NOT NULL,
      author_role TEXT NOT NULL,
      reading_time_minutes INTEGER NOT NULL DEFAULT 6,
      primary_keyword TEXT NOT NULL,
      secondary_keywords JSONB NOT NULL DEFAULT '[]'::jsonb,
      faq JSONB NOT NULL,
      affiliate_links JSONB NOT NULL,
      seo_title TEXT NOT NULL,
      seo_description TEXT NOT NULL,
      is_published BOOLEAN NOT NULL DEFAULT TRUE,
      published_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `;

  await sql`ALTER TABLE blog_posts ADD COLUMN IF NOT EXISTS locale TEXT NOT NULL DEFAULT 'fr'`;
  await sql`ALTER TABLE blog_posts ADD COLUMN IF NOT EXISTS translation_group TEXT NOT NULL DEFAULT 'default'`;
  await sql`ALTER TABLE blog_posts ADD COLUMN IF NOT EXISTS secondary_keywords JSONB NOT NULL DEFAULT '[]'::jsonb`;
  await sql`CREATE INDEX IF NOT EXISTS blog_posts_locale_group_idx ON blog_posts (locale, translation_group)`;

  await sql`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      full_name TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'user',
      origin_country TEXT NOT NULL DEFAULT 'cameroun',
      target_country TEXT NOT NULL DEFAULT 'canada',
      profession TEXT NOT NULL DEFAULT '',
      experience_years INTEGER NOT NULL DEFAULT 2,
      languages JSONB NOT NULL,
      cv_credits INTEGER NOT NULL DEFAULT 1,
      has_all_access_pass BOOLEAN NOT NULL DEFAULT FALSE,
      unlocked_program_slugs JSONB NOT NULL,
      email_verified BOOLEAN NOT NULL DEFAULT FALSE,
      email_verified_at TIMESTAMPTZ,
      verification_token_hash TEXT,
      verification_token_expires_at TIMESTAMPTZ,
      verification_sent_at TIMESTAMPTZ,
      verification_attempts INTEGER NOT NULL DEFAULT 0,
      verification_resend_count INTEGER NOT NULL DEFAULT 0,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `;

  await sql`ALTER TABLE users ADD COLUMN IF NOT EXISTS email_verified BOOLEAN NOT NULL DEFAULT TRUE`;
  await sql`ALTER TABLE users ALTER COLUMN email_verified SET DEFAULT FALSE`;
  await sql`ALTER TABLE users ADD COLUMN IF NOT EXISTS email_verified_at TIMESTAMPTZ`;
  await sql`ALTER TABLE users ADD COLUMN IF NOT EXISTS verification_token_hash TEXT`;
  await sql`ALTER TABLE users ADD COLUMN IF NOT EXISTS verification_token_expires_at TIMESTAMPTZ`;
  await sql`ALTER TABLE users ADD COLUMN IF NOT EXISTS verification_sent_at TIMESTAMPTZ`;
  await sql`ALTER TABLE users ADD COLUMN IF NOT EXISTS verification_attempts INTEGER NOT NULL DEFAULT 0`;
  await sql`ALTER TABLE users ADD COLUMN IF NOT EXISTS verification_resend_count INTEGER NOT NULL DEFAULT 0`;
  await sql`CREATE INDEX IF NOT EXISTS idx_users_verification_token_hash ON users (verification_token_hash)`;

  await sql`
    CREATE TABLE IF NOT EXISTS cv_profiles (
      id TEXT PRIMARY KEY,
      user_id TEXT REFERENCES users(id) ON DELETE SET NULL,
      title TEXT NOT NULL,
      standard_country TEXT NOT NULL,
      target_job_id TEXT,
      target_job_title TEXT,
      ats_score INTEGER NOT NULL DEFAULT 75,
      full_name TEXT NOT NULL,
      email TEXT NOT NULL,
      phone TEXT NOT NULL,
      location TEXT NOT NULL,
      headline TEXT NOT NULL,
      summary TEXT NOT NULL,
      experiences JSONB NOT NULL,
      education JSONB NOT NULL,
      skills JSONB NOT NULL,
      languages JSONB NOT NULL,
      cover_letter TEXT NOT NULL,
      is_paid_export BOOLEAN NOT NULL DEFAULT FALSE,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `;

  await sql`
    CREATE TABLE IF NOT EXISTS procedure_progress (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      program_slug TEXT NOT NULL,
      completed_steps JSONB NOT NULL,
      notes TEXT NOT NULL DEFAULT '',
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `;

  await sql`
    CREATE TABLE IF NOT EXISTS orders (
      id TEXT PRIMARY KEY,
      user_id TEXT REFERENCES users(id) ON DELETE SET NULL,
      email TEXT NOT NULL,
      product_type TEXT NOT NULL,
      product_ref TEXT NOT NULL,
      amount_eur INTEGER NOT NULL,
      amount_xaf INTEGER NOT NULL,
      currency TEXT NOT NULL DEFAULT 'XAF',
      payment_method TEXT NOT NULL DEFAULT 'mobile_money',
      status TEXT NOT NULL DEFAULT 'paid',
      reference_code TEXT NOT NULL UNIQUE,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `;

  await sql`
    CREATE TABLE IF NOT EXISTS sync_settings (
      id TEXT PRIMARY KEY,
      interval_minutes INTEGER NOT NULL DEFAULT 15,
      auto_sync_enabled BOOLEAN NOT NULL DEFAULT TRUE,
      sync_jobs_enabled BOOLEAN NOT NULL DEFAULT TRUE,
      sync_programs_enabled BOOLEAN NOT NULL DEFAULT TRUE,
      sync_blog_cache_enabled BOOLEAN NOT NULL DEFAULT TRUE,
      last_sync_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      next_sync_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      last_status TEXT NOT NULL DEFAULT 'success',
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `;

  await sql`
    CREATE TABLE IF NOT EXISTS sync_logs (
      id TEXT PRIMARY KEY,
      trigger_type TEXT NOT NULL,
      status TEXT NOT NULL,
      items_added INTEGER NOT NULL DEFAULT 0,
      items_updated INTEGER NOT NULL DEFAULT 0,
      duration_ms INTEGER NOT NULL DEFAULT 0,
      summary TEXT NOT NULL,
      details JSONB NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `;

  const existingCount = await sql`SELECT COUNT(*)::int AS cnt FROM countries`;
  const count = Number(existingCount[0]?.cnt ?? 0);

  // Toujours insérer les pays/programmes/offres/multinationales manquants (idempotent ON CONFLICT DO NOTHING)
  for (const c of INITIAL_COUNTRIES) {
    await sql`
      INSERT INTO countries (
        id, slug, name, flag_emoji, country_code, region, open_status, summary,
        hero_highlight, average_salary_monthly, processing_speed_label, official_portal_url,
        language_requirements, cv_standard_code, cv_standard_notes, seo_title,
        seo_description, is_featured, sort_order
      ) VALUES (
        ${c.id}, ${c.slug}, ${c.name}, ${c.flagEmoji}, ${c.countryCode}, ${c.region},
        ${c.openStatus}, ${c.summary}, ${c.heroHighlight}, ${c.averageSalaryMonthly},
        ${c.processingSpeedLabel}, ${c.officialPortalUrl}, ${c.languageRequirements},
        ${c.cvStandardCode}, ${c.cvStandardNotes}, ${c.seoTitle}, ${c.seoDescription},
        ${c.isFeatured}, ${c.sortOrder}
      ) ON CONFLICT (slug) DO UPDATE SET cv_standard_code = EXCLUDED.cv_standard_code
    `;
  }

  for (const p of INITIAL_PROGRAMS) {
    await sql`
      INSERT INTO immigration_programs (
        id, country_id, country_slug, slug, name, category, status, short_summary,
        eligibility_criteria, required_documents, estimated_cost_label, estimated_cost_eur,
        processing_time_label, official_url, is_paid_guide, guide_price_eur, guide_price_xaf,
        steps, faq, seo_title, seo_description
      ) VALUES (
        ${p.id}, ${p.countryId}, ${p.countrySlug}, ${p.slug}, ${p.name}, ${p.category},
        ${p.status}, ${p.shortSummary}, ${JSON.stringify(p.eligibilityCriteria)}::jsonb,
        ${JSON.stringify(p.requiredDocuments)}::jsonb, ${p.estimatedCostLabel},
        ${p.estimatedCostEur}, ${p.processingTimeLabel}, ${p.officialUrl}, ${p.isPaidGuide},
        ${p.guidePriceEur}, ${p.guidePriceXaf}, ${JSON.stringify(p.steps)}::jsonb,
        ${JSON.stringify(p.faq)}::jsonb, ${p.seoTitle}, ${p.seoDescription}
      ) ON CONFLICT (slug) DO NOTHING
    `;
  }

  for (const j of INITIAL_JOBS) {
    await sql`
      INSERT INTO jobs (
        id, slug, external_id, title, company, country_slug, city, job_scope,
        visa_sponsorship, remote_allowed, sector, contract_type, salary_label,
        experience_level, languages, description, requirements, keywords,
        apply_url, source_name, is_featured, is_active
      ) VALUES (
        ${j.id}, ${j.slug}, ${j.externalId}, ${j.title}, ${j.company}, ${j.countrySlug},
        ${j.city}, ${j.jobScope}, ${j.visaSponsorship}, ${j.remoteAllowed}, ${j.sector},
        ${j.contractType}, ${j.salaryLabel}, ${j.experienceLevel},
        ${JSON.stringify(j.languages)}::jsonb, ${j.description},
        ${JSON.stringify(j.requirements)}::jsonb, ${JSON.stringify(j.keywords)}::jsonb,
        ${j.applyUrl}, ${j.sourceName}, ${j.isFeatured}, ${j.isActive}
      ) ON CONFLICT (slug) DO NOTHING
    `;
  }

  for (const m of INITIAL_MULTINATIONAL_ALERTS) {
    await sql`
      INSERT INTO multinational_alerts (
        id, slug, company_name, origin_country, target_country_slug, city, sector,
        investment_summary, estimated_jobs_count, hiring_timeline, target_profiles,
        status, source_label, source_url
      ) VALUES (
        ${m.id}, ${m.slug}, ${m.companyName}, ${m.originCountry}, ${m.targetCountrySlug},
        ${m.city}, ${m.sector}, ${m.investmentSummary}, ${m.estimatedJobsCount},
        ${m.hiringTimeline}, ${JSON.stringify(m.targetProfiles)}::jsonb,
        ${m.status}, ${m.sourceLabel}, ${m.sourceUrl}
      ) ON CONFLICT (slug) DO NOTHING
    `;
  }

  for (const b of INITIAL_BLOG_POSTS) {
    await sql`
      INSERT INTO blog_posts (
        id, slug, locale, translation_group, title, excerpt, aio_summary, content_markdown, category, country_slug,
        author_name, author_role, reading_time_minutes, primary_keyword, secondary_keywords, faq,
        affiliate_links, seo_title, seo_description, is_published
      ) VALUES (
        ${b.id}, ${b.slug}, ${b.locale}, ${b.translationGroup}, ${b.title}, ${b.excerpt}, ${JSON.stringify(b.aioSummary)}::jsonb,
        ${b.contentMarkdown}, ${b.category}, ${b.countrySlug}, ${b.authorName},
        ${b.authorRole}, ${b.readingTimeMinutes}, ${b.primaryKeyword}, ${JSON.stringify(b.secondaryKeywords)}::jsonb,
        ${JSON.stringify(b.faq)}::jsonb, ${JSON.stringify(b.affiliateLinks)}::jsonb,
        ${b.seoTitle}, ${b.seoDescription}, ${b.isPublished}
      ) ON CONFLICT (slug) DO UPDATE SET
        locale = EXCLUDED.locale,
        translation_group = EXCLUDED.translation_group,
        title = EXCLUDED.title,
        excerpt = EXCLUDED.excerpt,
        aio_summary = EXCLUDED.aio_summary,
        content_markdown = EXCLUDED.content_markdown,
        category = EXCLUDED.category,
        country_slug = EXCLUDED.country_slug,
        author_name = EXCLUDED.author_name,
        author_role = EXCLUDED.author_role,
        reading_time_minutes = EXCLUDED.reading_time_minutes,
        primary_keyword = EXCLUDED.primary_keyword,
        secondary_keywords = EXCLUDED.secondary_keywords,
        faq = EXCLUDED.faq,
        affiliate_links = EXCLUDED.affiliate_links,
        seo_title = EXCLUDED.seo_title,
        seo_description = EXCLUDED.seo_description,
        is_published = EXCLUDED.is_published,
        updated_at = NOW()
      WHERE blog_posts.id !~ '^blog-[0-9]{10,}$'
    `;
  }

  if (count === 0) {
    const adminEmail = (process.env.ADMIN_EMAIL || "admin@nichot.com").toLowerCase();
    const adminPass = process.env.ADMIN_PASSWORD || "ChangeMe2026!";
    const adminHash = bcrypt.hashSync(adminPass, 10);
    const demoHash = bcrypt.hashSync("NichotDemo2026!", 10);

    await sql`
      INSERT INTO users (
        id, email, password_hash, full_name, role, origin_country, target_country,
        profession, experience_years, languages, cv_credits, has_all_access_pass,
        unlocked_program_slugs, email_verified, email_verified_at
      ) VALUES (
        'user-admin-1', ${adminEmail}, ${adminHash}, 'Administrateur Nichot', 'admin',
        'cameroun', 'canada', 'Gestionnaire Plateforme', 6,
        ${JSON.stringify(["Français", "Anglais"])}::jsonb, 99, TRUE,
        ${JSON.stringify(INITIAL_PROGRAMS.map((p) => p.slug))}::jsonb, TRUE, NOW()
      ) ON CONFLICT (email) DO NOTHING
    `;

    await sql`
      INSERT INTO users (
        id, email, password_hash, full_name, role, origin_country, target_country,
        profession, experience_years, languages, cv_credits, has_all_access_pass,
        unlocked_program_slugs, email_verified, email_verified_at
      ) VALUES (
        'user-demo-1', 'candidat@nichot.com', ${demoHash}, 'Samuel Ndongo', 'user',
        'cameroun', 'canada', 'Développeur Full-Stack & Logistique', 4,
        ${JSON.stringify(["Français", "Anglais"])}::jsonb, 2, FALSE,
        ${JSON.stringify(["canada-entree-express"])}::jsonb, TRUE, NOW()
      ) ON CONFLICT (email) DO NOTHING
    `;

    await sql`
      INSERT INTO sync_settings (
        id, interval_minutes, auto_sync_enabled, sync_jobs_enabled,
        sync_programs_enabled, sync_blog_cache_enabled, last_sync_at, next_sync_at, last_status
      ) VALUES (
        'default', 15, TRUE, TRUE, TRUE, TRUE, NOW(), NOW() + INTERVAL '15 minutes', 'success'
      ) ON CONFLICT (id) DO NOTHING
    `;

    await sql`
      INSERT INTO sync_logs (
        id, trigger_type, status, items_added, items_updated, duration_ms, summary, details
      ) VALUES (
        'sync-init-1', 'startup', 'success', ${INITIAL_JOBS.length},
        ${INITIAL_COUNTRIES.length + INITIAL_PROGRAMS.length}, 120,
        'Initialisation Neon PostgreSQL complétée.',
        ${JSON.stringify({ seed: true })}::jsonb
      ) ON CONFLICT (id) DO NOTHING
    `;
  }

  bootstrappedUrl = url;
}
