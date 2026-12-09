import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Search,
  Filter,
  Eye,
  X,
  CheckCircle2,
  Clock,
  UploadCloud,
  AlertCircle,
  RotateCcw,
  Megaphone,
  XCircle,
  LayoutGrid,
  List,
  ArrowUpDown,
  BarChart3,
  Globe2,
  Calendar,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import { apiRequest } from '../api/client';
import { ApprovalRecord, Branch, Promotion, ValidationReport } from '../types';
import { AiModeBadge, StatusBadge } from '../components/StatusBadge';
import { ValidationPanel } from '../components/ValidationPanel';
import { ChannelAdPreview } from '../components/ChannelAdPreview';
import { useAuth } from '../context/AuthContext';
import { useExperience } from '../context/ExperienceContext';

type SortKey = 'updated_desc' | 'campaign_asc' | 'discount_desc' | 'status_asc';

const TOOLTIP_STYLE = {
  backgroundColor: '#192844',
  border: '1px solid rgba(130, 148, 255, 0.3)',
  borderRadius: '12px',
  color: '#F1F4FF',
  fontSize: '12px',
  boxShadow: '0 14px 32px rgba(4, 9, 22, 0.75)',
};

export function PromotionLibraryPage() {
  const { user } = useAuth();
  const { triggerWorkflowEvent } = useExperience();
  const [searchParams, setSearchParams] = useSearchParams();
  const [promotions, setPromotions] = useState<Promotion[]>([]);
  const [allPromotions, setAllPromotions] = useState<Promotion[]>([]);
  const [branches, setBranches] = useState<Branch[]>([]);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState('');
  const [branchFilter, setBranchFilter] = useState('');
  const [languageFilter, setLanguageFilter] = useState('');
  const [channelFilter, setChannelFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [sortBy, setSortBy] = useState<SortKey>('updated_desc');
  const [viewMode, setViewMode] = useState<'table' | 'grid'>('table');

  const [selectedDetail, setSelectedDetail] = useState<{
    promotion: Promotion;
    latestValidation: ValidationReport | null;
    approvalHistory: ApprovalRecord[];
  } | null>(null);
  const [publishing, setPublishing] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const loadLibrary = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (branchFilter) params.set('branchId', branchFilter);
      if (languageFilter) params.set('language', languageFilter);
      if (channelFilter) params.set('marketingChannel', channelFilter);
      if (statusFilter) params.set('status', statusFilter);
      if (search.trim()) params.set('search', search.trim());
      if (dateFrom) params.set('dateFrom', dateFrom);

      const queryString = params.toString();
      const [pRes, allRes, bRes] = await Promise.all([
        apiRequest<{ promotions: Promotion[] }>(`/promotions?${queryString}`),
        queryString
          ? apiRequest<{ promotions: Promotion[] }>('/promotions')
          : Promise.resolve(null),
        apiRequest<{ branches: Branch[] }>('/branches'),
      ]);
      setPromotions(pRes.promotions);
      setAllPromotions(allRes ? allRes.promotions : pRes.promotions);
      setBranches(bRes.branches);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadLibrary();
  }, [branchFilter, languageFilter, channelFilter, statusFilter, dateFrom]);

  useEffect(() => {
    const campaignParam = searchParams.get('campaign');
    if (campaignParam) {
      openDetail(campaignParam);
    }
  }, [searchParams]);

  const openDetail = async (campaignId: string) => {
    setFeedback(null);
    const res = await apiRequest<{
      promotion: Promotion;
      latestValidation: ValidationReport | null;
      approvalHistory: ApprovalRecord[];
    }>(`/promotions/${encodeURIComponent(campaignId)}`);
    setSelectedDetail(res);
  };

  const handlePublish = async (campaignId: string) => {
    setPublishing(true);
    setFeedback(null);
    try {
      await apiRequest(`/promotions/${encodeURIComponent(campaignId)}/publish`, {
        method: 'POST',
      });
      setFeedback({
        type: 'success',
        text: `Campaign ${campaignId} marked as Published and archived in the library.`,
      });
      triggerWorkflowEvent({
        event: 'published',
        tone: 'success',
        title: 'Campaign Published',
        message: `${campaignId} archived in the Promotion Library.`,
        dedupeKey: `publish-lib-${campaignId}`,
      });
      await openDetail(campaignId);
      await loadLibrary();
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Publishing failed.',
      });
    } finally {
      setPublishing(false);
    }
  };

  const canPublish = (p: Promotion) => {
    if (p.status !== 'Approved') return false;
    if (user?.role === 'administrator') return true;
    if (user?.role === 'branch_manager') {
      return user.assignedBranchIds.includes(p.branchId);
    }
    return false;
  };

  const hasFilters = Boolean(
    search || branchFilter || languageFilter || channelFilter || statusFilter || dateFrom
  );

  const clearFilters = () => {
    setSearch('');
    setBranchFilter('');
    setLanguageFilter('');
    setChannelFilter('');
    setStatusFilter('');
    setDateFrom('');
  };

  // Real KPI stats computed from all library records
  const stats = useMemo(() => {
    const total = allPromotions.length;
    const published = allPromotions.filter((p) => p.status === 'Published').length;
    const pending = allPromotions.filter(
      (p) => p.status === 'Pending Approval' || p.status === 'Validated' || p.status === 'Draft'
    ).length;
    const failed = allPromotions.filter(
      (p) => p.status === 'Validation Failed' || p.status === 'Rejected'
    ).length;
    return { total, published, pending, failed };
  }, [allPromotions]);

  // Real chart: Channel performance & compliance breakdown
  const channelChartData = useMemo(() => {
    const channels = ['WhatsApp', 'Instagram', 'SMS', 'Email'] as const;
    return channels.map((ch) => {
      const items = allPromotions.filter((p) => p.marketingChannel === ch);
      return {
        channel: ch,
        Compliant: items.filter(
          (p) => p.status === 'Published' || p.status === 'Approved' || p.status === 'Validated'
        ).length,
        Pending: items.filter((p) => p.status === 'Pending Approval' || p.status === 'Draft').length,
        Flagged: items.filter(
          (p) => p.status === 'Validation Failed' || p.status === 'Rejected'
        ).length,
      };
    });
  }, [allPromotions]);

  // Real language & branch summary
  const languageBreakdown = useMemo(() => {
    const langs = ['English', 'Hindi', 'Marathi'] as const;
    const total = allPromotions.length || 1;
    return langs.map((lang) => {
      const count = allPromotions.filter((p) => p.language === lang).length;
      return {
        lang,
        count,
        pct: allPromotions.length ? Math.round((count / total) * 100) : 0,
      };
    });
  }, [allPromotions]);

  const sortedPromotions = useMemo(() => {
    const copy = [...promotions];
    switch (sortBy) {
      case 'campaign_asc':
        return copy.sort((a, b) => a.campaignId.localeCompare(b.campaignId));
      case 'discount_desc':
        return copy.sort(
          (a, b) =>
            (b.offerSnapshot?.discountPercentage || 0) -
            (a.offerSnapshot?.discountPercentage || 0)
        );
      case 'status_asc':
        return copy.sort((a, b) => a.status.localeCompare(b.status));
      case 'updated_desc':
      default:
        return copy.sort(
          (a, b) =>
            new Date(b.updatedAt || b.createdAt).getTime() -
            new Date(a.updatedAt || a.createdAt).getTime()
        );
    }
  }, [promotions, sortBy]);

  const kpiCards = [
    {
      label: 'Total Campaigns',
      value: stats.total,
      sub: 'All repository records',
      icon: Megaphone,
      tone: 'bg-[#536BFF]/20 text-[#8294FF] border-[#536BFF]/40',
      filterValue: '',
    },
    {
      label: 'Published Campaigns',
      value: stats.published,
      sub: 'Archived & ready for use',
      icon: CheckCircle2,
      tone: 'bg-[#143835] text-[#34D399] border-[#34D399]/35',
      filterValue: 'Published',
    },
    {
      label: 'Pending Campaigns',
      value: stats.pending,
      sub: 'In draft or manager queue',
      icon: Clock,
      tone: 'bg-[#352B1D] text-[#FBBF24] border-[#FBBF24]/35',
      filterValue: 'Pending Approval',
    },
    {
      label: 'Failed / Rejected',
      value: stats.failed,
      sub: 'Requires compliance fix',
      icon: XCircle,
      tone: 'bg-[#3A212C] text-[#F87171] border-[#F87171]/35',
      filterValue: 'Validation Failed',
    },
  ];

  return (
    <div className="space-y-6">
      {/* Campaign Statistics Row */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {kpiCards.map((card, i) => {
          const Icon = card.icon;
          const activeFilter = card.filterValue && statusFilter === card.filterValue;
          return (
            <button
              key={card.label}
              type="button"
              onClick={() => setStatusFilter(activeFilter ? '' : card.filterValue)}
              style={{ animationDelay: `${i * 55}ms` }}
              className={`animate-fade-up card-interactive text-left rounded-xl p-5 border shadow-card flex items-center justify-between gap-4 ${
                activeFilter
                  ? 'bg-gradient-to-br from-[#536BFF]/25 to-[#223351] border-[#687EFF] shadow-glow'
                  : 'bg-gradient-to-br from-[#1B2943] to-[#223351]/85 border-[#8294FF]/20'
              }`}
            >
              <div>
                <p className="text-xs font-medium text-[#A8B4CD]">{card.label}</p>
                <p className="font-display text-3xl font-bold text-[#F1F4FF] mt-1.5">
                  {card.value}
                </p>
                <p className="text-[11px] text-[#A8B4CD]/80 mt-1">{card.sub}</p>
              </div>
              <div
                className={`w-11 h-11 rounded-xl border flex items-center justify-center shrink-0 ${card.tone}`}
              >
                <Icon className="w-5 h-5" />
              </div>
            </button>
          );
        })}
      </section>

      {/* Campaign Performance & Language Overview */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-8 card-interactive bg-[#1B2943] border border-[#8294FF]/20 rounded-2xl p-5 shadow-card">
          <div className="flex items-center justify-between gap-2 mb-4">
            <div>
              <h2 className="text-sm font-semibold text-[#F1F4FF] flex items-center gap-2">
                <BarChart3 className="w-4 h-4 text-[#8294FF]" />
                Channel Campaign Breakdown
              </h2>
              <p className="text-xs text-[#A8B4CD] mt-0.5">
                Compliance outcomes across marketing channels
              </p>
            </div>
            <span className="text-[11px] text-[#8294FF] font-medium">
              {allPromotions.length} Total
            </span>
          </div>

          {allPromotions.length === 0 ? (
            <div className="h-52 flex items-center justify-center text-xs text-[#A8B4CD]">
              No campaign data available yet.
            </div>
          ) : (
            <div className="h-52">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={channelChartData} margin={{ top: 6, right: 12, left: -22, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(130, 148, 255, 0.12)" />
                  <XAxis
                    dataKey="channel"
                    tick={{ fill: '#A8B4CD', fontSize: 11 }}
                    axisLine={{ stroke: 'rgba(130, 148, 255, 0.2)' }}
                    tickLine={false}
                  />
                  <YAxis
                    allowDecimals={false}
                    tick={{ fill: '#A8B4CD', fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip contentStyle={TOOLTIP_STYLE} />
                  <Legend wrapperStyle={{ fontSize: '11px', color: '#A8B4CD' }} />
                  <Bar dataKey="Compliant" stackId="a" fill="#536BFF" radius={[0, 0, 4, 4]} />
                  <Bar dataKey="Pending" stackId="a" fill="#FBBF24" />
                  <Bar dataKey="Flagged" stackId="a" fill="#F87171" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="lg:col-span-4 card-interactive bg-[#1B2943] border border-[#8294FF]/20 rounded-2xl p-5 shadow-card flex flex-col justify-between">
          <div>
            <h2 className="text-sm font-semibold text-[#F1F4FF] flex items-center gap-2">
              <Globe2 className="w-4 h-4 text-[#8294FF]" />
              Localization Mix
            </h2>
            <p className="text-xs text-[#A8B4CD] mt-0.5">
              Distribution by campaign language
            </p>
          </div>

          <div className="space-y-4 my-4">
            {languageBreakdown.map((item) => (
              <div key={item.lang} className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-[#F1F4FF]">{item.lang}</span>
                  <span className="text-[#A8B4CD]">
                    {item.count} ({item.pct}%)
                  </span>
                </div>
                <div className="h-2 rounded-full bg-[#111B32] overflow-hidden border border-[#8294FF]/15">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-[#536BFF] to-[#8294FF] transition-all duration-500"
                    style={{ width: `${item.pct}%` }}
                  />
                </div>
              </div>
            ))}
          </div>

          <div className="pt-3 border-t border-[#8294FF]/15 flex items-center justify-between text-[11px] text-[#A8B4CD]">
            <span>Active Branches</span>
            <span className="font-semibold text-[#F1F4FF]">
              {branches.filter((b) => b.isActive).length} locations
            </span>
          </div>
        </div>
      </section>

      {/* Search, Filters & Sort Controls */}
      <section className="bg-[#1B2943] border border-[#8294FF]/20 rounded-2xl p-5 shadow-card space-y-3.5">
        <div className="flex flex-col md:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[#A8B4CD] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && loadLibrary()}
              placeholder="Search by Campaign ID, promotion name, offer, or copy..."
              className="w-full pl-10 pr-3.5 py-2.5 text-sm bg-[#111B32] border border-[#8294FF]/25 rounded-xl text-[#F1F4FF] placeholder:text-[#A8B4CD]/60 focus:outline-none focus:ring-2 focus:ring-[#536BFF]/25 focus:border-[#536BFF] transition-all"
            />
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={loadLibrary}
              className="btn-shine-wrap px-4 py-2.5 rounded-xl bg-gradient-to-r from-[#536BFF] to-[#687EFF] text-[#F1F4FF] text-xs font-semibold flex items-center justify-center gap-1.5 shadow-[0_6px_18px_-4px_rgba(83,107,255,0.5)] transition-all"
            >
              <Filter className="w-3.5 h-3.5" />
              Search
            </button>
            {hasFilters && (
              <button
                type="button"
                onClick={clearFilters}
                className="px-3 py-2.5 rounded-xl border border-[#8294FF]/25 bg-[#111B32] hover:bg-[#223351] text-[#A8B4CD] hover:text-[#F1F4FF] text-xs font-medium flex items-center gap-1 transition-colors"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Reset
              </button>
            )}
            <div className="flex items-center rounded-xl bg-[#111B32] border border-[#8294FF]/25 p-1">
              <button
                type="button"
                onClick={() => setViewMode('table')}
                title="Table View"
                className={`p-1.5 rounded-lg transition-colors ${
                  viewMode === 'table'
                    ? 'bg-[#536BFF] text-white'
                    : 'text-[#A8B4CD] hover:text-[#F1F4FF]'
                }`}
              >
                <List className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setViewMode('grid')}
                title="Card Grid View"
                className={`p-1.5 rounded-lg transition-colors ${
                  viewMode === 'grid'
                    ? 'bg-[#536BFF] text-white'
                    : 'text-[#A8B4CD] hover:text-[#F1F4FF]'
                }`}
              >
                <LayoutGrid className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
          <select
            value={branchFilter}
            onChange={(e) => setBranchFilter(e.target.value)}
            className="px-3 py-2 text-xs bg-[#111B32] border border-[#8294FF]/25 rounded-xl text-[#F1F4FF] focus:outline-none focus:border-[#536BFF]"
          >
            <option value="">All Branches</option>
            {branches.map((b) => (
              <option key={b.branchId} value={b.branchId}>
                {b.branchId} — {b.city}
              </option>
            ))}
          </select>

          <select
            value={languageFilter}
            onChange={(e) => setLanguageFilter(e.target.value)}
            className="px-3 py-2 text-xs bg-[#111B32] border border-[#8294FF]/25 rounded-xl text-[#F1F4FF] focus:outline-none focus:border-[#536BFF]"
          >
            <option value="">All Languages</option>
            <option value="English">English</option>
            <option value="Hindi">Hindi</option>
            <option value="Marathi">Marathi</option>
          </select>

          <select
            value={channelFilter}
            onChange={(e) => setChannelFilter(e.target.value)}
            className="px-3 py-2 text-xs bg-[#111B32] border border-[#8294FF]/25 rounded-xl text-[#F1F4FF] focus:outline-none focus:border-[#536BFF]"
          >
            <option value="">All Channels</option>
            <option value="WhatsApp">WhatsApp</option>
            <option value="Instagram">Instagram</option>
            <option value="SMS">SMS</option>
            <option value="Email">Email</option>
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 text-xs bg-[#111B32] border border-[#8294FF]/25 rounded-xl text-[#F1F4FF] focus:outline-none focus:border-[#536BFF]"
          >
            <option value="">All Statuses</option>
            <option value="Draft">Draft</option>
            <option value="Validated">Validated</option>
            <option value="Validation Failed">Validation Failed</option>
            <option value="Pending Approval">Pending Approval</option>
            <option value="Approved">Approved</option>
            <option value="Rejected">Rejected</option>
            <option value="Published">Published</option>
          </select>

          <input
            type="date"
            value={dateFrom}
            onChange={(e) => setDateFrom(e.target.value)}
            className="px-3 py-2 text-xs bg-[#111B32] border border-[#8294FF]/25 rounded-xl text-[#F1F4FF] focus:outline-none focus:border-[#536BFF]"
            title="Created from date"
          />

          <div className="relative">
            <ArrowUpDown className="w-3.5 h-3.5 text-[#8294FF] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortKey)}
              className="w-full pl-8 pr-3 py-2 text-xs bg-[#111B32] border border-[#8294FF]/25 rounded-xl text-[#F1F4FF] focus:outline-none focus:border-[#536BFF]"
            >
              <option value="updated_desc">Newest Updated</option>
              <option value="campaign_asc">Campaign ID</option>
              <option value="discount_desc">Highest Discount</option>
              <option value="status_asc">Status</option>
            </select>
          </div>
        </div>
      </section>

      {/* Promotions Repository (Table or Card Grid) */}
      <section className="bg-[#1B2943] border border-[#8294FF]/20 rounded-2xl shadow-card overflow-hidden">
        <div className="px-5 py-4 border-b border-[#8294FF]/15 flex items-center justify-between">
          <div>
            <h2 className="text-sm font-semibold text-[#F1F4FF]">Campaign Repository</h2>
            <p className="text-[11px] text-[#A8B4CD] mt-0.5">
              Click any campaign to inspect offer locks, localized copy, and audit logs
            </p>
          </div>
          <span className="px-2.5 py-1 rounded-lg bg-[#223351] border border-[#8294FF]/25 text-xs font-medium text-[#8294FF]">
            {sortedPromotions.length} record(s)
          </span>
        </div>

        {loading ? (
          <div className="p-8 text-sm text-[#A8B4CD] animate-pulse">Loading promotion library...</div>
        ) : sortedPromotions.length === 0 ? (
          <div className="p-12 text-center text-sm text-[#A8B4CD]">
            No promotions match your selected filters.
          </div>
        ) : viewMode === 'table' ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#111B32]/85 border-b border-[#8294FF]/15 text-[11px] font-semibold uppercase tracking-wider text-[#A8B4CD]">
                  <th className="py-3.5 px-4 whitespace-nowrap">Campaign ID</th>
                  <th className="py-3.5 px-4">Promotion & Offer</th>
                  <th className="py-3.5 px-4">Branch</th>
                  <th className="py-3.5 px-4 whitespace-nowrap">Language / Channel</th>
                  <th className="py-3.5 px-4 whitespace-nowrap">Validation</th>
                  <th className="py-3.5 px-4 whitespace-nowrap">Approval Status</th>
                  <th className="py-3.5 px-4 whitespace-nowrap">Updated</th>
                  <th className="py-3.5 px-4 text-right whitespace-nowrap">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#8294FF]/15 text-xs">
                {sortedPromotions.map((p) => (
                  <tr
                    key={p.campaignId}
                    onClick={() => openDetail(p.campaignId)}
                    className="group hover:bg-[#223351]/75 transition-all duration-150 cursor-pointer"
                  >
                    <td className="py-4 px-4 font-mono font-semibold text-[#8294FF] whitespace-nowrap">
                      {p.campaignId}
                    </td>
                    <td className="py-4 px-4 min-w-[220px]">
                      <p className="font-semibold text-[#F1F4FF] leading-snug group-hover:text-white">
                        {p.promotionName}
                      </p>
                      <p className="text-[11px] text-[#A8B4CD] mt-0.5">
                        {p.offerId} • ₹{p.offerSnapshot.originalPrice} →{' '}
                        <span className="text-[#34D399] font-semibold">
                          ₹{p.offerSnapshot.promotionalPrice}
                        </span>{' '}
                        ({p.offerSnapshot.discountPercentage}% OFF)
                      </p>
                    </td>
                    <td className="py-4 px-4 text-[#A8B4CD] min-w-[160px]">
                      {p.branchSnapshot?.name || p.branchId}
                    </td>
                    <td className="py-4 px-4 whitespace-nowrap">
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[#111B32] border border-[#8294FF]/20 text-[#F1F4FF]">
                        {p.language} • {p.marketingChannel}
                      </span>
                    </td>
                    <td className="py-4 px-4 whitespace-nowrap">
                      <StatusBadge status={p.latestValidationStatus} />
                    </td>
                    <td className="py-4 px-4 whitespace-nowrap">
                      <StatusBadge status={p.status} />
                    </td>
                    <td className="py-4 px-4 text-[#A8B4CD] whitespace-nowrap">
                      {new Date(p.updatedAt || p.createdAt).toLocaleDateString('en-GB')}
                    </td>
                    <td
                      className="py-4 px-4 text-right whitespace-nowrap"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <button
                        type="button"
                        onClick={() => openDetail(p.campaignId)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#8294FF]/30 bg-[#111B32] group-hover:bg-[#536BFF] group-hover:border-[#8294FF] group-hover:text-white text-xs font-medium text-[#8294FF] transition-all"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        Inspect
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="p-5 grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {sortedPromotions.map((p) => (
              <div
                key={p.campaignId}
                onClick={() => openDetail(p.campaignId)}
                className="card-interactive cursor-pointer rounded-2xl bg-[#111B32]/85 border border-[#8294FF]/20 p-5 flex flex-col justify-between gap-4"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs font-semibold text-[#8294FF]">
                      {p.campaignId}
                    </span>
                    <StatusBadge status={p.status} />
                  </div>
                  <div>
                    <h3 className="text-sm font-semibold text-[#F1F4FF] leading-snug">
                      {p.promotionName}
                    </h3>
                    <p className="text-xs text-[#A8B4CD] mt-1">
                      {p.branchSnapshot?.name || p.branchId}
                    </p>
                  </div>
                  <div className="rounded-xl bg-[#1B2943] border border-[#8294FF]/15 p-3 flex items-center justify-between text-xs">
                    <div>
                      <span className="text-[10px] text-[#A8B4CD] block">{p.offerId}</span>
                      <span className="font-bold text-[#34D399]">
                        ₹{p.offerSnapshot.promotionalPrice}{' '}
                        <span className="line-through text-[#A8B4CD] font-normal">
                          ₹{p.offerSnapshot.originalPrice}
                        </span>
                      </span>
                    </div>
                    <span className="px-2 py-0.5 rounded bg-[#536BFF]/25 text-[#8294FF] font-semibold">
                      {p.offerSnapshot.discountPercentage}% OFF
                    </span>
                  </div>
                </div>

                <div className="pt-3 border-t border-[#8294FF]/15 flex items-center justify-between gap-2 text-xs">
                  <span className="text-[#A8B4CD] flex items-center gap-1">
                    <Calendar className="w-3.5 h-3.5 text-[#8294FF]" />
                    {p.language} • {p.marketingChannel}
                  </span>
                  <StatusBadge status={p.latestValidationStatus} />
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Promotion Detail Modal */}
      {selectedDetail && (
        <div className="fixed inset-0 z-50 bg-[#070D1C]/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#111B32] w-full max-w-4xl max-h-[90vh] rounded-2xl border border-[#8294FF]/30 shadow-elevated flex flex-col overflow-hidden animate-fade-up">
            <div className="bg-[#192844] px-6 py-4 border-b border-[#8294FF]/20 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-xs font-semibold text-[#8294FF]">
                    {selectedDetail.promotion.campaignId}
                  </span>
                  <StatusBadge status={selectedDetail.promotion.status} size="md" />
                  <AiModeBadge mode={selectedDetail.promotion.generationMode} />
                </div>
                <h3 className="text-base font-semibold text-[#F1F4FF] mt-1 truncate">
                  {selectedDetail.promotion.promotionName}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => {
                  setSelectedDetail(null);
                  if (searchParams.has('campaign')) {
                    searchParams.delete('campaign');
                    setSearchParams(searchParams);
                  }
                }}
                className="p-2 rounded-lg hover:bg-[#223351] text-[#A8B4CD] hover:text-[#F1F4FF] transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-5">
              {feedback && (
                <div
                  className={`p-3.5 rounded-xl border text-xs flex items-center gap-2 ${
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
                <div className="lg:col-span-5 bg-[#1B2943] border border-[#8294FF]/20 rounded-2xl p-4 space-y-2.5 text-xs">
                  <h4 className="font-semibold text-[#F1F4FF] text-sm pb-2 border-b border-[#8294FF]/15">
                    Approved Offer ({selectedDetail.promotion.offerId})
                  </h4>
                  <p className="text-[#A8B4CD]">
                    <strong className="text-[#F1F4FF]">Offer:</strong>{' '}
                    {selectedDetail.promotion.offerSnapshot.offerName}
                  </p>
                  <p className="text-[#A8B4CD]">
                    <strong className="text-[#F1F4FF]">Pricing:</strong> Original ₹
                    {selectedDetail.promotion.offerSnapshot.originalPrice} | Discount{' '}
                    {selectedDetail.promotion.offerSnapshot.discountPercentage}% | Promo{' '}
                    <span className="text-[#34D399] font-semibold">
                      ₹{selectedDetail.promotion.offerSnapshot.promotionalPrice}
                    </span>
                  </p>
                  <p className="text-[#A8B4CD]">
                    <strong className="text-[#F1F4FF]">Validity:</strong>{' '}
                    {selectedDetail.promotion.offerSnapshot.startDate.slice(0, 10)} to{' '}
                    {selectedDetail.promotion.offerSnapshot.expirationDate.slice(0, 10)}
                  </p>
                  <p className="text-[#A8B4CD]">
                    <strong className="text-[#F1F4FF]">Exclusions:</strong>{' '}
                    {selectedDetail.promotion.offerSnapshot.applicableExclusions.join('; ') || 'None'}
                  </p>
                  <p className="text-[#A8B4CD]">
                    <strong className="text-[#F1F4FF]">Stock:</strong>{' '}
                    {selectedDetail.promotion.offerSnapshot.stockConditions}
                  </p>
                  <p className="text-[#A8B4CD]">
                    <strong className="text-[#F1F4FF]">Branch:</strong>{' '}
                    {selectedDetail.promotion.branchSnapshot.name} (
                    {selectedDetail.promotion.branchId})
                  </p>
                </div>

                <div className="lg:col-span-7">
                  <ChannelAdPreview
                    channel={selectedDetail.promotion.marketingChannel}
                    language={selectedDetail.promotion.language}
                    branchName={selectedDetail.promotion.branchSnapshot.name}
                    branchCity={selectedDetail.promotion.branchSnapshot.city}
                    branchAddress={selectedDetail.promotion.branchSnapshot.address}
                    storeTimings={selectedDetail.promotion.branchSnapshot.storeTimings}
                    offerName={selectedDetail.promotion.offerSnapshot.offerName}
                    offerId={selectedDetail.promotion.offerId}
                    originalPrice={selectedDetail.promotion.offerSnapshot.originalPrice}
                    promotionalPrice={selectedDetail.promotion.offerSnapshot.promotionalPrice}
                    discountPercentage={selectedDetail.promotion.offerSnapshot.discountPercentage}
                    expirationDate={selectedDetail.promotion.offerSnapshot.expirationDate}
                    stockConditions={selectedDetail.promotion.offerSnapshot.stockConditions}
                    title={selectedDetail.promotion.generatedTitle}
                    message={
                      selectedDetail.promotion.finalApprovedCopy ||
                      selectedDetail.promotion.currentDraftMessage
                    }
                    campaignId={selectedDetail.promotion.campaignId}
                  />
                </div>
              </div>

              {canPublish(selectedDetail.promotion) && (
                <div className="bg-[#143835]/80 border border-[#34D399]/35 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
                  <div className="text-xs text-[#F1F4FF]">
                    <p className="font-semibold text-[#34D399]">Ready to Publish</p>
                    <p className="text-[#A8B4CD] mt-0.5">
                      Archives the final approved copy in the Promotion Library.
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={publishing}
                    onClick={() => handlePublish(selectedDetail.promotion.campaignId)}
                    className="btn-shine-wrap px-4 py-2.5 rounded-xl bg-gradient-to-r from-[#536BFF] to-[#687EFF] text-[#F1F4FF] text-xs font-semibold flex items-center gap-1.5 shadow-glow"
                  >
                    <UploadCloud className="w-4 h-4" />
                    {publishing ? 'Publishing...' : 'Publish Approved Copy'}
                  </button>
                </div>
              )}

              <div className="bg-[#1B2943] border border-[#8294FF]/20 rounded-2xl p-4">
                <h4 className="text-sm font-semibold text-[#F1F4FF] mb-3 flex items-center gap-2">
                  <Clock className="w-4 h-4 text-[#8294FF]" />
                  Approval & Audit History
                </h4>
                {selectedDetail.approvalHistory.length === 0 ? (
                  <p className="text-xs text-[#A8B4CD]">
                    No submission or approval actions recorded.
                  </p>
                ) : (
                  <div className="space-y-2.5">
                    {selectedDetail.approvalHistory.map((rec) => (
                      <div
                        key={rec.approvalId}
                        className="flex items-start justify-between gap-3 text-xs border-l-2 border-[#536BFF] pl-3 py-1"
                      >
                        <div>
                          <p className="font-medium text-[#F1F4FF]">
                            {rec.decision} by {rec.actorName} ({rec.actorRole.replace('_', ' ')})
                          </p>
                          <p className="text-[#A8B4CD] mt-0.5">{rec.reason}</p>
                        </div>
                        <span className="text-[11px] text-[#A8B4CD] whitespace-nowrap">
                          {new Date(rec.timestamp).toLocaleString()}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {selectedDetail.latestValidation && (
                <ValidationPanel report={selectedDetail.latestValidation} />
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
