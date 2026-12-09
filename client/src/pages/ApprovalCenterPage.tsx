import { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  XCircle,
  UploadCloud,
  Lock,
  AlertCircle,
  ArrowRight,
  UserCheck,
  Clock,
  FileCheck2,
  ShieldCheck,
} from 'lucide-react';
import { apiRequest } from '../api/client';
import { Promotion, ValidationReport } from '../types';
import { StatusBadge } from '../components/StatusBadge';
import { ValidationPanel } from '../components/ValidationPanel';
import { ChannelAdPreview } from '../components/ChannelAdPreview';
import { useAuth } from '../context/AuthContext';
import { useExperience } from '../context/ExperienceContext';

type QueueTab = 'Pending Approval' | 'Approved' | 'Rejected' | 'Published';

const LIFECYCLE_STAGES = [
  'Draft',
  'Validation',
  'Pending Approval',
  'Approved / Rejected',
  'Published',
] as const;

function getStageIndex(status: Promotion['status']): number {
  switch (status) {
    case 'Draft':
      return 0;
    case 'Validated':
    case 'Validation Failed':
      return 1;
    case 'Pending Approval':
      return 2;
    case 'Approved':
    case 'Rejected':
      return 3;
    case 'Published':
      return 4;
    default:
      return 0;
  }
}

