import type { NeonQueryFunction } from "@neondatabase/serverless";
import bcrypt from "bcryptjs";
import { getNeonSqlClient } from "./index";
import { isNeonQuotaCircuitOpen, tripNeonQuotaCircuit } from "./memory-cache";
import { INITIAL_COUNTRIES, INITIAL_PROGRAMS } from "./seed-countries";
import { INITIAL_JOBS } from "./seed-jobs";
import { INITIAL_BLOG_POSTS } from "./seed-blog";
import { INITIAL_MULTINATIONAL_ALERTS } from "./seed-multinationals";
import { INITIAL_OPPORTUNITIES } from "./seed-opportunities";
import { resolveJobContactEmail } from "@/lib/job-email";
import { cloneDefaultPlatformPricing } from "@/lib/pricing-defaults";
import { cloneDefaultSupportSettings } from "@/lib/support-config";
import {
  inferEligibleProgramSlugs,
  resolveJobExpiresAt,
} from "@/lib/job-program-matcher";

const BOOTSTRAP_VERSION = "2026-12-31-v16";
let bootstrappedUrl: string | null = null;
let bootstrapInFlight: Promise<void> | null = null;

/**
 * Met à jour en masse (par lots de 500) les offres Neon sans contact_email.
 * Évite les boucles de milliers de requêtes HTTP séquentielles et borne le SELECT.
 */
export async function backfillMissingNeonJobContactEmails(
  sqlClient: NeonQueryFunction<false, false>
): Promise<{ missingBefore: number; updated: number }> {
  const jobsMissingEmail = (await sqlClient`
    SELECT id, company, apply_url, country_slug, description
    FROM jobs
    WHERE contact_email IS NULL OR contact_email = ''
    LIMIT 500
  `) as Array<Record<string, unknown>>;

  if (jobsMissingEmail.length === 0) {
    return { missingBefore: 0, updated: 0 };
  }

  const updates = jobsMissingEmail.map((row) => ({
    id: String(row.id),
    contact_email: resolveJobContactEmail({
      company: String(row.company || "Employeur"),
      applyUrl: row.apply_url ? String(row.apply_url) : "",
      countrySlug: row.country_slug ? String(row.country_slug) : "",
      description: row.description ? String(row.description) : "",
    }),
  }));

  const chunkSize = 500;
  for (let i = 0; i < updates.length; i += chunkSize) {
    const chunk = updates.slice(i, i + chunkSize);
    await sqlClient`
      UPDATE jobs AS j
      SET contact_email = v.contact_email
      FROM jsonb_to_recordset(${JSON.stringify(chunk)}::jsonb) AS v(id text, contact_email text)
      WHERE j.id = v.id
    `;
  }

  return { missingBefore: updates.length, updated: updates.length };
}

/**
 * Initialise les tables Neon PostgreSQL et synchronise de manière idempotente
 * les données de référence (pays, programmes, offres, alertes multinationales).
 * Utilise une table `_bootstrap_meta` pour éviter de ré-exécuter 60+ requêtes DDL/upsert
 * à chaque cold start serverless.
 */
