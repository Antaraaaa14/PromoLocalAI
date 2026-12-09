import { useEffect, useMemo, useState } from 'react';
import {
  Sparkles,
  Store,
  Tag,
  Languages,
  RefreshCw,
  Copy,
  Edit3,
  ShieldCheck,
  Send,
  Eye,
  Lock,
  AlertCircle,
  CheckCircle2,
  Ban,
  MessageSquare,
  Instagram,
  Smartphone,
  Mail,
  ChevronDown,
  ChevronRight,
  ArrowLeft,
  ArrowRight,
  X,
  MapPin,
  Clock,
  Users,
  Calendar,
} from 'lucide-react';
import { apiRequest } from '../api/client';
import {
  AudienceType,
  Branch,
  MarketingChannel,
  Offer,
  Promotion,
  SupportedLanguage,
  ValidationReport,
} from '../types';
import { AiModeBadge, StatusBadge } from '../components/StatusBadge';
import { ValidationPanel } from '../components/ValidationPanel';
import { ChannelAdPreview } from '../components/ChannelAdPreview';
import { useAuth } from '../context/AuthContext';
import { useExperience } from '../context/ExperienceContext';

const AUDIENCES: AudienceType[] = [
  'Families',
  'Students',
  'Working professionals',
  'General customers',
];

const CHANNELS: Array<{
  id: MarketingChannel;
  label: string;
  desc: string;
  icon: typeof MessageSquare;
}> = [
  { id: 'WhatsApp', label: 'WhatsApp', desc: 'Rich store broadcast', icon: MessageSquare },
  { id: 'Instagram', label: 'Instagram', desc: 'Visual social post', icon: Instagram },
  { id: 'SMS', label: 'SMS', desc: 'Concise text alert', icon: Smartphone },
  { id: 'Email', label: 'Email', desc: 'Branded newsletter', icon: Mail },
];

const STEPS = [
  { id: 1, label: 'Select Branch', sub: 'Store & languages', icon: Store },
  { id: 2, label: 'Select Offer', sub: 'Locked pricing & dates', icon: Tag },
  { id: 3, label: 'Configure & Generate', sub: 'Channel, tone & AI draft', icon: Sparkles },
] as const;