export function ApprovalCenterPage() {
  const { user } = useAuth();
  const { triggerWorkflowEvent } = useExperience();
  const [promotions, setPromotions] = useState<Promotion[]>([]);
  const [selected, setSelected] = useState<Promotion | null>(null);
  const [validation, setValidation] = useState<ValidationReport | null>(null);
  const [tab, setTab] = useState<QueueTab>('Pending Approval');
  const [rejectReason, setRejectReason] = useState('');
  const [approvalNote, setApprovalNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const loadPromotions = async () => {
    const res = await apiRequest<{ promotions: Promotion[] }>('/promotions');
    setPromotions(res.promotions);
    const matching = res.promotions.filter((p) => p.status === tab);
    if (matching.length > 0) {
      await selectPromotion(matching[0]);
    } else {
      setSelected(null);
      setValidation(null);
    }
  };

  const selectPromotion = async (promo: Promotion) => {
    setSelected(promo);
    setRejectReason('');
    setApprovalNote('');
    const detail = await apiRequest<{ latestValidation: ValidationReport | null }>(
      `/promotions/${encodeURIComponent(promo.campaignId)}`
    );
    setValidation(detail.latestValidation);
  };

  useEffect(() => {
    loadPromotions();
  }, [tab]);

  const filtered = promotions.filter((p) => p.status === tab);

  const queueStats = useMemo(
    () => [
      {
        key: 'Pending Approval' as QueueTab,
        label: 'Pending Approval',
        count: promotions.filter((p) => p.status === 'Pending Approval').length,
        sub: 'Awaiting manager decision',
        icon: Clock,
        tone: 'bg-[#352B1D] text-[#FBBF24] border-[#FBBF24]/35',
      },
      {
        key: 'Approved' as QueueTab,
        label: 'Approved',
        count: promotions.filter((p) => p.status === 'Approved').length,
        sub: 'Ready for library publish',
        icon: CheckCircle2,
        tone: 'bg-[#143835] text-[#34D399] border-[#34D399]/35',
      },
      {
        key: 'Rejected' as QueueTab,
        label: 'Rejected',
        count: promotions.filter((p) => p.status === 'Rejected').length,
        sub: 'Returned with feedback',
        icon: XCircle,
        tone: 'bg-[#3A212C] text-[#F87171] border-[#F87171]/35',
      },
      {
        key: 'Published' as QueueTab,
        label: 'Published',
        count: promotions.filter((p) => p.status === 'Published').length,
        sub: 'Archived in library',
        icon: FileCheck2,
        tone: 'bg-[#536BFF]/20 text-[#8294FF] border-[#536BFF]/40',
      },
    ],
    [promotions]
  );

  const canActOnBranch = (branchId: string) =>
    user?.role === 'branch_manager' && user.assignedBranchIds.includes(branchId);

  const canPublish = (p: Promotion) =>
    p.status === 'Approved' &&
    (user?.role === 'administrator' ||
      (user?.role === 'branch_manager' && user.assignedBranchIds.includes(p.branchId)));

  const handleApprove = async () => {
    if (!selected) return;
    setBusy(true);
    setFeedback(null);
    try {
      await apiRequest(`/promotions/${encodeURIComponent(selected.campaignId)}/approve`, {
        method: 'POST',
        body: JSON.stringify({ note: approvalNote }),
      });
      setFeedback({
        type: 'success',
        text: `Promotion ${selected.campaignId} approved and moved to Approved queue.`,
      });
      triggerWorkflowEvent({
        event: 'approved',
        tone: 'success',
        title: 'Campaign Approved',
        message: `${selected.campaignId} verified and ready to publish.`,
        dedupeKey: `approve-${selected.campaignId}`,
        linkTo: '/library',
      });
      await loadPromotions();
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Approval failed.',
      });
    } finally {
      setBusy(false);
    }
  };

  const handleReject = async () => {
    if (!selected) return;
    setBusy(true);
    setFeedback(null);
    try {
      await apiRequest(`/promotions/${encodeURIComponent(selected.campaignId)}/reject`, {
        method: 'POST',
        body: JSON.stringify({ reason: rejectReason }),
      });
      setFeedback({
        type: 'success',
        text: `Promotion ${selected.campaignId} rejected and returned to creator.`,
      });
      triggerWorkflowEvent({
        event: 'rejected',
        tone: 'error',
        title: 'Campaign Rejected',
        message: `${selected.campaignId} returned for revision.`,
        dedupeKey: `reject-${selected.campaignId}`,
      });
      await loadPromotions();
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Rejection failed.',
      });
    } finally {
      setBusy(false);
    }
  };

  const handlePublish = async () => {
    if (!selected) return;
    setBusy(true);
    setFeedback(null);
    try {
      await apiRequest(`/promotions/${encodeURIComponent(selected.campaignId)}/publish`, {
        method: 'POST',
      });
      setFeedback({
        type: 'success',
        text: `Promotion ${selected.campaignId} published to Promotion Library.`,
      });
      triggerWorkflowEvent({
        event: 'published',
        tone: 'success',
        title: 'Campaign Published',
        message: `${selected.campaignId} archived in the Promotion Library.`,
        dedupeKey: `publish-${selected.campaignId}`,
        linkTo: '/library',
      });
      await loadPromotions();
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Publishing failed.',
      });
    } finally {
      setBusy(false);
    }
  };

  const selectedStageIdx = selected ? getStageIndex(selected.status) : -1;

  return (
    <div className="space-y-6">
      {/* Visual Workflow Pipeline */}
      <section className="bg-gradient-to-r from-[#1B2943] via-[#192844] to-[#223351] border border-[#8294FF]/25 rounded-2xl p-4 sm:p-5 shadow-card animate-fade-up">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-3.5">
          <div>
            <h2 className="text-sm font-semibold text-[#F1F4FF] flex items-center gap-2">
              <UserCheck className="w-4 h-4 text-[#8294FF]" />
              Governance & Approval Pipeline
            </h2>
            <p className="text-xs text-[#A8B4CD] mt-0.5">
              Branch-scoped review workflow enforcing validation passes before manager sign-off
            </p>
          </div>
          <span className="px-3 py-1 rounded-lg bg-[#111B32] border border-[#8294FF]/25 text-[11px] font-medium text-[#8294FF]">
            {user?.role === 'branch_manager'
              ? `Assigned Branches: ${user.assignedBranchIds.join(', ') || 'None'}`
              : 'Governance Overview'}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-5 gap-2.5 items-center">
          {LIFECYCLE_STAGES.map((stage, idx) => {
            const active = selectedStageIdx === idx;
            const passed = selectedStageIdx > idx;
            const isRejectedStage = selected?.status === 'Rejected' && idx === 3;
            return (
              <div key={stage} className="flex items-center gap-2">
                <div
                  className={`flex-1 rounded-xl px-3.5 py-2.5 border transition-all duration-200 ${
                    isRejectedStage
                      ? 'bg-[#3A212C] border-[#F87171]/60 text-[#F87171]'
                      : active
                      ? 'bg-gradient-to-r from-[#536BFF]/30 to-[#223351] border-[#687EFF] text-[#F1F4FF] shadow-[0_0_20px_rgba(83,107,255,0.3)]'
                      : passed
                      ? 'bg-[#143835]/80 border-[#34D399]/35 text-[#34D399]'
                      : 'bg-[#111B32]/80 border-[#8294FF]/20 text-[#A8B4CD]'
                  }`}
                >
                  <span className="text-[10px] font-mono uppercase opacity-80 block">
                    Stage 0{idx + 1}
                  </span>
                  <span className="text-xs font-semibold block truncate">{stage}</span>
                </div>
                {idx < LIFECYCLE_STAGES.length - 1 && (
                  <ArrowRight className="hidden lg:block w-3.5 h-3.5 text-[#8294FF]/50 shrink-0" />
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Interactive Approval Statistics / Queue Tabs */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {queueStats.map((item, i) => {
          const Icon = item.icon;
          const isActive = tab === item.key;
          return (
            <button
              key={item.key}
              type="button"
              onClick={() => setTab(item.key)}
              style={{ animationDelay: `${i * 50}ms` }}
              className={`animate-fade-up card-interactive text-left rounded-xl p-4 sm:p-5 border shadow-card flex items-center justify-between gap-3 ${
                isActive
                  ? 'bg-gradient-to-br from-[#536BFF]/25 to-[#223351] border-[#687EFF] shadow-[0_0_26px_rgba(83,107,255,0.3)]'
                  : 'bg-gradient-to-br from-[#1B2943] to-[#223351]/85 border-[#8294FF]/20'
              }`}
            >
              <div>
                <p className="text-xs font-medium text-[#A8B4CD]">{item.label}</p>
                <p className="font-display text-3xl font-bold text-[#F1F4FF] mt-1">{item.count}</p>
                <p className="text-[11px] text-[#A8B4CD]/80 mt-0.5">{item.sub}</p>
              </div>
              <div
                className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 ${item.tone}`}
              >
                <Icon className="w-5 h-5" />
              </div>
            </button>
          );
        })}
      </section>

      {feedback && (
        <div
          className={`p-3.5 rounded-xl border text-xs flex items-center gap-2 animate-fade-up ${
            feedback.type === 'success'
              ? 'bg-[#143835] border-[#34D399]/35 text-[#34D399]'
              : 'bg-[#3A212C] border-[#F87171]/35 text-[#F87171]'
          }`}
        >
          {feedback.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 shrink-0" />
          )}
          <span>{feedback.text}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Queue List */}
        <div className="lg:col-span-4 bg-[#1B2943] border border-[#8294FF]/20 rounded-2xl shadow-card overflow-hidden">
          <div className="px-4 py-3.5 bg-[#192844] border-b border-[#8294FF]/15 flex items-center justify-between">
            <h3 className="text-sm font-semibold text-[#F1F4FF]">{tab} Queue</h3>
            <span className="px-2 py-0.5 rounded-md bg-[#223351] text-xs font-semibold text-[#8294FF]">
              {filtered.length}
            </span>
          </div>
          {filtered.length === 0 ? (
            <div className="p-8 text-center text-xs text-[#A8B4CD]">
              No promotions in "{tab}" status.
            </div>
          ) : (
            <div className="divide-y divide-[#8294FF]/15">
              {filtered.map((p) => {
                const isSelected = selected?.campaignId === p.campaignId;
                const isOwnBranch = canActOnBranch(p.branchId);
                return (
                  <button
                    key={p.campaignId}
                    type="button"
                    onClick={() => selectPromotion(p)}
                    className={`w-full text-left p-4 transition-all duration-150 border-l-4 ${
                      isSelected
                        ? 'border-l-[#536BFF] bg-[#536BFF]/15'
                        : 'border-l-transparent hover:bg-[#223351]/70'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-xs font-semibold text-[#8294FF]">
                        {p.campaignId}
                      </span>
                      <StatusBadge status={p.latestValidationStatus} />
                    </div>
                    <p className="text-sm font-semibold text-[#F1F4FF] mt-1.5 leading-snug">
                      {p.promotionName}
                    </p>
                    <div className="flex flex-wrap items-center justify-between gap-2 mt-1.5 text-[11px] text-[#A8B4CD]">
                      <span>
                        {p.branchSnapshot.name} • {p.language} • {p.marketingChannel}
                      </span>
                      {isOwnBranch && (
                        <span className="px-1.5 py-0.5 rounded bg-[#143835] text-[#34D399] border border-[#34D399]/30 text-[10px] font-semibold">
                          Your Branch
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Review Workspace */}
        <div className="lg:col-span-8 space-y-5">
          {!selected ? (
            <div className="bg-[#1B2943] border border-[#8294FF]/20 rounded-2xl p-10 text-center text-xs text-[#A8B4CD]">
              Select a promotion from the queue to inspect localized copy and submit your decision.
            </div>
          ) : (
            <div key={selected.campaignId} className="space-y-5 animate-fade-up">
              <div className="bg-[#1B2943] border border-[#8294FF]/25 rounded-2xl p-5 sm:p-6 shadow-card space-y-5">
                <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-[#8294FF]/15">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-semibold text-[#8294FF]">
                        {selected.campaignId}
                      </span>
                      <StatusBadge status={selected.status} size="md" />
                    </div>
                    <h3 className="text-lg font-semibold text-[#F1F4FF] mt-1.5">
                      {selected.promotionName}
                    </h3>
                    <p className="text-xs text-[#A8B4CD] mt-0.5">
                      Branch: {selected.branchSnapshot.name} ({selected.branchId}) • Manager:{' '}
                      {selected.branchSnapshot.managerName}
                    </p>
                  </div>
                  <div className="text-right text-xs text-[#A8B4CD] bg-[#111B32]/80 border border-[#8294FF]/15 rounded-xl px-3.5 py-2">
                    <p>
                      Submitted by:{' '}
                      <span className="text-[#F1F4FF] font-medium">{selected.createdByName}</span>
                    </p>
                    <p className="mt-0.5">
                      {selected.submittedAt
                        ? new Date(selected.submittedAt).toLocaleString()
                        : '—'}
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start text-xs">
                  <div className="lg:col-span-5 bg-[#111B32]/85 border border-[#8294FF]/20 rounded-2xl p-4 space-y-2">
                    <h4 className="font-semibold text-[#F1F4FF] text-sm flex items-center gap-1.5 pb-2 border-b border-[#8294FF]/15">
                      <ShieldCheck className="w-4 h-4 text-[#34D399]" />
                      Approved Offer ({selected.offerId})
                    </h4>
                    <p className="text-[#A8B4CD]">
                      <strong className="text-[#F1F4FF]">Offer:</strong>{' '}
                      {selected.offerSnapshot.offerName}
                    </p>
                    <p className="text-[#A8B4CD]">
                      <strong className="text-[#F1F4FF]">Original Price:</strong> ₹
                      {selected.offerSnapshot.originalPrice}
                    </p>
                    <p className="text-[#A8B4CD]">
                      <strong className="text-[#F1F4FF]">Discount:</strong>{' '}
                      <span className="text-[#8294FF] font-semibold">
                        {selected.offerSnapshot.discountPercentage}%
                      </span>
                    </p>
                    <p className="text-[#A8B4CD]">
                      <strong className="text-[#F1F4FF]">Promotional Price:</strong>{' '}
                      <span className="text-[#34D399] font-bold">
                        ₹{selected.offerSnapshot.promotionalPrice}
                      </span>
                    </p>
                    <p className="text-[#A8B4CD]">
                      <strong className="text-[#F1F4FF]">Validity:</strong>{' '}
                      {selected.offerSnapshot.startDate.slice(0, 10)} to{' '}
                      {selected.offerSnapshot.expirationDate.slice(0, 10)}
                    </p>
                    <p className="text-[#A8B4CD]">
                      <strong className="text-[#F1F4FF]">Exclusions:</strong>{' '}
                      {selected.offerSnapshot.applicableExclusions.join('; ') || 'None'}
                    </p>
                    <p className="text-[#A8B4CD]">
                      <strong className="text-[#F1F4FF]">Stock:</strong>{' '}
                      {selected.offerSnapshot.stockConditions}
                    </p>
                  </div>

                  <div className="lg:col-span-7">
                    <ChannelAdPreview
                      channel={selected.marketingChannel}
                      language={selected.language}
                      branchName={selected.branchSnapshot.name}
                      branchCity={selected.branchSnapshot.city}
                      branchAddress={selected.branchSnapshot.address}
                      storeTimings={selected.branchSnapshot.storeTimings}
                      offerName={selected.offerSnapshot.offerName}
                      offerId={selected.offerId}
                      originalPrice={selected.offerSnapshot.originalPrice}
                      promotionalPrice={selected.offerSnapshot.promotionalPrice}
                      discountPercentage={selected.offerSnapshot.discountPercentage}
                      expirationDate={selected.offerSnapshot.expirationDate}
                      stockConditions={selected.offerSnapshot.stockConditions}
                      title={selected.generatedTitle}
                      message={selected.currentDraftMessage}
                      campaignId={selected.campaignId}
                    />
                  </div>
                </div>

                {selected.rejectionReason && (
                  <div className="p-3.5 rounded-xl bg-[#3A212C] border border-[#F87171]/35 text-xs text-[#F87171]">
                    <strong>Rejection Reason:</strong> {selected.rejectionReason}
                  </div>
                )}

                {selected.status === 'Pending Approval' && (
                  <div className="pt-4 border-t border-[#8294FF]/15 space-y-3">
                    {!canActOnBranch(selected.branchId) ? (
                      <div className="p-3.5 rounded-xl bg-[#352B1D]/85 border border-[#FBBF24]/30 text-xs text-[#FBBF24] flex items-center gap-2">
                        <Lock className="w-4 h-4 shrink-0" />
                        <span>
                          Only the assigned Branch Manager ({selected.branchSnapshot.managerName})
                          for {selected.branchId} can approve or reject this promotion.
                        </span>
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="bg-[#111B32]/85 border border-[#34D399]/25 rounded-xl p-4 space-y-2.5">
                          <label className="block text-xs font-semibold text-[#F1F4FF]">
                            Approval Note (Optional)
                          </label>
                          <input
                            type="text"
                            value={approvalNote}
                            onChange={(e) => setApprovalNote(e.target.value)}
                            placeholder="Verified pricing and branch address..."
                            className="w-full px-3 py-2 text-xs bg-[#1B2943] border border-[#8294FF]/25 rounded-lg text-[#F1F4FF] placeholder:text-[#A8B4CD]/60 focus:outline-none focus:border-[#34D399]"
                          />
                          <button
                            type="button"
                            disabled={busy || selected.latestValidationStatus === 'Failed'}
                            onClick={handleApprove}
                            className="btn-shine-wrap w-full py-2.5 px-4 rounded-xl bg-[#059669] hover:bg-[#10B981] text-white text-xs font-semibold flex items-center justify-center gap-1.5 shadow-[0_8px_20px_-6px_rgba(52,211,153,0.45)] transition-all disabled:opacity-45"
                          >
                            <CheckCircle2 className="w-4 h-4" />
                            Approve Promotion
                          </button>
                        </div>

                        <div className="bg-[#111B32]/85 border border-[#F87171]/25 rounded-xl p-4 space-y-2.5">
                          <div className="flex items-center justify-between">
                            <label className="block text-xs font-semibold text-[#F1F4FF]">
                              Rejection Reason (Mandatory)
                            </label>
                            <span className="text-[10px] text-[#A8B4CD]">Min 5 chars</span>
                          </div>
                          <input
                            type="text"
                            value={rejectReason}
                            onChange={(e) => setRejectReason(e.target.value)}
                            placeholder="Explain required correction for creator..."
                            className="w-full px-3 py-2 text-xs bg-[#1B2943] border border-[#8294FF]/25 rounded-lg text-[#F1F4FF] placeholder:text-[#A8B4CD]/60 focus:outline-none focus:border-[#F87171]"
                          />
                          <button
                            type="button"
                            disabled={busy || rejectReason.trim().length < 5}
                            onClick={handleReject}
                            className="w-full py-2.5 px-4 rounded-xl bg-[#3A212C] hover:bg-[#EF4444] text-[#F87171] hover:text-white border border-[#F87171]/35 text-xs font-semibold flex items-center justify-center gap-1.5 transition-all disabled:opacity-45"
                          >
                            <XCircle className="w-4 h-4" />
                            Reject & Return
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {canPublish(selected) && (
                  <div className="pt-4 border-t border-[#8294FF]/15 flex flex-wrap items-center justify-between gap-3">
                    <p className="text-xs text-[#A8B4CD]">
                      Approved by <strong className="text-[#F1F4FF]">{selected.approvedByName}</strong>.
                    </p>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={handlePublish}
                      className="btn-shine-wrap px-4 py-2.5 rounded-xl bg-gradient-to-r from-[#536BFF] to-[#687EFF] hover:from-[#5E76FF] hover:to-[#8294FF] text-[#F1F4FF] text-xs font-semibold flex items-center gap-1.5 shadow-glow transition-all"
                    >
                      <UploadCloud className="w-4 h-4" />
                      Publish Promotion
                    </button>
                  </div>
                )}
              </div>

              {validation && <ValidationPanel report={validation} />}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
