import { and, asc, eq } from "drizzle-orm";
import { notFound } from "next/navigation";
import { z } from "zod";
import { dbApp } from "@/db/app";
import { company, security } from "@/db/schema/market";
import { researchDraft, researchPacket, researchRefresh, researchReviewEvent, researchSetting } from "@/db/schema/research";
import { analystProfile, users } from "@/db/schema/accounts";
import { ResearchReview } from "@/components/research";
import { requirePageRole } from "@/lib/auth/guards";
import { localePath } from "@/lib/auth/paths";
import {
  startResearchReview,
  saveResearchEdits,
  saveAndApproveResearchDraft,
  transitionResearchDraft,
  regenerateResearchDraft,
  confirmResearchAnalystView,
  changeResearchPublication,
} from "@/lib/research/actions";
import { readApprovedAnalystView } from "@/lib/research/stale-store";
import { privatePageMetadata } from "@/components/accounts/private-page-metadata";
import { PublicationControls } from "@/components/research/PublicationControls";
import { currentPublication } from "@/lib/research/publication";
import { PUBLIC_RESEARCH_COPY_APPROVED } from "@/lib/research/publication-policy";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  return privatePageMetadata((await params).locale, "Review research");
}

export default async function ReviewPage({ params }: { params: Promise<{ locale: string; id: string }> }) {
  const route = await params;
  const locale = route.locale === "en" ? "en" : "ar";
  const context = await requirePageRole(locale, localePath(locale, `/admin/research/${route.id}`));
  if (!z.uuid().safeParse(route.id).success) notFound();

  const [result] = await dbApp
    .select({
      draft: researchDraft,
      packet: researchPacket.payload,
      packetBuiltAt: researchPacket.built_at,
      changes: researchRefresh.changes,
      ticker: security.ticker,
      companyName: company.name,
    })
    .from(researchDraft)
    .innerJoin(researchPacket, eq(researchPacket.id, researchDraft.packet_id))
    .innerJoin(security, eq(security.id, researchDraft.security_id))
    .innerJoin(company, eq(company.id, security.company_id))
    .leftJoin(researchRefresh, eq(researchRefresh.draft_id, researchDraft.id))
    .where(eq(researchDraft.id, route.id));
  if (!result) notFound();

  const [analyst] = await dbApp
    .select({ id: analystProfile.id })
    .from(analystProfile)
    .where(and(eq(analystProfile.user_id, context.user.id), eq(analystProfile.active, true)));

  const draft = result.draft;

  const [requestEvent] = await dbApp
    .select({
      fullName: users.full_name,
      email: users.email,
      occurredAt: researchReviewEvent.occurred_at,
    })
    .from(researchReviewEvent)
    .leftJoin(users, eq(users.id, researchReviewEvent.actor_id))
    .where(and(eq(researchReviewEvent.draft_id, draft.id), eq(researchReviewEvent.to_state, "requested")))
    .orderBy(asc(researchReviewEvent.occurred_at))
    .limit(1);

  const previousId = draft.previous_draft_id;
  const [baseline] =
    result.changes && previousId
      ? await dbApp.select({ text: researchDraft.analyst_text }).from(researchDraft).where(eq(researchDraft.id, previousId))
      : [];
  const view = draft.state === "approved" ? await readApprovedAnalystView(draft.id) : null;
  const publication = view && analyst && context.user.role === "admin" ? await currentPublication(draft.security_id) : undefined;
  const [gate] =
    publication !== undefined
      ? await dbApp.select({ enabled: researchSetting.ai_research_publishing }).from(researchSetting).where(eq(researchSetting.id, 1))
      : [];
  const kind =
    publication === undefined
      ? null
      : !publication || publication.kind === "withdrawn"
        ? "published"
        : publication.draft_id === draft.id
          ? "withdrawn"
          : publication.draft_id === previousId && result.changes
            ? "updated"
            : null;

  const estimatedTokens =
    draft.input_tokens + draft.output_tokens > 0
      ? draft.input_tokens + draft.output_tokens
      : draft.reserved_tokens > 0
        ? draft.reserved_tokens
        : null;

  return (
    <>
      <ResearchReview
        key={`${draft.id}:${draft.text_hash}:${draft.state}`}
        locale={locale}
        draft={draft}
        packet={result.packet}
        meta={{
          ticker: result.ticker,
          companyName: result.companyName,
          requestedBy: requestEvent?.fullName || requestEvent?.email || null,
          requestedAt: requestEvent?.occurredAt ?? draft.created_at,
          packetBuiltAt: result.packetBuiltAt,
          model: draft.model_version ? `${draft.model ?? ""} (${draft.model_version})`.trim() : draft.model,
          estimatedTokens,
        }}
        activeAnalyst={!!analyst}
        revision={baseline?.text && result.changes ? { previous: baseline.text, changes: result.changes } : undefined}
        analystViewReview={
          view
            ? {
                required: view.analyst_view_review_required,
                runId: view.clear_run_id,
                clearAction: confirmResearchAnalystView,
              }
            : undefined
        }
        saveAction={saveResearchEdits}
        saveAndApproveAction={saveAndApproveResearchDraft}
        autoStartReviewAction={startResearchReview}
        transitionAction={transitionResearchDraft}
        regenerateAction={regenerateResearchDraft}
      />
      {kind && (
        <PublicationControls
          kind={kind}
          locale={locale}
          draftId={draft.id}
          enabled={!!gate?.enabled && PUBLIC_RESEARCH_COPY_APPROVED}
          action={changeResearchPublication}
        />
      )}
    </>
  );
}