export function CreatePromotionPage() {
  const { user } = useAuth();
  const { triggerWorkflowEvent } = useExperience();
  const [branches, setBranches] = useState<Branch[]>([]);
  const [offers, setOffers] = useState<Offer[]>([]);
  const [loadingInit, setLoadingInit] = useState(true);

  const [activeStep, setActiveStep] = useState<1 | 2 | 3>(1);
  const [selectedBranchId, setSelectedBranchId] = useState('');
  const [selectedOfferId, setSelectedOfferId] = useState('');
  const [language, setLanguage] = useState<SupportedLanguage>('English');
  const [audience, setAudience] = useState<AudienceType>('Families');
  const [marketingChannel, setMarketingChannel] = useState<MarketingChannel>('WhatsApp');
  const [promotionName, setPromotionName] = useState('');
  const [creatorNotes, setCreatorNotes] = useState('');
  const [showBlockedOffers, setShowBlockedOffers] = useState(false);

  const [promptPreview, setPromptPreview] = useState<{
    promptVersion: string;
    systemPrompt: string;
    userPrompt: string;
  } | null>(null);
  const [showPromptPreview, setShowPromptPreview] = useState(false);

  const [generating, setGenerating] = useState(false);
  const [validating, setValidating] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const [promotion, setPromotion] = useState<Promotion | null>(null);
  const [validationReport, setValidationReport] = useState<ValidationReport | null>(null);
  const [editing, setEditing] = useState(false);
  const [editTitle, setEditTitle] = useState('');
  const [editMessage, setEditMessage] = useState('');
  const [copied, setCopied] = useState(false);
  const [banner, setBanner] = useState<{ type: 'success' | 'error' | 'warning'; text: string } | null>(
    null
  );

  useEffect(() => {
    Promise.all([
      apiRequest<{ branches: Branch[] }>('/branches'),
      apiRequest<{ offers: Offer[] }>('/offers'),
    ])
      .then(([bRes, oRes]) => {
        const activeBranches = bRes.branches.filter((b) => b.isActive);
        setBranches(activeBranches);
        setOffers(oRes.offers);
        if (activeBranches.length > 0) {
          setSelectedBranchId(activeBranches[0].branchId);
          setLanguage(activeBranches[0].availableLanguages[0] || 'English');
        }
        const firstActiveOffer = oRes.offers.find((o) => o.computedStatus === 'Active');
        if (firstActiveOffer) {
          setSelectedOfferId(firstActiveOffer.offerId);
        }
      })
      .catch((err) =>
        setBanner({
          type: 'error',
          text: err instanceof Error ? err.message : 'Failed to load branch and offer records.',
        })
      )
      .finally(() => setLoadingInit(false));
  }, []);

  const selectedBranch = branches.find((b) => b.branchId === selectedBranchId) || null;
  const branchEligibleOffers = offers.filter(
    (o) =>
      o.computedStatus === 'Active' &&
      (o.eligibleBranchIds.length === 0 || o.eligibleBranchIds.includes(selectedBranchId))
  );
  const blockedOffers = offers.filter((o) => o.computedStatus !== 'Active');
  const selectedOffer = branchEligibleOffers.find((o) => o.offerId === selectedOfferId) || null;

  useEffect(() => {
    if (selectedBranch && !selectedBranch.availableLanguages.includes(language)) {
      setLanguage(selectedBranch.availableLanguages[0] || 'English');
    }
  }, [selectedBranchId]);

  useEffect(() => {
    if (selectedBranchId && !branchEligibleOffers.some((o) => o.offerId === selectedOfferId)) {
      setSelectedOfferId(branchEligibleOffers[0]?.offerId || '');
    }
  }, [selectedBranchId, offers]);

  const canCreate = user?.role === 'administrator' || user?.role === 'promotion_creator';

  // Live reactive preview copy assembled solely from approved selected records while configuring
  const liveMockPreview = useMemo(() => {
    if (!selectedBranch || !selectedOffer) {
      return {
        title: 'Select a branch & approved offer',
        message: 'Choose an active retail branch and approved offer to inspect the live campaign mockup.',
      };
    }
    const validTill = selectedOffer.expirationDate.slice(0, 10);
    const exclusions = selectedOffer.applicableExclusions.length
      ? selectedOffer.applicableExclusions.join(', ')
      : 'None';
    const noteLine = creatorNotes.trim() ? `\nNote: ${creatorNotes.trim()}` : '';
    const langTag =
      language === 'Hindi'
        ? '[Hindi Localization Preview]'
        : language === 'Marathi'
        ? '[Marathi Localization Preview]'
        : '[English Draft Preview]';

    const message =
      marketingChannel === 'SMS'
        ? `${langTag} ${selectedBranch.name}: ${selectedOffer.offerName} at ₹${selectedOffer.promotionalPrice} (MRP ₹${selectedOffer.originalPrice}, ${selectedOffer.discountPercentage}% OFF). Valid till ${validTill}. ${selectedOffer.stockConditions}. T&C apply.`
        : `${langTag} Tailored for ${audience}\n\nVisit ${selectedBranch.name} (${selectedBranch.address}) for ${selectedOffer.offerName}!\n• Special Price: ₹${selectedOffer.promotionalPrice} (Original ₹${selectedOffer.originalPrice} — ${selectedOffer.discountPercentage}% OFF)\n• Valid: ${selectedOffer.startDate.slice(0, 10)} to ${validTill}\n• Store Hours: ${selectedBranch.storeTimings}\n• Stock: ${selectedOffer.stockConditions}\n• Exclusions: ${exclusions}${noteLine}`;

    return {
      title: promotionName.trim() || `${selectedBranch.city} ${selectedOffer.offerName}`,
      message,
    };
  }, [selectedBranch, selectedOffer, language, audience, marketingChannel, promotionName, creatorNotes]);

  const handleLoadPromptPreview = async () => {
    if (!selectedBranchId || !selectedOfferId) return;
    try {
      const res = await apiRequest<{
        promptVersion: string;
        systemPrompt: string;
        userPrompt: string;
      }>('/promotions/preview-prompt', {
        method: 'POST',
        body: JSON.stringify({
          branchId: selectedBranchId,
          offerId: selectedOfferId,
          language,
          audience,
          marketingChannel,
          creatorNotes,
        }),
      });
      setPromptPreview(res);
      setShowPromptPreview(true);
    } catch (err) {
      setBanner({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to compile prompt preview.',
      });
    }
  };

  const handleGenerate = async () => {
    if (!selectedBranchId || !selectedOfferId) return;
    setBanner(null);
    setGenerating(true);
    setEditing(false);
    try {
      const res = await apiRequest<{
        promotion: Promotion;
        validationReport: ValidationReport;
        warning?: string;
      }>('/promotions/generate', {
        method: 'POST',
        body: JSON.stringify({
          promotionName: promotionName.trim() || undefined,
          branchId: selectedBranchId,
          offerId: selectedOfferId,
          language,
          audience,
          marketingChannel,
          creatorNotes,
        }),
      });
      setPromotion(res.promotion);
      setValidationReport(res.validationReport);
      setEditTitle(res.promotion.generatedTitle);
      setEditMessage(res.promotion.currentDraftMessage);
      setPromptPreview({
        promptVersion: res.promotion.promptVersion,
        systemPrompt: res.promotion.compiledSystemPrompt,
        userPrompt: res.promotion.compiledUserPrompt,
      });
      if (res.warning) {
        setBanner({ type: 'warning', text: res.warning });
      } else {
        setBanner({
          type: 'success',
          text: `Draft ${res.promotion.campaignId} generated and validated (${res.validationReport.overallStatus}).`,
        });
      }
      const passed = res.validationReport.canSubmitForApproval;
      triggerWorkflowEvent({
        event: passed ? 'generated' : 'validation_failed',
        tone: passed ? 'success' : 'warning',
        title: passed ? 'Promotion Draft Generated' : 'Draft Needs Correction',
        message: `${res.promotion.campaignId} (${res.validationReport.overallStatus})`,
        dedupeKey: `gen-${res.promotion.campaignId}`,
      });
    } catch (err) {
      setBanner({
        type: 'error',
        text: err instanceof Error ? err.message : 'Promotion generation failed.',
      });
    } finally {
      setGenerating(false);
    }
  };

  const handleRegenerate = async () => {
    if (!promotion) return;
    setBanner(null);
    setGenerating(true);
    setEditing(false);
    try {
      const res = await apiRequest<{
        promotion: Promotion;
        validationReport: ValidationReport;
        warning?: string;
      }>(`/promotions/${promotion.campaignId}/regenerate`, { method: 'POST' });
      setPromotion(res.promotion);
      setValidationReport(res.validationReport);
      setEditTitle(res.promotion.generatedTitle);
      setEditMessage(res.promotion.currentDraftMessage);
      setBanner({
        type: res.warning ? 'warning' : 'success',
        text:
          res.warning ||
          `Draft regenerated from approved source records (${res.validationReport.overallStatus}).`,
      });
      const passed = res.validationReport.canSubmitForApproval;
      triggerWorkflowEvent({
        event: passed ? 'generated' : 'validation_failed',
        tone: passed ? 'success' : 'warning',
        title: 'Campaign Draft Regenerated',
        message: `${res.promotion.campaignId} (${res.validationReport.overallStatus})`,
        dedupeKey: `regen-${res.promotion.campaignId}`,
      });
    } catch (err) {
      setBanner({
        type: 'error',
        text: err instanceof Error ? err.message : 'Regeneration failed.',
      });
    } finally {
      setGenerating(false);
    }
  };

  const handleSaveEdit = async () => {
    if (!promotion) return;
    setBanner(null);
    try {
      const res = await apiRequest<{ promotion: Promotion }>(
        `/promotions/${promotion.campaignId}/draft`,
        {
          method: 'PUT',
          body: JSON.stringify({
            generatedTitle: editTitle,
            currentDraftMessage: editMessage,
          }),
        }
      );
      setPromotion(res.promotion);
      setEditing(false);
      setBanner({
        type: 'warning',
        text: 'Draft updated. Click "Validate Offer" to verify your edits before submission.',
      });
    } catch (err) {
      setBanner({
        type: 'error',
        text: err instanceof Error ? err.message : 'Failed to save draft edits.',
      });
    }
  };

  const handleValidate = async () => {
    if (!promotion) return;
    setBanner(null);
    setValidating(true);
    try {
      const res = await apiRequest<{
        promotion: Promotion;
        validationReport: ValidationReport;
      }>(`/promotions/${promotion.campaignId}/validate`, { method: 'POST' });
      setPromotion(res.promotion);
      setValidationReport(res.validationReport);
      setBanner({
        type: res.validationReport.canSubmitForApproval ? 'success' : 'error',
        text: res.validationReport.canSubmitForApproval
          ? 'Validation Passed: All mandatory offer-preservation checks succeeded.'
          : 'Validation Failed: Discrepancies detected against approved offer. Review fixes below.',
      });
      triggerWorkflowEvent({
        event: res.validationReport.canSubmitForApproval ? 'validation_passed' : 'validation_failed',
        tone: res.validationReport.canSubmitForApproval ? 'success' : 'error',
        title: res.validationReport.canSubmitForApproval
          ? 'Validation Passed (12/12 Checks)'
          : 'Validation Failed',
        message: `${res.promotion.campaignId} — ${res.validationReport.overallStatus}`,
        dedupeKey: `val-${res.promotion.campaignId}-${res.validationReport.overallStatus}`,
      });
    } catch (err) {
      setBanner({
        type: 'error',
        text: err instanceof Error ? err.message : 'Validation failed.',
      });
    } finally {
      setValidating(false);
    }
  };

  const handleSubmitForApproval = async () => {
    if (!promotion) return;
    setBanner(null);
    setSubmitting(true);
    try {
      const res = await apiRequest<{
        promotion: Promotion;
        validationReport: ValidationReport;
      }>(`/promotions/${promotion.campaignId}/submit`, { method: 'POST' });
      setPromotion(res.promotion);
      setValidationReport(res.validationReport);
      setBanner({
        type: 'success',
        text: `Campaign ${res.promotion.campaignId} submitted to Branch Manager (${res.promotion.branchSnapshot.managerName}).`,
      });
      triggerWorkflowEvent({
        event: 'notification',
        tone: 'info',
        title: 'Submitted for Approval',
        message: `Assigned to ${res.promotion.branchSnapshot.managerName} (${res.promotion.campaignId}).`,
        dedupeKey: `sub-${res.promotion.campaignId}`,
        linkTo: '/approvals',
      });
    } catch (err) {
      setBanner({
        type: 'error',
        text: err instanceof Error ? err.message : 'Submission blocked.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleCopy = async () => {
    if (!promotion) return;
    await navigator.clipboard.writeText(promotion.currentDraftMessage);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const validationChips = validationReport
    ? [
        {
          label: 'Offer Active',
          ok: validationReport.checks.find((c) => c.checkKey === 'expiration_date')?.status === 'Passed',
          failLabel: 'Expired / Invalid Offer',
        },
        {
          label: 'Price & Discount',
          ok:
            validationReport.checks.find((c) => c.checkKey === 'original_price')?.status === 'Passed' &&
            validationReport.checks.find((c) => c.checkKey === 'promotional_price')?.status === 'Passed' &&
            validationReport.checks.find((c) => c.checkKey === 'discount_percentage')?.status === 'Passed',
          failLabel: 'Invalid Price / Discount',
        },
        {
          label: 'Stock Condition',
          ok: validationReport.checks.find((c) => c.checkKey === 'stock_conditions')?.status === 'Passed',
          failLabel: 'Unsupported Stock Claim',
        },
        {
          label: 'Required Details',
          ok:
            validationReport.checks.find((c) => c.checkKey === 'identifiers')?.status === 'Passed' &&
            validationReport.checks.find((c) => c.checkKey === 'applicable_exclusions')?.status === 'Passed',
          failLabel: 'Missing Offer Info',
        },
      ]
    : [];

  if (loadingInit) {
    return (
      <div className="space-y-5 animate-pulse">
        <div className="h-20 bg-[#1B2943] rounded-2xl border border-[#8294FF]/15" />
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
          <div className="xl:col-span-5 h-96 bg-[#1B2943] rounded-2xl border border-[#8294FF]/15" />
          <div className="xl:col-span-7 h-96 bg-[#1B2943] rounded-2xl border border-[#8294FF]/15" />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {!canCreate && (
        <div className="bg-[#352B1D]/80 border border-[#FBBF24]/30 rounded-xl p-4 flex items-center gap-3 text-xs text-[#FBBF24]">
          <Lock className="w-4 h-4 shrink-0" />
          <span>
            Signed in as <strong>Branch Manager</strong>. Drafting is limited to Promotion Creators
            and Administrators; review pending drafts in Approval Center.
          </span>
        </div>
      )}

      {banner && (
        <div
          className={`rounded-xl p-4 border flex items-start gap-2.5 text-xs animate-fade-up ${
            banner.type === 'success'
              ? 'bg-[#143835] border-[#34D399]/35 text-[#34D399]'
              : banner.type === 'warning'
              ? 'bg-[#352B1D] border-[#FBBF24]/35 text-[#FBBF24]'
              : 'bg-[#3A212C] border-[#F87171]/35 text-[#F87171]'
          }`}
        >
          {banner.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
          ) : (
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          )}
          <span>{banner.text}</span>
        </div>
      )}

      {/* Interactive Multi-Step Stepper Header */}
      <section className="bg-gradient-to-r from-[#1B2943] via-[#192844] to-[#223351] border border-[#8294FF]/25 rounded-2xl p-4 sm:p-5 shadow-card animate-fade-up">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {STEPS.map((st) => {
            const Icon = st.icon;
            const isActive = activeStep === st.id;
            const isComplete =
              (st.id === 1 && Boolean(selectedBranch)) ||
              (st.id === 2 && Boolean(selectedOffer)) ||
              (st.id === 3 && Boolean(promotion));

            return (
              <button
                key={st.id}
                type="button"
                onClick={() => setActiveStep(st.id)}
                className={`group text-left rounded-xl p-3.5 border transition-all duration-200 flex items-center justify-between gap-3 ${
                  isActive
                    ? 'bg-[#536BFF]/20 border-[#687EFF] shadow-[0_0_24px_rgba(83,107,255,0.28)]'
                    : 'bg-[#111B32]/75 border-[#8294FF]/20 hover:border-[#687EFF]/60 hover:-translate-y-0.5'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 transition-transform duration-200 group-hover:scale-110 ${
                      isActive
                        ? 'bg-gradient-to-br from-[#536BFF] to-[#8294FF] text-[#F1F4FF] shadow-glow'
                        : isComplete
                        ? 'bg-[#143835] text-[#34D399] border border-[#34D399]/35'
                        : 'bg-[#223351] text-[#A8B4CD] border border-[#8294FF]/20'
                    }`}
                  >
                    {isComplete && !isActive ? (
                      <CheckCircle2 className="w-4 h-4" />
                    ) : (
                      <Icon className="w-4 h-4" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-[#8294FF]">
                      Step 0{st.id}
                    </p>
                    <p className="text-xs sm:text-sm font-semibold text-[#F1F4FF] truncate">
                      {st.label}
                    </p>
                    <p className="text-[11px] text-[#A8B4CD] truncate">{st.sub}</p>
                  </div>
                </div>
                <ChevronRight
                  className={`w-4 h-4 shrink-0 transition-transform duration-200 ${
                    isActive
                      ? 'text-[#8294FF] translate-x-0.5'
                      : 'text-[#A8B4CD]/60 group-hover:translate-x-0.5 group-hover:text-[#F1F4FF]'
                  }`}
                />
              </button>
            );
          })}
        </div>
      </section>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Left Interactive Step Panel */}
        <div className="xl:col-span-5 space-y-5">
          {activeStep === 1 && (
            <section
              key="step-1"
              className="animate-fade-up bg-[#1B2943] border border-[#8294FF]/20 rounded-2xl p-5 shadow-card space-y-4"
            >
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-base font-semibold text-[#F1F4FF] flex items-center gap-2">
                    <Store className="w-4 h-4 text-[#8294FF]" />
                    Choose Retail Branch
                  </h2>
                  <p className="text-xs text-[#A8B4CD] mt-0.5">
                    Select a branch location to load its supported languages & eligible offers
                  </p>
                </div>
                <span className="px-2.5 py-1 rounded-lg bg-[#223351] border border-[#8294FF]/25 text-[11px] font-medium text-[#8294FF]">
                  {branches.length} Active
                </span>
              </div>

              <div className="space-y-3">
                {branches.map((branch) => {
                  const selected = branch.branchId === selectedBranchId;
                  return (
                    <button
                      key={branch.branchId}
                      type="button"
                      onClick={() => setSelectedBranchId(branch.branchId)}
                      className={`group w-full text-left p-4 rounded-xl border transition-all duration-200 ${
                        selected
                          ? 'bg-gradient-to-br from-[#536BFF]/25 to-[#223351] border-[#687EFF] shadow-[0_0_24px_rgba(83,107,255,0.28)]'
                          : 'bg-[#111B32]/80 border-[#8294FF]/20 hover:-translate-y-1 hover:border-[#687EFF]/65 hover:bg-[#192844]'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <span className="font-mono text-[11px] font-semibold text-[#8294FF]">
                            {branch.branchId}
                          </span>
                          <h3 className="text-sm font-semibold text-[#F1F4FF] mt-0.5">
                            {branch.name}
                          </h3>
                        </div>
                        <span
                          className={`px-2 py-0.5 rounded-md text-[10px] font-semibold border ${
                            selected
                              ? 'bg-[#536BFF] text-white border-[#8294FF]'
                              : 'bg-[#223351] text-[#A8B4CD] border-[#8294FF]/20'
                          }`}
                        >
                          {selected ? 'Selected' : branch.city}
                        </span>
                      </div>

                      <p className="text-[11px] text-[#A8B4CD] mt-2 flex items-start gap-1.5">
                        <MapPin className="w-3.5 h-3.5 text-[#8294FF] shrink-0 mt-0.5" />
                        <span>{branch.address}</span>
                      </p>

                      <div className="mt-3 pt-2.5 border-t border-[#8294FF]/15 flex flex-wrap items-center justify-between gap-2 text-[11px]">
                        <span className="text-[#A8B4CD] flex items-center gap-1">
                          <Clock className="w-3 h-3 text-[#8294FF]" />
                          {branch.storeTimings}
                        </span>
                        <div className="flex flex-wrap gap-1">
                          {branch.availableLanguages.map((lang) => (
                            <span
                              key={lang}
                              className="px-2 py-0.5 rounded bg-[#223351] border border-[#8294FF]/25 text-[10px] text-[#F1F4FF]"
                            >
                              {lang}
                            </span>
                          ))}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>

              <div className="pt-2 flex justify-end">
                <button
                  type="button"
                  disabled={!selectedBranch}
                  onClick={() => setActiveStep(2)}
                  className="btn-shine-wrap group px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#536BFF] to-[#687EFF] hover:from-[#5E76FF] hover:to-[#8294FF] text-[#F1F4FF] text-xs font-semibold flex items-center gap-2 shadow-[0_8px_22px_-6px_rgba(83,107,255,0.6)] hover:scale-[1.02] transition-all disabled:opacity-50"
                >
                  <span>Continue to Offers</span>
                  <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
                </button>
              </div>
            </section>
          )}

          {activeStep === 2 && (
            <section
              key="step-2"
              className="animate-fade-up bg-[#1B2943] border border-[#8294FF]/20 rounded-2xl p-5 shadow-card space-y-4"
            >
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-base font-semibold text-[#F1F4FF] flex items-center gap-2">
                    <Tag className="w-4 h-4 text-[#8294FF]" />
                    Select Approved Offer
                  </h2>
                  <p className="text-xs text-[#A8B4CD] mt-0.5">
                    Prices, discounts, and expiration dates remain strictly locked by governance rules
                  </p>
                </div>
                <span className="text-[11px] font-semibold px-2.5 py-1 rounded-lg bg-[#143835] border border-[#34D399]/30 text-[#34D399]">
                  Active Only
                </span>
              </div>

              {branchEligibleOffers.length === 0 ? (
                <div className="p-5 rounded-xl bg-[#111B32] border border-[#8294FF]/20 text-xs text-[#A8B4CD]">
                  No active approved offers available for this branch.
                </div>
              ) : (
                <div className="space-y-3">
                  {branchEligibleOffers.map((o) => {
                    const isSelected = o.offerId === selectedOfferId;
                    return (
                      <button
                        key={o.offerId}
                        type="button"
                        onClick={() => setSelectedOfferId(o.offerId)}
                        className={`group w-full text-left p-4 rounded-xl border transition-all duration-200 ${
                          isSelected
                            ? 'bg-gradient-to-br from-[#536BFF]/25 to-[#223351] border-[#687EFF] shadow-[0_0_24px_rgba(83,107,255,0.28)]'
                            : 'bg-[#111B32]/80 border-[#8294FF]/20 hover:-translate-y-1 hover:border-[#687EFF]/65 hover:bg-[#192844]'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="font-mono text-[11px] font-semibold text-[#8294FF]">
                                {o.offerId}
                              </span>
                              <span className="px-2 py-0.5 rounded-md bg-[#536BFF] text-white text-[10px] font-bold">
                                {o.discountPercentage}% OFF
                              </span>
                            </div>
                            <p className="text-sm font-semibold text-[#F1F4FF] mt-1">
                              {o.offerName}
                            </p>
                            <p className="text-[11px] text-[#A8B4CD] mt-0.5">
                              {o.productOrCategory} • Ends {o.expirationDate.slice(0, 10)}
                            </p>
                          </div>
                          <div className="text-right shrink-0">
                            <span className="text-[11px] line-through text-[#A8B4CD] block">
                              ₹{o.originalPrice}
                            </span>
                            <span className="font-display text-lg font-bold text-[#34D399]">
                              ₹{o.promotionalPrice}
                            </span>
                          </div>
                        </div>
                        <div className="mt-2.5 pt-2 border-t border-[#8294FF]/15 text-[11px] text-[#A8B4CD] flex items-center justify-between gap-2">
                          <span className="truncate">{o.stockConditions}</span>
                          <span className="text-[#8294FF] font-mono shrink-0">
                            {o.campaignIdentifier}
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}

              {blockedOffers.length > 0 && (
                <div className="pt-2 border-t border-[#8294FF]/15">
                  <button
                    type="button"
                    onClick={() => setShowBlockedOffers((s) => !s)}
                    className="w-full flex items-center justify-between text-[11px] font-medium text-[#A8B4CD] hover:text-[#F1F4FF] transition-colors"
                  >
                    <span className="flex items-center gap-1.5">
                      <Ban className="w-3.5 h-3.5 text-[#F87171]" />
                      Blocked / Expired Offers ({blockedOffers.length})
                    </span>
                    <ChevronDown
                      className={`w-3.5 h-3.5 transition-transform ${
                        showBlockedOffers ? 'rotate-180' : ''
                      }`}
                    />
                  </button>
                  {showBlockedOffers && (
                    <div className="mt-2.5 space-y-2">
                      {blockedOffers.map((bo) => (
                        <div
                          key={bo.offerId}
                          className="flex items-center justify-between text-[11px] px-3 py-2 rounded-xl bg-[#111B32] border border-[#F87171]/25 text-[#A8B4CD]"
                        >
                          <span className="truncate pr-2">
                            {bo.offerId} — {bo.offerName}
                          </span>
                          <StatusBadge status={bo.computedStatus} />
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              <div className="pt-2 flex items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => setActiveStep(1)}
                  className="px-4 py-2.5 rounded-xl border border-[#8294FF]/25 bg-[#111B32] hover:bg-[#223351] text-[#F1F4FF] text-xs font-medium flex items-center gap-1.5 transition-all"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  Back
                </button>
                <button
                  type="button"
                  disabled={!selectedOffer}
                  onClick={() => setActiveStep(3)}
                  className="btn-shine-wrap group px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#536BFF] to-[#687EFF] hover:from-[#5E76FF] hover:to-[#8294FF] text-[#F1F4FF] text-xs font-semibold flex items-center gap-2 shadow-[0_8px_22px_-6px_rgba(83,107,255,0.6)] hover:scale-[1.02] transition-all disabled:opacity-50"
                >
                  <span>Continue to Channel Setup</span>
                  <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
                </button>
              </div>
            </section>
          )}

          {activeStep === 3 && (
            <section
              key="step-3"
              className="animate-fade-up bg-[#1B2943] border border-[#8294FF]/20 rounded-2xl p-5 shadow-card space-y-4"
            >
              <div>
                <h2 className="text-base font-semibold text-[#F1F4FF] flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-[#8294FF]" />
                  Localization & Channel Setup
                </h2>
                <p className="text-xs text-[#A8B4CD] mt-0.5">
                  Customize target audience, language, and delivery channel before AI generation
                </p>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#F1F4FF] mb-1.5">
                  Campaign Name (Optional)
                </label>
                <input
                  type="text"
                  value={promotionName}
                  onChange={(e) => setPromotionName(e.target.value)}
                  placeholder="e.g., Andheri Weekend Kitchen Campaign"
                  className="w-full px-3.5 py-2.5 text-sm bg-[#111B32] border border-[#8294FF]/25 rounded-xl text-[#F1F4FF] placeholder:text-[#A8B4CD]/60 focus:outline-none focus:border-[#536BFF] focus:ring-2 focus:ring-[#536BFF]/25 transition-all"
                />
              </div>

              {/* Language Pills */}
              <div>
                <label className="text-xs font-medium text-[#F1F4FF] mb-1.5 flex items-center gap-1.5">
                  <Languages className="w-3.5 h-3.5 text-[#8294FF]" />
                  Target Language
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {(selectedBranch?.availableLanguages || ['English', 'Hindi', 'Marathi']).map(
                    (lang) => {
                      const active = language === lang;
                      return (
                        <button
                          key={lang}
                          type="button"
                          onClick={() => setLanguage(lang)}
                          className={`py-2 px-3 rounded-xl text-xs font-semibold border transition-all duration-150 ${
                            active
                              ? 'bg-gradient-to-r from-[#536BFF] to-[#687EFF] text-[#F1F4FF] border-[#8294FF] shadow-[0_6px_18px_-4px_rgba(83,107,255,0.55)]'
                              : 'bg-[#111B32] text-[#A8B4CD] border-[#8294FF]/20 hover:text-[#F1F4FF] hover:border-[#687EFF]/60'
                          }`}
                        >
                          {lang}
                        </button>
                      );
                    }
                  )}
                </div>
              </div>

              {/* Audience Selector */}
              <div>
                <label className="text-xs font-medium text-[#F1F4FF] mb-1.5 flex items-center gap-1.5">
                  <Users className="w-3.5 h-3.5 text-[#8294FF]" />
                  Target Audience
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {AUDIENCES.map((aud) => {
                    const active = audience === aud;
                    return (
                      <button
                        key={aud}
                        type="button"
                        onClick={() => setAudience(aud)}
                        className={`py-2 px-3 rounded-xl text-xs font-medium border text-left transition-all duration-150 ${
                          active
                            ? 'bg-[#536BFF]/25 text-[#F1F4FF] border-[#687EFF] shadow-sm'
                            : 'bg-[#111B32] text-[#A8B4CD] border-[#8294FF]/20 hover:text-[#F1F4FF] hover:border-[#687EFF]/50'
                        }`}
                      >
                        {aud}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Marketing Channel Cards */}
              <div>
                <label className="block text-xs font-medium text-[#F1F4FF] mb-1.5">
                  Marketing Channel
                </label>
                <div className="grid grid-cols-2 gap-2.5">
                  {CHANNELS.map((ch) => {
                    const Icon = ch.icon;
                    const active = marketingChannel === ch.id;
                    return (
                      <button
                        key={ch.id}
                        type="button"
                        onClick={() => setMarketingChannel(ch.id)}
                        className={`group p-3 rounded-xl border text-left transition-all duration-150 flex items-center gap-2.5 ${
                          active
                            ? 'bg-gradient-to-br from-[#536BFF]/25 to-[#223351] text-[#F1F4FF] border-[#687EFF] shadow-[0_0_18px_rgba(83,107,255,0.28)]'
                            : 'bg-[#111B32] text-[#A8B4CD] border-[#8294FF]/20 hover:-translate-y-0.5 hover:border-[#687EFF]/55 hover:text-[#F1F4FF]'
                        }`}
                      >
                        <div
                          className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 transition-transform group-hover:scale-110 ${
                            active
                              ? 'bg-[#536BFF] text-white'
                              : 'bg-[#223351] text-[#8294FF]'
                          }`}
                        >
                          <Icon className="w-4 h-4" />
                        </div>
                        <div className="min-w-0">
                          <p className="text-xs font-semibold truncate">{ch.label}</p>
                          <p className="text-[10px] text-[#A8B4CD] truncate">{ch.desc}</p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-medium text-[#F1F4FF]">
                    Campaign Notes (Optional)
                  </label>
                  <span className="text-[10px] text-[#8294FF]">Offer terms locked</span>
                </div>
                <textarea
                  rows={2}
                  value={creatorNotes}
                  onChange={(e) => setCreatorNotes(e.target.value)}
                  placeholder="Optional tone or landmark cue..."
                  className="w-full px-3.5 py-2 text-xs bg-[#111B32] border border-[#8294FF]/25 rounded-xl text-[#F1F4FF] placeholder:text-[#A8B4CD]/60 focus:outline-none focus:border-[#536BFF] focus:ring-2 focus:ring-[#536BFF]/25 transition-all"
                />
              </div>

              <div className="pt-2 flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => setActiveStep(2)}
                  className="px-3.5 py-2.5 rounded-xl border border-[#8294FF]/25 bg-[#111B32] hover:bg-[#223351] text-[#F1F4FF] text-xs font-medium flex items-center gap-1 transition-colors"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  Back
                </button>

                <button
                  type="button"
                  onClick={handleLoadPromptPreview}
                  disabled={!selectedBranch || !selectedOffer}
                  className="py-2.5 px-3.5 rounded-xl border border-[#8294FF]/25 bg-[#111B32] hover:bg-[#223351] hover:border-[#687EFF] text-[#F1F4FF] text-xs font-medium flex items-center gap-1.5 transition-all disabled:opacity-50"
                >
                  <Eye className="w-4 h-4 text-[#8294FF]" />
                  Prompt
                </button>

                <button
                  type="button"
                  onClick={handleGenerate}
                  disabled={!canCreate || generating || !selectedBranch || !selectedOffer}
                  className="btn-shine-wrap group flex-1 py-3 px-4 rounded-xl bg-gradient-to-r from-[#536BFF] to-[#687EFF] hover:from-[#5E76FF] hover:to-[#8294FF] text-[#F1F4FF] text-xs sm:text-sm font-semibold flex items-center justify-center gap-2 shadow-[0_10px_28px_-6px_rgba(83,107,255,0.65)] hover:shadow-[0_0_28px_rgba(104,126,255,0.6)] hover:scale-[1.02] transition-all active:scale-[0.98] disabled:opacity-50"
                >
                  <Sparkles className={`w-4 h-4 ${generating ? 'animate-spin' : ''}`} />
                  {generating ? 'Generating Draft...' : 'Generate Promotion'}
                </button>
              </div>
            </section>
          )}
        </div>

        {/* Right Visual Summary & Live Campaign Preview Column */}
        <div className="xl:col-span-7 space-y-5">
          {/* Selected Parameters Visual Summary Strip */}
          {selectedBranch && selectedOffer && (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 animate-fade-up">
              <div className="card-interactive bg-[#1B2943] border border-[#8294FF]/20 rounded-xl p-3.5">
                <span className="text-[10px] uppercase tracking-wider text-[#A8B4CD] flex items-center gap-1">
                  <Store className="w-3 h-3 text-[#8294FF]" />
                  Branch
                </span>
                <p className="text-xs font-semibold text-[#F1F4FF] mt-1 truncate">
                  {selectedBranch.name}
                </p>
                <p className="text-[11px] text-[#8294FF] font-mono">{selectedBranch.branchId}</p>
              </div>
              <div className="card-interactive bg-[#1B2943] border border-[#8294FF]/20 rounded-xl p-3.5">
                <span className="text-[10px] uppercase tracking-wider text-[#A8B4CD] flex items-center gap-1">
                  <Tag className="w-3 h-3 text-[#34D399]" />
                  Offer Value
                </span>
                <p className="text-xs font-bold text-[#34D399] mt-1">
                  ₹{selectedOffer.promotionalPrice}{' '}
                  <span className="line-through text-[#A8B4CD] font-normal">
                    ₹{selectedOffer.originalPrice}
                  </span>
                </p>
                <p className="text-[11px] text-[#8294FF] font-semibold">
                  {selectedOffer.discountPercentage}% OFF
                </p>
              </div>
              <div className="card-interactive bg-[#1B2943] border border-[#8294FF]/20 rounded-xl p-3.5">
                <span className="text-[10px] uppercase tracking-wider text-[#A8B4CD] flex items-center gap-1">
                  <Calendar className="w-3 h-3 text-[#FBBF24]" />
                  Validity
                </span>
                <p className="text-xs font-semibold text-[#F1F4FF] mt-1">
                  {selectedOffer.expirationDate.slice(0, 10)}
                </p>
                <p className="text-[11px] text-[#A8B4CD] truncate">{selectedOffer.offerId}</p>
              </div>
              <div className="card-interactive bg-[#1B2943] border border-[#8294FF]/20 rounded-xl p-3.5">
                <span className="text-[10px] uppercase tracking-wider text-[#A8B4CD] flex items-center gap-1">
                  <Languages className="w-3 h-3 text-[#8294FF]" />
                  Format
                </span>
                <p className="text-xs font-semibold text-[#F1F4FF] mt-1">{marketingChannel}</p>
                <p className="text-[11px] text-[#A8B4CD] truncate">
                  {language} • {audience}
                </p>
              </div>
            </div>
          )}

          {showPromptPreview && promptPreview && (
            <div className="bg-[#1B2943] border border-[#8294FF]/30 rounded-2xl p-5 shadow-card space-y-3 animate-fade-up">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-semibold text-[#F1F4FF]">
                    Prompt Inspector ({promptPreview.promptVersion})
                  </h3>
                  <p className="text-xs text-[#A8B4CD]">
                    Compiled system rules and approved context
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowPromptPreview(false)}
                  className="p-1.5 rounded-lg hover:bg-[#223351] text-[#A8B4CD] hover:text-[#F1F4FF] transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="grid grid-cols-1 gap-3">
                <pre className="text-[11px] bg-[#111B32] border border-[#8294FF]/20 rounded-xl p-3.5 whitespace-pre-wrap max-h-44 overflow-y-auto font-mono text-[#F1F4FF]">
                  {promptPreview.systemPrompt}
                </pre>
                <pre className="text-[11px] bg-[#111B32] border border-[#8294FF]/20 rounded-xl p-3.5 whitespace-pre-wrap max-h-48 overflow-y-auto font-mono text-[#F1F4FF]">
                  {promptPreview.userPrompt}
                </pre>
              </div>
            </div>
          )}

          {/* Live / Generated Campaign Preview Container */}
          <section className="bg-[#1B2943] border border-[#8294FF]/25 rounded-2xl p-5 sm:p-6 shadow-card">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-4 mb-4 border-b border-[#8294FF]/15">
              <div>
                <h2 className="text-base font-semibold text-[#F1F4FF]">
                  {promotion ? 'Generated Campaign & Verification' : 'Live Advertisement Preview'}
                </h2>
                <p className="text-xs text-[#A8B4CD] mt-0.5">
                  {promotion
                    ? `Campaign ${promotion.campaignId} • Channel-formatted draft with automated audit`
                    : 'Updates dynamically as you select branch, offer, language, and channel'}
                </p>
              </div>
              {promotion ? (
                <div className="flex flex-wrap items-center gap-2">
                  <AiModeBadge mode={promotion.generationMode} />
                  <StatusBadge status={promotion.status} size="md" />
                </div>
              ) : (
                <span className="px-2.5 py-1 rounded-lg bg-[#536BFF]/20 border border-[#687EFF]/40 text-[11px] font-semibold text-[#8294FF]">
                  Interactive Preview
                </span>
              )}
            </div>

            {generating ? (
              <div className="py-12 px-4 space-y-4 animate-pulse">
                <div className="flex items-center justify-center gap-2.5 text-sm font-medium text-[#8294FF]">
                  <Sparkles className="w-5 h-5 animate-spin text-[#536BFF]" />
                  Drafting compliant {language} campaign for {marketingChannel}...
                </div>
                <div className="max-w-lg mx-auto space-y-3">
                  <div className="h-4 bg-[#223351] rounded w-2/3 mx-auto" />
                  <div className="h-32 bg-[#111B32] border border-[#8294FF]/20 rounded-2xl" />
                </div>
              </div>
            ) : !promotion ? (
              selectedBranch && selectedOffer ? (
                <div className="space-y-4 animate-fade-up">
                  <ChannelAdPreview
                    channel={marketingChannel}
                    language={language}
                    branchName={selectedBranch.name}
                    branchCity={selectedBranch.city}
                    branchAddress={selectedBranch.address}
                    storeTimings={selectedBranch.storeTimings}
                    offerName={selectedOffer.offerName}
                    offerId={selectedOffer.offerId}
                    originalPrice={selectedOffer.originalPrice}
                    promotionalPrice={selectedOffer.promotionalPrice}
                    discountPercentage={selectedOffer.discountPercentage}
                    expirationDate={selectedOffer.expirationDate}
                    stockConditions={selectedOffer.stockConditions}
                    title={liveMockPreview.title}
                    message={liveMockPreview.message}
                    isLiveDraft
                  />
                  <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                    <p className="text-xs text-[#A8B4CD]">
                      Ready to generate AI-localized copy with 12-point offer verification.
                    </p>
                    {activeStep < 3 ? (
                      <button
                        type="button"
                        onClick={() => setActiveStep(3)}
                        className="px-4 py-2 rounded-xl bg-[#223351] hover:bg-[#536BFF]/30 border border-[#8294FF]/30 text-xs font-semibold text-[#F1F4FF] flex items-center gap-1.5 transition-all"
                      >
                        Go to Generate Step
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={handleGenerate}
                        disabled={!canCreate || generating}
                        className="btn-shine-wrap px-4 py-2 rounded-xl bg-gradient-to-r from-[#536BFF] to-[#687EFF] text-[#F1F4FF] text-xs font-semibold flex items-center gap-1.5 shadow-glow disabled:opacity-50"
                      >
                        <Sparkles className="w-3.5 h-3.5" />
                        Generate Promotion
                      </button>
                    )}
                  </div>
                </div>
              ) : (
                <div className="py-12 px-4 text-center text-xs text-[#A8B4CD]">
                  Select a branch and an active offer to preview your campaign.
                </div>
              )
            ) : (
              <div className="space-y-4 animate-fade-up">
                {validationChips.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {validationChips.map((chip) => (
                      <span
                        key={chip.label}
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-medium border ${
                          chip.ok
                            ? 'bg-[#143835] text-[#34D399] border-[#34D399]/30'
                            : 'bg-[#3A212C] text-[#F87171] border-[#F87171]/35'
                        }`}
                      >
                        {chip.ok ? (
                          <CheckCircle2 className="w-3 h-3" />
                        ) : (
                          <AlertCircle className="w-3 h-3" />
                        )}
                        {chip.ok ? chip.label : chip.failLabel}
                      </span>
                    ))}
                  </div>
                )}

                {editing ? (
                  <div className="space-y-3 bg-[#111B32] border border-[#8294FF]/25 rounded-xl p-4">
                    <div>
                      <label className="block text-xs font-medium text-[#F1F4FF] mb-1">
                        Promotion Title
                      </label>
                      <input
                        type="text"
                        value={editTitle}
                        onChange={(e) => setEditTitle(e.target.value)}
                        className="w-full px-3 py-2 text-sm border border-[#8294FF]/25 rounded-lg bg-[#1B2943] text-[#F1F4FF] focus:outline-none focus:border-[#536BFF]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-[#F1F4FF] mb-1">
                        Localized Copy
                      </label>
                      <textarea
                        rows={7}
                        value={editMessage}
                        onChange={(e) => setEditMessage(e.target.value)}
                        className="w-full px-3 py-2 text-sm border border-[#8294FF]/25 rounded-lg bg-[#1B2943] text-[#F1F4FF] focus:outline-none focus:border-[#536BFF]"
                      />
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={handleSaveEdit}
                        className="px-4 py-2 rounded-lg bg-gradient-to-r from-[#536BFF] to-[#687EFF] text-[#F1F4FF] text-xs font-semibold transition-all"
                      >
                        Save Edits
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setEditing(false);
                          setEditTitle(promotion.generatedTitle);
                          setEditMessage(promotion.currentDraftMessage);
                        }}
                        className="px-4 py-2 rounded-lg border border-[#8294FF]/25 bg-[#1B2943] text-xs font-medium text-[#F1F4FF] hover:bg-[#223351] transition-colors"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                ) : (
                  <ChannelAdPreview
                    channel={promotion.marketingChannel}
                    language={promotion.language}
                    branchName={promotion.branchSnapshot.name}
                    branchCity={promotion.branchSnapshot.city}
                    branchAddress={promotion.branchSnapshot.address}
                    storeTimings={promotion.branchSnapshot.storeTimings}
                    offerName={promotion.offerSnapshot.offerName}
                    offerId={promotion.offerId}
                    originalPrice={promotion.offerSnapshot.originalPrice}
                    promotionalPrice={promotion.offerSnapshot.promotionalPrice}
                    discountPercentage={promotion.offerSnapshot.discountPercentage}
                    expirationDate={promotion.offerSnapshot.expirationDate}
                    stockConditions={promotion.offerSnapshot.stockConditions}
                    title={promotion.generatedTitle}
                    message={promotion.currentDraftMessage}
                    campaignId={promotion.campaignId}
                  />
                )}

                <div className="flex flex-wrap items-center gap-2.5 pt-2">
                  <button
                    type="button"
                    onClick={handleRegenerate}
                    disabled={!canCreate || generating || promotion.status === 'Pending Approval'}
                    className="px-3 py-2 rounded-xl border border-[#8294FF]/25 bg-[#111B32] hover:bg-[#223351] hover:border-[#687EFF] text-xs font-medium text-[#F1F4FF] flex items-center gap-1.5 transition-all disabled:opacity-45"
                  >
                    <RefreshCw className="w-3.5 h-3.5 text-[#8294FF]" />
                    Regenerate
                  </button>

                  <button
                    type="button"
                    onClick={handleCopy}
                    className="px-3 py-2 rounded-xl border border-[#8294FF]/25 bg-[#111B32] hover:bg-[#223351] hover:border-[#687EFF] text-xs font-medium text-[#F1F4FF] flex items-center gap-1.5 transition-all"
                  >
                    <Copy className="w-3.5 h-3.5 text-[#8294FF]" />
                    {copied ? 'Copied' : 'Copy'}
                  </button>

                  <button
                    type="button"
                    onClick={() => setEditing(true)}
                    disabled={!canCreate || promotion.status === 'Pending Approval'}
                    className="px-3 py-2 rounded-xl border border-[#8294FF]/25 bg-[#111B32] hover:bg-[#223351] hover:border-[#687EFF] text-xs font-medium text-[#F1F4FF] flex items-center gap-1.5 transition-all disabled:opacity-45"
                  >
                    <Edit3 className="w-3.5 h-3.5 text-[#8294FF]" />
                    Edit
                  </button>

                  <button
                    type="button"
                    onClick={handleValidate}
                    disabled={validating}
                    className="px-3.5 py-2 rounded-xl bg-[#223351] hover:bg-[#2A3F65] border border-[#8294FF]/35 text-[#F1F4FF] text-xs font-semibold flex items-center gap-1.5 transition-all disabled:opacity-50"
                  >
                    <ShieldCheck className="w-3.5 h-3.5 text-[#8294FF]" />
                    {validating ? 'Validating...' : 'Validate Offer'}
                  </button>

                  <button
                    type="button"
                    onClick={handleSubmitForApproval}
                    disabled={
                      !canCreate ||
                      submitting ||
                      promotion.status === 'Pending Approval' ||
                      promotion.latestValidationStatus !== 'Passed'
                    }
                    className="btn-shine-wrap ml-auto px-4 py-2 rounded-xl bg-gradient-to-r from-[#536BFF] to-[#687EFF] hover:from-[#5E76FF] hover:to-[#8294FF] text-[#F1F4FF] text-xs font-semibold flex items-center gap-1.5 shadow-[0_8px_20px_-6px_rgba(83,107,255,0.6)] transition-all disabled:opacity-45"
                  >
                    <Send className="w-3.5 h-3.5" />
                    {submitting
                      ? 'Submitting...'
                      : promotion.status === 'Pending Approval'
                      ? 'Submitted'
                      : 'Submit for Approval'}
                  </button>
                </div>
              </div>
            )}
          </section>

          {validationReport && <ValidationPanel report={validationReport} />}
        </div>
      </div>
    </div>
  );
}
