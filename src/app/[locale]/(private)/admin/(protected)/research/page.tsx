import { and, desc, eq, isNotNull, isNull, sql } from "drizzle-orm";
import { dbApp } from "@/db/app";
import { analystProfile } from "@/db/schema/accounts";
import { company, security } from "@/db/schema/market";
import { researchDraft } from "@/db/schema/research";
import { ResearchList } from "@/components/research";
import { requirePageRole } from "@/lib/auth/guards";
import { localePath } from "@/lib/auth/paths";
import { requestResearchDraft, reconcileResearchDraft } from "@/lib/research/actions";
import { privatePageMetadata } from "@/components/accounts/private-page-metadata";
import { ARABIC_GENERATION_APPROVED } from "@/lib/research/prompt";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  return privatePageMetadata((await params).locale, "Research drafts");
}

export default async function ResearchPage({ params }: { params: Promise<{ locale: string }> }) {
  const locale = (await params).locale === "en" ? "en" : "ar";
  const context = await requirePageRole(locale, localePath(locale, "/admin/research"));

  const rows = await dbApp
    .select({
      id: researchDraft.id,
      ticker: security.ticker,
      companyName: company.name,
      coverageAnalystId: security.coverage_analyst_id,
      state: researchDraft.state,
      createdAt: researchDraft.created_at,
      requestedBy: sql<string | null>`(
        select coalesce(nullif(u.full_name, ''), u.email)
        from app.research_review_event e
        join app.users u on u.id = e.actor_id
        where e.draft_id = ${researchDraft.id} and e.to_state = 'requested'
        order by e.occurred_at asc
        limit 1
      )`,
      publication: sql<string | null>`(select kind from app.research_publication_current where draft_id=${researchDraft.id})`,
      issues: researchDraft.validation_results,
    })
    .from(researchDraft)
    .innerJoin(security, eq(security.id, researchDraft.security_id))
    .innerJoin(company, eq(company.id, security.company_id))
    .orderBy(desc(researchDraft.created_at))
    .limit(100);

  const securities = await dbApp
    .select({ id: security.id, ticker: security.ticker, companyName: company.name })
    .from(security)
    .innerJoin(company, eq(company.id, security.company_id))
    .where(and(eq(security.in_universe, true), eq(security.is_demo, false), isNotNull(security.coverage_analyst_id)));

  const [missingCoverage] = await dbApp
    .select({ count: sql<number>`count(*)::int` })
    .from(security)
    .where(and(eq(security.in_universe, true), eq(security.is_demo, false), isNull(security.coverage_analyst_id)));

  const [analyst] = await dbApp
    .select({ id: analystProfile.id })
    .from(analystProfile)
    .where(and(eq(analystProfile.user_id, context.user.id), eq(analystProfile.active, true)));

  return (
    <ResearchList
      locale={locale}
      generationApproved={ARABIC_GENERATION_APPROVED}
      currentAnalystId={analyst?.id ?? null}
      missingCoverageCount={missingCoverage?.count ?? 0}
      rows={rows.map(row => ({
        id: row.id,
        ticker: row.ticker,
        companyName: row.companyName,
        coverageAnalystId: row.coverageAnalystId,
        state: row.state,
        requestedBy: row.requestedBy,
        createdAt: row.createdAt,
        publication: row.publication,
        blocks: row.issues.filter(i => i.severity === "block").length,
      }))}
      securities={securities}
      requestAction={requestResearchDraft}
      reconcileAction={context.user.role === "admin" ? reconcileResearchDraft : undefined}
      settingsHref={context.user.role === "admin" ? "/admin/research/settings" : null}
    />
  );
}