export async function ensureNeonBootstrap(force = false): Promise<void> {
  const url = process.env.DATABASE_URL?.trim();
  if (!url || (bootstrappedUrl === url && !force)) return;
  if (!force && isNeonQuotaCircuitOpen()) {
    throw new Error("Neon quota circuit open; serving local fallback.");
  }

  if (bootstrapInFlight && !force) {
    return bootstrapInFlight;
  }

  const run = async (): Promise<void> => {
    const sql = getNeonSqlClient();

    if (!force) {
      try {
        const metaRows = (await sql`
          SELECT version FROM _bootstrap_meta WHERE id = 'nichot' LIMIT 1
        `) as Array<{ version?: string }>;
        if (metaRows[0]?.version === BOOTSTRAP_VERSION) {
          bootstrappedUrl = url;
          return;
        }
      } catch (err) {
        tripNeonQuotaCircuit(err);
        if (isNeonQuotaCircuitOpen()) {
          throw err;
        }
        // Table _bootstrap_meta absente : on exécute l'initialisation complète
      }
    }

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
      contact_email TEXT,
      source_name TEXT NOT NULL,
      is_featured BOOLEAN NOT NULL DEFAULT FALSE,
      is_active BOOLEAN NOT NULL DEFAULT TRUE,
      published_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      expires_at TIMESTAMPTZ,
      program_slugs JSONB NOT NULL DEFAULT '[]'::jsonb,
      synced_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `;

  await sql`ALTER TABLE jobs ADD COLUMN IF NOT EXISTS contact_email TEXT`;
  await sql`ALTER TABLE jobs ADD COLUMN IF NOT EXISTS expires_at TIMESTAMPTZ`;
  await sql`ALTER TABLE jobs ADD COLUMN IF NOT EXISTS program_slugs JSONB NOT NULL DEFAULT '[]'::jsonb`;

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
      cv_credits INTEGER NOT NULL DEFAULT 0,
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
  await sql`ALTER TABLE users ALTER COLUMN cv_credits SET DEFAULT 0`;
  await sql`ALTER TABLE users ADD COLUMN IF NOT EXISTS email_verified_at TIMESTAMPTZ`;
  await sql`ALTER TABLE users ADD COLUMN IF NOT EXISTS verification_token_hash TEXT`;
  await sql`ALTER TABLE users ADD COLUMN IF NOT EXISTS verification_token_expires_at TIMESTAMPTZ`;
  await sql`ALTER TABLE users ADD COLUMN IF NOT EXISTS verification_sent_at TIMESTAMPTZ`;
  await sql`ALTER TABLE users ADD COLUMN IF NOT EXISTS verification_attempts INTEGER NOT NULL DEFAULT 0`;
  await sql`ALTER TABLE users ADD COLUMN IF NOT EXISTS verification_resend_count INTEGER NOT NULL DEFAULT 0`;
  await sql`CREATE INDEX IF NOT EXISTS idx_users_verification_token_hash ON users (verification_token_hash)`;

  await sql`
    CREATE TABLE IF NOT EXISTS job_applications (
      id TEXT PRIMARY KEY,
      job_id TEXT NOT NULL,
      job_slug TEXT NOT NULL,
      job_title TEXT NOT NULL,
      company TEXT NOT NULL,
      recipient_email TEXT NOT NULL,
      user_id TEXT REFERENCES users(id) ON DELETE SET NULL,
      candidate_name TEXT NOT NULL,
      candidate_email TEXT NOT NULL,
      candidate_phone TEXT NOT NULL DEFAULT '',
      message TEXT NOT NULL,
      cv_profile_id TEXT,
      cv_summary_text TEXT NOT NULL DEFAULT '',
      email_delivery_mode TEXT NOT NULL DEFAULT 'dev-preview',
      status TEXT NOT NULL DEFAULT 'sent',
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `;
  await sql`CREATE INDEX IF NOT EXISTS idx_job_applications_user_id ON job_applications (user_id)`;
  await sql`CREATE INDEX IF NOT EXISTS idx_job_applications_candidate_email ON job_applications (candidate_email)`;

  await sql`
    CREATE TABLE IF NOT EXISTS analytics_events (
      id TEXT PRIMARY KEY,
      event_type TEXT NOT NULL,
      event_name TEXT NOT NULL,
      category TEXT NOT NULL DEFAULT 'navigation',
      path TEXT NOT NULL,
      route_group TEXT NOT NULL DEFAULT 'other',
      locale TEXT NOT NULL DEFAULT 'fr',
      visitor_hash TEXT NOT NULL,
      session_id TEXT NOT NULL,
      user_id TEXT REFERENCES users(id) ON DELETE SET NULL,
      country_code TEXT NOT NULL DEFAULT 'UNKNOWN',
      referrer_host TEXT NOT NULL DEFAULT 'direct',
      utm_source TEXT,
      utm_medium TEXT,
      utm_campaign TEXT,
      device_type TEXT NOT NULL DEFAULT 'desktop',
      browser TEXT NOT NULL DEFAULT 'Other',
      os TEXT NOT NULL DEFAULT 'Other',
      metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `;
  await sql`CREATE INDEX IF NOT EXISTS idx_analytics_events_created_at ON analytics_events (created_at DESC)`;
  await sql`CREATE INDEX IF NOT EXISTS idx_analytics_events_type_created ON analytics_events (event_type, created_at DESC)`;
  await sql`CREATE INDEX IF NOT EXISTS idx_analytics_events_name_created ON analytics_events (event_name, created_at DESC)`;
  await sql`CREATE INDEX IF NOT EXISTS idx_analytics_events_path_created ON analytics_events (path, created_at DESC)`;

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
      cover_image_url TEXT,
      cover_image_alt TEXT,
      is_published BOOLEAN NOT NULL DEFAULT TRUE,
      published_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `;

  await sql`ALTER TABLE blog_posts ADD COLUMN IF NOT EXISTS locale TEXT NOT NULL DEFAULT 'fr'`;
  await sql`ALTER TABLE blog_posts ADD COLUMN IF NOT EXISTS translation_group TEXT NOT NULL DEFAULT 'default'`;
  await sql`ALTER TABLE blog_posts ADD COLUMN IF NOT EXISTS secondary_keywords JSONB NOT NULL DEFAULT '[]'::jsonb`;
  await sql`ALTER TABLE blog_posts ADD COLUMN IF NOT EXISTS cover_image_url TEXT`;
  await sql`ALTER TABLE blog_posts ADD COLUMN IF NOT EXISTS cover_image_alt TEXT`;
  await sql`CREATE INDEX IF NOT EXISTS blog_posts_locale_group_idx ON blog_posts (locale, translation_group)`;

  await sql`
    CREATE TABLE IF NOT EXISTS cv_profiles (
      id TEXT PRIMARY KEY,
      user_id TEXT REFERENCES users(id) ON DELETE SET NULL,
      order_id TEXT,
      title TEXT NOT NULL,
      standard_country TEXT NOT NULL,
      mode TEXT NOT NULL DEFAULT 'free',
      template_id TEXT NOT NULL DEFAULT 'canadien-ats',
      accent_color TEXT NOT NULL DEFAULT 'navy',
      cv_language TEXT NOT NULL DEFAULT 'fr',
      target_pages INTEGER NOT NULL DEFAULT 1,
      target_job_id TEXT,
      target_job_title TEXT,
      target_program_slug TEXT,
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
      certifications JSONB NOT NULL DEFAULT '[]'::jsonb,
      languages JSONB NOT NULL,
      program_meta JSONB,
      show_references_footer BOOLEAN NOT NULL DEFAULT TRUE,
      cover_letter TEXT NOT NULL,
      is_paid_export BOOLEAN NOT NULL DEFAULT FALSE,
      fingerprint TEXT,
      identity_signature TEXT,
      guest_access_hash TEXT,
      revisions_used INTEGER NOT NULL DEFAULT 0,
      is_locked BOOLEAN NOT NULL DEFAULT FALSE,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `;

  await sql`ALTER TABLE cv_profiles ADD COLUMN IF NOT EXISTS order_id TEXT`;
  await sql`ALTER TABLE cv_profiles ADD COLUMN IF NOT EXISTS mode TEXT NOT NULL DEFAULT 'free'`;
  await sql`ALTER TABLE cv_profiles ADD COLUMN IF NOT EXISTS template_id TEXT NOT NULL DEFAULT 'canadien-ats'`;
  await sql`ALTER TABLE cv_profiles ADD COLUMN IF NOT EXISTS accent_color TEXT NOT NULL DEFAULT 'navy'`;
  await sql`ALTER TABLE cv_profiles ADD COLUMN IF NOT EXISTS cv_language TEXT NOT NULL DEFAULT 'fr'`;
  await sql`ALTER TABLE cv_profiles ADD COLUMN IF NOT EXISTS target_pages INTEGER NOT NULL DEFAULT 1`;
  await sql`ALTER TABLE cv_profiles ADD COLUMN IF NOT EXISTS target_program_slug TEXT`;
  await sql`ALTER TABLE cv_profiles ADD COLUMN IF NOT EXISTS certifications JSONB NOT NULL DEFAULT '[]'::jsonb`;
  await sql`ALTER TABLE cv_profiles ADD COLUMN IF NOT EXISTS program_meta JSONB`;
  await sql`ALTER TABLE cv_profiles ADD COLUMN IF NOT EXISTS show_references_footer BOOLEAN NOT NULL DEFAULT TRUE`;
  await sql`ALTER TABLE cv_profiles ADD COLUMN IF NOT EXISTS fingerprint TEXT`;
  await sql`ALTER TABLE cv_profiles ADD COLUMN IF NOT EXISTS identity_signature TEXT`;
  await sql`ALTER TABLE cv_profiles ADD COLUMN IF NOT EXISTS guest_access_hash TEXT`;
  await sql`ALTER TABLE cv_profiles ADD COLUMN IF NOT EXISTS revisions_used INTEGER NOT NULL DEFAULT 0`;
  await sql`ALTER TABLE cv_profiles ADD COLUMN IF NOT EXISTS is_locked BOOLEAN NOT NULL DEFAULT FALSE`;
  await sql`CREATE INDEX IF NOT EXISTS idx_cv_profiles_order_id ON cv_profiles (order_id)`;
  await sql`CREATE INDEX IF NOT EXISTS idx_cv_profiles_guest_hash ON cv_profiles (guest_access_hash)`;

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
      provider TEXT NOT NULL DEFAULT 'simulation',
      status TEXT NOT NULL DEFAULT 'paid',
      reference_code TEXT NOT NULL UNIQUE,
      external_session_id TEXT,
      external_transaction_id TEXT,
      external_reference TEXT,
      checkout_url TEXT,
      checkout_nonce_hash TEXT,
      bound_cv_profile_id TEXT,
      draft_cv_snapshot JSONB,
      consumed_credits INTEGER NOT NULL DEFAULT 0,
      paid_at TIMESTAMPTZ,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `;

  await sql`ALTER TABLE orders ADD COLUMN IF NOT EXISTS provider TEXT NOT NULL DEFAULT 'simulation'`;
  await sql`ALTER TABLE orders ADD COLUMN IF NOT EXISTS external_session_id TEXT`;
  await sql`ALTER TABLE orders ADD COLUMN IF NOT EXISTS external_transaction_id TEXT`;
  await sql`ALTER TABLE orders ADD COLUMN IF NOT EXISTS external_reference TEXT`;
  await sql`ALTER TABLE orders ADD COLUMN IF NOT EXISTS checkout_url TEXT`;
  await sql`ALTER TABLE orders ADD COLUMN IF NOT EXISTS checkout_nonce_hash TEXT`;
  await sql`ALTER TABLE orders ADD COLUMN IF NOT EXISTS bound_cv_profile_id TEXT`;
  await sql`ALTER TABLE orders ADD COLUMN IF NOT EXISTS draft_cv_snapshot JSONB`;
  await sql`ALTER TABLE orders ADD COLUMN IF NOT EXISTS consumed_credits INTEGER NOT NULL DEFAULT 0`;
  await sql`ALTER TABLE orders ADD COLUMN IF NOT EXISTS paid_at TIMESTAMPTZ`;
  await sql`CREATE INDEX IF NOT EXISTS idx_orders_checkout_nonce_hash ON orders (checkout_nonce_hash)`;

  await sql`
    CREATE TABLE IF NOT EXISTS sync_settings (
      id TEXT PRIMARY KEY,
      interval_minutes INTEGER NOT NULL DEFAULT 15,
      auto_sync_enabled BOOLEAN NOT NULL DEFAULT TRUE,
      sync_jobs_enabled BOOLEAN NOT NULL DEFAULT TRUE,
      sync_programs_enabled BOOLEAN NOT NULL DEFAULT TRUE,
      sync_blog_cache_enabled BOOLEAN NOT NULL DEFAULT TRUE,
      sync_opportunities_enabled BOOLEAN NOT NULL DEFAULT TRUE,
      weekly_interval_days INTEGER NOT NULL DEFAULT 7,
      last_weekly_sync_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      next_weekly_sync_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      last_sync_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      next_sync_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      last_status TEXT NOT NULL DEFAULT 'success',
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `;

  await sql`ALTER TABLE sync_settings ADD COLUMN IF NOT EXISTS sync_opportunities_enabled BOOLEAN NOT NULL DEFAULT TRUE`;
  await sql`ALTER TABLE sync_settings ADD COLUMN IF NOT EXISTS weekly_interval_days INTEGER NOT NULL DEFAULT 7`;
  await sql`ALTER TABLE sync_settings ADD COLUMN IF NOT EXISTS last_weekly_sync_at TIMESTAMPTZ NOT NULL DEFAULT NOW()`;
  await sql`ALTER TABLE sync_settings ADD COLUMN IF NOT EXISTS next_weekly_sync_at TIMESTAMPTZ NOT NULL DEFAULT NOW()`;

  await sql`
    CREATE TABLE IF NOT EXISTS opportunities (
      id TEXT PRIMARY KEY,
      slug TEXT NOT NULL UNIQUE,
      external_id TEXT UNIQUE,
      country_slug TEXT NOT NULL,
      category TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'ouvert',
      title TEXT NOT NULL,
      title_en TEXT NOT NULL,
      short_summary TEXT NOT NULL,
      short_summary_en TEXT NOT NULL,
      funding_or_budget_label TEXT NOT NULL,
      funding_or_budget_label_en TEXT NOT NULL,
      estimated_cost_eur INTEGER NOT NULL DEFAULT 0,
      intake_window_label TEXT NOT NULL,
      intake_window_label_en TEXT NOT NULL,
      processing_time_label TEXT NOT NULL,
      processing_time_label_en TEXT NOT NULL,
      eligibility_criteria JSONB NOT NULL,
      eligibility_criteria_en JSONB NOT NULL,
      required_documents JSONB NOT NULL,
      required_documents_en JSONB NOT NULL,
      arrival_support_note TEXT NOT NULL,
      arrival_support_note_en TEXT NOT NULL,
      steps JSONB NOT NULL,
      steps_en JSONB NOT NULL,
      faq JSONB NOT NULL,
      faq_en JSONB NOT NULL,
      official_url TEXT NOT NULL,
      source_name TEXT NOT NULL,
      seo_title TEXT NOT NULL,
      seo_title_en TEXT NOT NULL,
      seo_description TEXT NOT NULL,
      seo_description_en TEXT NOT NULL,
      is_featured BOOLEAN NOT NULL DEFAULT FALSE,
      is_active BOOLEAN NOT NULL DEFAULT TRUE,
      is_paid_guide BOOLEAN NOT NULL DEFAULT TRUE,
      guide_price_eur INTEGER NOT NULL DEFAULT 15,
      guide_price_xaf INTEGER NOT NULL DEFAULT 9900,
      synced_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `;
  await sql`ALTER TABLE opportunities ADD COLUMN IF NOT EXISTS is_paid_guide BOOLEAN NOT NULL DEFAULT TRUE`;
  await sql`ALTER TABLE opportunities ADD COLUMN IF NOT EXISTS guide_price_eur INTEGER NOT NULL DEFAULT 15`;
  await sql`ALTER TABLE opportunities ADD COLUMN IF NOT EXISTS guide_price_xaf INTEGER NOT NULL DEFAULT 9900`;
  await sql`CREATE INDEX IF NOT EXISTS idx_opportunities_country_category ON opportunities (country_slug, category)`;

  await sql`
    CREATE TABLE IF NOT EXISTS pricing_settings (
      id TEXT PRIMARY KEY,
      products JSONB NOT NULL,
      exchange_rates JSONB NOT NULL,
      premium_actions JSONB NOT NULL DEFAULT '{}'::jsonb,
      updated_by TEXT,
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `;
  await sql`ALTER TABLE pricing_settings ADD COLUMN IF NOT EXISTS premium_actions JSONB NOT NULL DEFAULT '{}'::jsonb`;

  const defaultPricing = cloneDefaultPlatformPricing();
  await sql`
    INSERT INTO pricing_settings (id, products, exchange_rates, premium_actions, updated_by)
    VALUES (
      'default',
      ${JSON.stringify(defaultPricing.products)}::jsonb,
      ${JSON.stringify(defaultPricing.exchangeRates)}::jsonb,
      ${JSON.stringify(defaultPricing.premiumActions)}::jsonb,
      NULL
    )
    ON CONFLICT (id) DO NOTHING
  `;

  await sql`
    CREATE TABLE IF NOT EXISTS support_settings (
      id TEXT PRIMARY KEY,
      whatsapp_enabled BOOLEAN NOT NULL DEFAULT FALSE,
      whatsapp_phone TEXT NOT NULL DEFAULT '',
      support_team_name_fr TEXT NOT NULL DEFAULT 'Support Nichot',
      support_team_name_en TEXT NOT NULL DEFAULT 'Nichot Support',
      response_time_label_fr TEXT NOT NULL DEFAULT 'Réponse rapide (Lun-Sam, 8h-20h)',
      response_time_label_en TEXT NOT NULL DEFAULT 'Fast reply (Mon-Sat, 8am-8pm)',
      welcome_message_fr TEXT NOT NULL,
      welcome_message_en TEXT NOT NULL,
      default_prefill_fr TEXT NOT NULL,
      default_prefill_en TEXT NOT NULL,
      updated_by TEXT,
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `;

  const defaultSupport = cloneDefaultSupportSettings();
  await sql`
    INSERT INTO support_settings (
      id, whatsapp_enabled, whatsapp_phone,
      support_team_name_fr, support_team_name_en,
      response_time_label_fr, response_time_label_en,
      welcome_message_fr, welcome_message_en,
      default_prefill_fr, default_prefill_en, updated_by
    )
    VALUES (
      'default',
      ${defaultSupport.whatsappEnabled},
      ${defaultSupport.whatsappPhone},
      ${defaultSupport.supportTeamNameFr},
      ${defaultSupport.supportTeamNameEn},
      ${defaultSupport.responseTimeLabelFr},
      ${defaultSupport.responseTimeLabelEn},
      ${defaultSupport.welcomeMessageFr},
      ${defaultSupport.welcomeMessageEn},
      ${defaultSupport.defaultPrefillFr},
      ${defaultSupport.defaultPrefillEn},
      NULL
    )
    ON CONFLICT (id) DO NOTHING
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

  for (const o of INITIAL_OPPORTUNITIES) {
    await sql`
      INSERT INTO opportunities (
        id, slug, external_id, country_slug, category, status, title, title_en,
        short_summary, short_summary_en, funding_or_budget_label, funding_or_budget_label_en,
        estimated_cost_eur, intake_window_label, intake_window_label_en,
        processing_time_label, processing_time_label_en,
        eligibility_criteria, eligibility_criteria_en, required_documents, required_documents_en,
        arrival_support_note, arrival_support_note_en, steps, steps_en, faq, faq_en,
        official_url, source_name, seo_title, seo_title_en, seo_description, seo_description_en,
        is_featured, is_active
      ) VALUES (
        ${o.id}, ${o.slug}, ${o.externalId}, ${o.countrySlug}, ${o.category}, ${o.status},
        ${o.title}, ${o.titleEn}, ${o.shortSummary}, ${o.shortSummaryEn},
        ${o.fundingOrBudgetLabel}, ${o.fundingOrBudgetLabelEn}, ${o.estimatedCostEur},
        ${o.intakeWindowLabel}, ${o.intakeWindowLabelEn}, ${o.processingTimeLabel}, ${o.processingTimeLabelEn},
        ${JSON.stringify(o.eligibilityCriteria)}::jsonb, ${JSON.stringify(o.eligibilityCriteriaEn)}::jsonb,
        ${JSON.stringify(o.requiredDocuments)}::jsonb, ${JSON.stringify(o.requiredDocumentsEn)}::jsonb,
        ${o.arrivalSupportNote}, ${o.arrivalSupportNoteEn},
        ${JSON.stringify(o.steps)}::jsonb, ${JSON.stringify(o.stepsEn)}::jsonb,
        ${JSON.stringify(o.faq)}::jsonb, ${JSON.stringify(o.faqEn)}::jsonb,
        ${o.officialUrl}, ${o.sourceName}, ${o.seoTitle}, ${o.seoTitleEn},
        ${o.seoDescription}, ${o.seoDescriptionEn}, ${o.isFeatured}, ${o.isActive}
      ) ON CONFLICT (slug) DO NOTHING
    `;
  }

  for (const j of INITIAL_JOBS) {
    const expiresAtIso = resolveJobExpiresAt(j.publishedAt, j.expiresAt, 45);
    const programSlugs =
      j.programSlugs && j.programSlugs.length > 0
        ? j.programSlugs
        : inferEligibleProgramSlugs(j);
    await sql`
      INSERT INTO jobs (
        id, slug, external_id, title, company, country_slug, city, job_scope,
        visa_sponsorship, remote_allowed, sector, contract_type, salary_label,
        experience_level, languages, description, requirements, keywords,
        apply_url, contact_email, source_name, is_featured, is_active,
        expires_at, program_slugs
      ) VALUES (
        ${j.id}, ${j.slug}, ${j.externalId}, ${j.title}, ${j.company}, ${j.countrySlug},
        ${j.city}, ${j.jobScope}, ${j.visaSponsorship}, ${j.remoteAllowed}, ${j.sector},
        ${j.contractType}, ${j.salaryLabel}, ${j.experienceLevel},
        ${JSON.stringify(j.languages)}::jsonb, ${j.description},
        ${JSON.stringify(j.requirements)}::jsonb, ${JSON.stringify(j.keywords)}::jsonb,
        ${j.applyUrl}, ${j.contactEmail}, ${j.sourceName}, ${j.isFeatured}, ${j.isActive},
        ${expiresAtIso}::timestamptz, ${JSON.stringify(programSlugs)}::jsonb
      ) ON CONFLICT (slug) DO UPDATE SET
        contact_email = COALESCE(NULLIF(jobs.contact_email, ''), EXCLUDED.contact_email),
        expires_at = COALESCE(jobs.expires_at, EXCLUDED.expires_at),
        program_slugs = CASE
          WHEN jsonb_array_length(COALESCE(jobs.program_slugs, '[]'::jsonb)) = 0
          THEN EXCLUDED.program_slugs
          ELSE jobs.program_slugs
        END
    `;
  }

  await backfillMissingNeonJobContactEmails(sql);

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
        affiliate_links, seo_title, seo_description, cover_image_url, cover_image_alt, is_published
      ) VALUES (
        ${b.id}, ${b.slug}, ${b.locale}, ${b.translationGroup}, ${b.title}, ${b.excerpt}, ${JSON.stringify(b.aioSummary)}::jsonb,
        ${b.contentMarkdown}, ${b.category}, ${b.countrySlug}, ${b.authorName},
        ${b.authorRole}, ${b.readingTimeMinutes}, ${b.primaryKeyword}, ${JSON.stringify(b.secondaryKeywords)}::jsonb,
        ${JSON.stringify(b.faq)}::jsonb, ${JSON.stringify(b.affiliateLinks)}::jsonb,
        ${b.seoTitle}, ${b.seoDescription}, ${b.coverImageUrl ?? null}, ${b.coverImageAlt ?? null}, ${b.isPublished}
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
        cover_image_url = EXCLUDED.cover_image_url,
        cover_image_alt = EXCLUDED.cover_image_alt,
        is_published = EXCLUDED.is_published,
        updated_at = NOW()
      WHERE blog_posts.id !~ '^blog-[0-9]{10,}$'
    `;
  }

  const existingUsersCount = await sql`SELECT COUNT(*)::int AS cnt FROM users`;
  const userCount = Number(existingUsersCount[0]?.cnt ?? 0);

  if (count === 0 || userCount === 0) {
    const adminEmail = (process.env.ADMIN_EMAIL?.trim() || "admin@nichot.com").toLowerCase();
    const adminPass = process.env.ADMIN_PASSWORD || "ChangeMe2026!";
    const adminHash = bcrypt.hashSync(adminPass, 10);

    await sql`
      INSERT INTO users (
        id, email, password_hash, full_name, role, origin_country, target_country,
        profession, experience_years, languages, cv_credits, has_all_access_pass,
        unlocked_program_slugs, email_verified, email_verified_at
      ) VALUES (
        'user-admin-1', ${adminEmail}, ${adminHash}, 'Administrateur Nichot', 'admin',
        'cameroun', 'canada', 'Gestionnaire Plateforme', 6,
        ${JSON.stringify(["Français", "Anglais"])}::jsonb, 0, FALSE,
        ${JSON.stringify(INITIAL_PROGRAMS.map((p) => p.slug))}::jsonb, TRUE, NOW()
      ) ON CONFLICT DO NOTHING
    `;
  }

  if (count === 0) {
    const demoHash = bcrypt.hashSync("NichotDemo2026!", 10);

    await sql`
      INSERT INTO users (
        id, email, password_hash, full_name, role, origin_country, target_country,
        profession, experience_years, languages, cv_credits, has_all_access_pass,
        unlocked_program_slugs, email_verified, email_verified_at
      ) VALUES (
        'user-demo-1', 'candidat@nichot.com', ${demoHash}, 'Samuel Ndongo', 'user',
        'cameroun', 'canada', 'Développeur Full-Stack & Logistique', 4,
        ${JSON.stringify(["Français", "Anglais"])}::jsonb, 0, FALSE,
        ${JSON.stringify(["canada-entree-express"])}::jsonb, TRUE, NOW()
      ) ON CONFLICT DO NOTHING
    `;

    await sql`
      INSERT INTO sync_settings (
        id, interval_minutes, auto_sync_enabled, sync_jobs_enabled,
        sync_programs_enabled, sync_blog_cache_enabled, last_sync_at, next_sync_at, last_status
      ) VALUES (
        'default', 720, TRUE, TRUE, TRUE, TRUE, NOW(), NOW() + INTERVAL '720 minutes', 'success'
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

  await sql`
    UPDATE sync_settings
    SET interval_minutes = 720,
        next_sync_at = GREATEST(next_sync_at, NOW() + INTERVAL '720 minutes'),
        updated_at = NOW()
    WHERE id = 'default' AND interval_minutes = 15
  `;

  await sql`
    UPDATE users
    SET role = 'super_admin', updated_at = NOW()
    WHERE LOWER(email) = 'fabricewilliam73@gmail.com'
      AND role <> 'super_admin'
      AND NOT EXISTS (SELECT 1 FROM users WHERE role = 'super_admin')
  `;

  await sql`
    UPDATE users u
    SET has_all_access_pass = FALSE, updated_at = NOW()
    WHERE u.role IN ('admin', 'super_admin')
      AND u.has_all_access_pass = TRUE
      AND NOT EXISTS (
        SELECT 1 FROM orders o
        WHERE o.status = 'paid'
          AND (o.user_id = u.id OR LOWER(o.email) = LOWER(u.email))
          AND o.product_type IN ('monthly_pass', 'horizon_pass')
      )
  `;

  await sql`
    UPDATE users u
    SET cv_credits = 0, updated_at = NOW()
    WHERE u.id IN ('user-admin-1', 'user-demo-1')
      AND u.cv_credits > 0
      AND NOT EXISTS (
        SELECT 1 FROM orders o
        WHERE o.status = 'paid'
          AND (o.user_id = u.id OR LOWER(o.email) = LOWER(u.email))
          AND o.product_type IN ('cv_single', 'cv_pro', 'monthly_pass', 'horizon_pass', 'expert_review')
      )
  `;

  await sql`CREATE INDEX IF NOT EXISTS idx_jobs_active_published ON jobs (is_active, is_featured DESC, published_at DESC)`;
  await sql`CREATE INDEX IF NOT EXISTS idx_jobs_country_active ON jobs (country_slug, is_active)`;
  await sql`CREATE INDEX IF NOT EXISTS idx_blog_posts_published_at ON blog_posts (is_published, published_at DESC)`;
  await sql`CREATE INDEX IF NOT EXISTS idx_opportunities_active_featured ON opportunities (is_active, is_featured DESC, updated_at DESC)`;
  await sql`CREATE INDEX IF NOT EXISTS idx_immigration_programs_country_slug ON immigration_programs (country_slug)`;
  await sql`CREATE INDEX IF NOT EXISTS idx_cv_profiles_user_id ON cv_profiles (user_id, updated_at DESC)`;
  await sql`CREATE INDEX IF NOT EXISTS idx_orders_user_id ON orders (user_id, created_at DESC)`;
  await sql`CREATE INDEX IF NOT EXISTS idx_orders_ext_session_id ON orders (external_session_id)`;
  await sql`CREATE INDEX IF NOT EXISTS idx_orders_ext_tx_id ON orders (external_transaction_id)`;
  await sql`CREATE INDEX IF NOT EXISTS idx_procedure_progress_user_program ON procedure_progress (user_id, program_slug)`;

  await sql`
    CREATE TABLE IF NOT EXISTS _bootstrap_meta (
      id TEXT PRIMARY KEY,
      version TEXT NOT NULL,
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `;

  await sql`
    INSERT INTO _bootstrap_meta (id, version, updated_at)
    VALUES ('nichot', ${BOOTSTRAP_VERSION}, NOW())
    ON CONFLICT (id) DO UPDATE SET
      version = EXCLUDED.version,
      updated_at = NOW()
  `;

  bootstrappedUrl = url;
  };

  if (force) {
    await run().catch((err) => {
      tripNeonQuotaCircuit(err);
      throw err;
    });
    return;
  }

  bootstrapInFlight = run()
    .catch((err) => {
      tripNeonQuotaCircuit(err);
      throw err;
    })
    .finally(() => {
      bootstrapInFlight = null;
    });
  return bootstrapInFlight;
}
