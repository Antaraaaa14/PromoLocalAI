import React, { useEffect, useMemo, useState } from 'react';
import {
  Plus,
  Edit3,
  Power,
  X,
  AlertCircle,
  Clock,
  Tag,
  CheckCircle2,
  CalendarClock,
  Ban,
  BarChart3,
  PieChart as PieChartIcon,
  Search,
  PackageCheck,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import { apiRequest } from '../api/client';
import { Branch, Offer } from '../types';
import { StatusBadge } from '../components/StatusBadge';
import { useAuth } from '../context/AuthContext';

function daysUntilExpiration(expirationDate: string): number {
  return Math.ceil((new Date(expirationDate).getTime() - Date.now()) / 86400000);
}

function isExpiringWithinDays(offer: Offer, days: number): boolean {
  if (offer.computedStatus !== 'Active') return false;
  const msLeft = new Date(offer.expirationDate).getTime() - Date.now();
  return msLeft >= 0 && msLeft <= days * 86400000;
}

function computeValidityProgress(offer: Offer): number {
  const start = new Date(offer.startDate).getTime();
  const end = new Date(offer.expirationDate).getTime();
  const now = Date.now();
  if (end <= start) return 100;
  if (now <= start) return 0;
  if (now >= end) return 100;
  return Math.round(((now - start) / (end - start)) * 100);
}

const TOOLTIP_STYLE = {
  backgroundColor: '#192844',
  border: '1px solid rgba(130, 148, 255, 0.3)',
  borderRadius: '12px',
  color: '#F1F4FF',
  fontSize: '12px',
  boxShadow: '0 14px 32px rgba(4, 9, 22, 0.75)',
};

export function OfferManagementPage() {
  const { user } = useAuth();
  const [offers, setOffers] = useState<Offer[]>([]);
  const [branches, setBranches] = useState<Branch[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [statusTab, setStatusTab] = useState<
    'All' | 'Active' | 'Expiring Soon' | 'Upcoming' | 'Expired'
  >('All');
  const [searchQuery, setSearchQuery] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingOfferId, setEditingOfferId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({
    offerId: '',
    offerName: '',
    productOrCategory: '',
    originalPrice: 2000,
    discountPercentage: 20,
    promotionalPrice: 1600,
    startDate: new Date().toISOString().slice(0, 10),
    expirationDate: new Date(Date.now() + 14 * 86400000).toISOString().slice(0, 10),
    exclusionsText: '',
    stockConditions: 'Available while in-store branch stock lasts',
    termsText: 'Valid on single-bill in-store purchase',
    campaignIdentifier: 'CMP-RETAIL-2026',
    eligibleBranchIds: [] as string[],
    isActive: true,
  });

  const isAdmin = user?.role === 'administrator';

  const loadData = async () => {
    setLoading(true);
    try {
      const [oRes, bRes] = await Promise.all([
        apiRequest<{ offers: Offer[] }>('/offers'),
        apiRequest<{ branches: Branch[] }>('/branches'),
      ]);
      setOffers(oRes.offers);
      setBranches(bRes.branches);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load offers.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const stats = useMemo(() => {
    const active = offers.filter((o) => o.computedStatus === 'Active').length;
    const expiringSoon = offers.filter((o) => isExpiringWithinDays(o, 7)).length;
    const upcoming = offers.filter((o) => o.computedStatus === 'Upcoming').length;
    const expired = offers.filter(
      (o) => o.computedStatus === 'Expired' || o.computedStatus === 'Inactive'
    ).length;
    return { total: offers.length, active, expiringSoon, upcoming, expired };
  }, [offers]);

  const discountComparisonData = useMemo(
    () =>
      offers.map((o) => ({
        id: o.offerId,
        discount: o.discountPercentage,
        savings: o.originalPrice - o.promotionalPrice,
        status: o.computedStatus,
      })),
    [offers]
  );

  const statusDonutData = useMemo(
    () =>
      [
        { name: 'Active', value: stats.active, color: '#34D399' },
        { name: 'Upcoming', value: stats.upcoming, color: '#536BFF' },
        { name: 'Expired / Inactive', value: stats.expired, color: '#F87171' },
      ].filter((d) => d.value > 0),
    [stats]
  );

  const filteredOffers = useMemo(() => {
    return offers.filter((o) => {
      if (statusTab === 'Active' && o.computedStatus !== 'Active') return false;
      if (statusTab === 'Expiring Soon' && !isExpiringWithinDays(o, 7)) return false;
      if (statusTab === 'Upcoming' && o.computedStatus !== 'Upcoming') return false;
      if (
        statusTab === 'Expired' &&
        o.computedStatus !== 'Expired' &&
        o.computedStatus !== 'Inactive'
      ) {
        return false;
      }
      if (searchQuery.trim()) {
        const q = searchQuery.trim().toLowerCase();
        return (
          o.offerId.toLowerCase().includes(q) ||
          o.offerName.toLowerCase().includes(q) ||
          o.productOrCategory.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [offers, statusTab, searchQuery]);

  const openAdd = () => {
    setEditingOfferId(null);
    setForm({
      offerId: '',
      offerName: '',
      productOrCategory: '',
      originalPrice: 2000,
      discountPercentage: 20,
      promotionalPrice: 1600,
      startDate: new Date().toISOString().slice(0, 10),
      expirationDate: new Date(Date.now() + 14 * 86400000).toISOString().slice(0, 10),
      exclusionsText: '',
      stockConditions: 'Available while in-store branch stock lasts',
      termsText: 'Valid on single-bill in-store purchase',
      campaignIdentifier: 'CMP-RETAIL-2026',
      eligibleBranchIds: branches.map((b) => b.branchId),
      isActive: true,
    });
    setError('');
    setModalOpen(true);
  };

  const openEdit = (o: Offer) => {
    setEditingOfferId(o.offerId);
    setForm({
      offerId: o.offerId,
      offerName: o.offerName,
      productOrCategory: o.productOrCategory,
      originalPrice: o.originalPrice,
      discountPercentage: o.discountPercentage,
      promotionalPrice: o.promotionalPrice,
      startDate: o.startDate.slice(0, 10),
      expirationDate: o.expirationDate.slice(0, 10),
      exclusionsText: o.applicableExclusions.join('\n'),
      stockConditions: o.stockConditions,
      termsText: o.termsAndConditions.join('\n'),
      campaignIdentifier: o.campaignIdentifier,
      eligibleBranchIds: o.eligibleBranchIds,
      isActive: o.isActive,
    });
    setError('');
    setModalOpen(true);
  };

  const updatePriceMath = (originalPrice: number, discountPercentage: number) => {
    const promotionalPrice = Math.round(originalPrice * (1 - discountPercentage / 100));
    setForm((prev) => ({ ...prev, originalPrice, discountPercentage, promotionalPrice }));
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      const payload = {
        offerId: form.offerId.trim() || undefined,
        offerName: form.offerName.trim(),
        productOrCategory: form.productOrCategory.trim(),
        originalPrice: Number(form.originalPrice),
        discountPercentage: Number(form.discountPercentage),
        promotionalPrice: Number(form.promotionalPrice),
        startDate: form.startDate,
        expirationDate: form.expirationDate,
        applicableExclusions: form.exclusionsText
          .split('\n')
          .map((s) => s.trim())
          .filter(Boolean),
        stockConditions: form.stockConditions.trim(),
        termsAndConditions: form.termsText
          .split('\n')
          .map((s) => s.trim())
          .filter(Boolean),
        campaignIdentifier: form.campaignIdentifier.trim(),
        eligibleBranchIds: form.eligibleBranchIds,
        approvalStatus: 'approved' as const,
        isActive: form.isActive,
      };
      if (editingOfferId) {
        await apiRequest(`/offers/${encodeURIComponent(editingOfferId)}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
      } else {
        await apiRequest('/offers', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
      }
      setModalOpen(false);
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save offer.');
    } finally {
      setSaving(false);
    }
  };

  const toggleActive = async (offerId: string) => {
    try {
      await apiRequest(`/offers/${encodeURIComponent(offerId)}/toggle-active`, {
        method: 'PATCH',
      });
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update offer status.');
    }
  };

  const statCards = [
    {
      label: 'Active Offers',
      value: stats.active,
      sub: `${stats.expiringSoon} expiring within 7d`,
      icon: CheckCircle2,
      tone: 'bg-[#143835] text-[#34D399] border-[#34D399]/35',
    },
    {
      label: 'Expiring Soon',
      value: stats.expiringSoon,
      sub: 'Require renewal or priority push',
      icon: CalendarClock,
      tone: 'bg-[#352B1D] text-[#FBBF24] border-[#FBBF24]/35',
    },
    {
      label: 'Upcoming Offers',
      value: stats.upcoming,
      sub: 'Scheduled future start dates',
      icon: Clock,
      tone: 'bg-[#536BFF]/20 text-[#8294FF] border-[#536BFF]/40',
    },
    {
      label: 'Expired / Inactive',
      value: stats.expired,
      sub: 'Blocked from campaign drafting',
      icon: Ban,
      tone: 'bg-[#3A212C] text-[#F87171] border-[#F87171]/35',
    },
  ];

  return (
    <div className="space-y-6">
      {/* Top Action Header */}
      <section className="bg-gradient-to-r from-[#1B2943] via-[#192844] to-[#223351] border border-[#8294FF]/25 rounded-2xl p-5 shadow-card flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <h2 className="text-base font-semibold text-[#F1F4FF]">Approved Offer Catalog</h2>
            <span className="px-2.5 py-0.5 rounded-md bg-[#223351] border border-[#8294FF]/25 text-xs font-medium text-[#8294FF]">
              {offers.length} Total Offers
            </span>
          </div>
          <p className="text-xs text-[#A8B4CD] mt-1">
            Approved pricing, validity timelines, and stock conditions locked during AI drafting
          </p>
        </div>
        {isAdmin && (
          <button
            type="button"
            onClick={openAdd}
            className="btn-shine-wrap px-4 py-2.5 rounded-xl bg-gradient-to-r from-[#536BFF] to-[#687EFF] hover:from-[#5E76FF] hover:to-[#8294FF] text-[#F1F4FF] text-xs font-semibold flex items-center gap-1.5 shadow-[0_8px_22px_-6px_rgba(83,107,255,0.6)] transition-all"
          >
            <Plus className="w-4 h-4" />
            Add Approved Offer
          </button>
        )}
      </section>

      {/* Offer Statistics */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {statCards.map((card, i) => {
          const Icon = card.icon;
          return (
            <div
              key={card.label}
              style={{ animationDelay: `${i * 55}ms` }}
              className="animate-fade-up card-interactive bg-gradient-to-br from-[#1B2943] to-[#223351]/85 border border-[#8294FF]/20 rounded-xl p-5 shadow-card flex items-center justify-between gap-4"
            >
              <div>
                <p className="text-xs font-medium text-[#A8B4CD]">{card.label}</p>
                <p className="font-display text-3xl font-bold text-[#F1F4FF] mt-1.5">
                  {card.value}
                </p>
                <p className="text-[11px] text-[#A8B4CD]/85 mt-1">{card.sub}</p>
              </div>
              <div
                className={`w-11 h-11 rounded-xl border flex items-center justify-center shrink-0 ${card.tone}`}
              >
                <Icon className="w-5 h-5" />
              </div>
            </div>
          );
        })}
      </section>

      {/* Offer Analytics Charts */}
      {!loading && offers.length > 0 && (
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-8 card-interactive bg-[#1B2943] border border-[#8294FF]/20 rounded-2xl p-5 shadow-card">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-sm font-semibold text-[#F1F4FF] flex items-center gap-2">
                  <BarChart3 className="w-4 h-4 text-[#8294FF]" />
                  Discount Comparison Across Offers (%)
                </h3>
                <p className="text-xs text-[#A8B4CD] mt-0.5">
                  Visual comparison of approved discount rates across the catalog
                </p>
              </div>
            </div>
            <div className="h-52">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={discountComparisonData}
                  margin={{ top: 6, right: 12, left: -20, bottom: 0 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(130, 148, 255, 0.12)" />
                  <XAxis
                    dataKey="id"
                    tick={{ fill: '#A8B4CD', fontSize: 11 }}
                    axisLine={{ stroke: 'rgba(130, 148, 255, 0.2)' }}
                    tickLine={false}
                  />
                  <YAxis
                    unit="%"
                    tick={{ fill: '#A8B4CD', fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip contentStyle={TOOLTIP_STYLE} />
                  <Bar dataKey="discount" name="Discount %" radius={[8, 8, 0, 0]} maxBarSize={54}>
                    {discountComparisonData.map((entry) => (
                      <Cell
                        key={entry.id}
                        fill={entry.status === 'Active' ? '#536BFF' : '#F87171'}
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="lg:col-span-4 card-interactive bg-[#1B2943] border border-[#8294FF]/20 rounded-2xl p-5 shadow-card flex flex-col justify-between">
            <div>
              <h3 className="text-sm font-semibold text-[#F1F4FF] flex items-center gap-2">
                <PieChartIcon className="w-4 h-4 text-[#8294FF]" />
                Catalog Status Split
              </h3>
              <p className="text-xs text-[#A8B4CD] mt-0.5">
                Active vs upcoming vs expired offers
              </p>
            </div>

            <div className="h-44 flex items-center">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={statusDonutData}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={44}
                    outerRadius={66}
                    paddingAngle={4}
                    stroke="none"
                  >
                    {statusDonutData.map((entry) => (
                      <Cell key={entry.name} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={TOOLTIP_STYLE} />
                </PieChart>
              </ResponsiveContainer>
            </div>

            <div className="flex flex-wrap gap-3 justify-center pt-2 border-t border-[#8294FF]/15">
              {statusDonutData.map((item) => (
                <div key={item.name} className="flex items-center gap-1.5 text-xs">
                  <span
                    className="w-2.5 h-2.5 rounded-full"
                    style={{ backgroundColor: item.color }}
                  />
                  <span className="text-[#A8B4CD]">{item.name}:</span>
                  <span className="font-semibold text-[#F1F4FF]">{item.value}</span>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Filter Bar */}
      <section className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {(['All', 'Active', 'Expiring Soon', 'Upcoming', 'Expired'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setStatusTab(tab)}
              className={`nav-pill-hover px-3.5 py-2 rounded-xl text-xs font-semibold border transition-all ${
                statusTab === tab
                  ? 'bg-gradient-to-r from-[#536BFF] to-[#687EFF] text-[#F1F4FF] border-[#8294FF] shadow-[0_6px_18px_-4px_rgba(83,107,255,0.5)]'
                  : 'bg-[#1B2943] text-[#A8B4CD] border-[#8294FF]/20 hover:text-[#F1F4FF] hover:border-[#687EFF]/50'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="w-3.5 h-3.5 text-[#A8B4CD] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Filter by Offer ID, name, or category..."
            className="w-full pl-9 pr-3 py-2 text-xs bg-[#1B2943] border border-[#8294FF]/25 rounded-xl text-[#F1F4FF] placeholder:text-[#A8B4CD]/60 focus:outline-none focus:border-[#536BFF]"
          />
        </div>
      </section>

      {error && !modalOpen && (
        <div className="p-3.5 rounded-xl bg-[#3A212C] border border-[#F87171]/35 text-xs text-[#F87171]">
          {error}
        </div>
      )}

      {/* Offer Catalog Cards */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5 animate-pulse">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-64 bg-[#1B2943] rounded-2xl border border-[#8294FF]/15" />
          ))}
        </div>
      ) : filteredOffers.length === 0 ? (
        <div className="bg-[#1B2943] border border-[#8294FF]/20 rounded-2xl p-10 text-center text-xs text-[#A8B4CD]">
          No offers match the selected filter criteria.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {filteredOffers.map((offer, i) => {
            const expiringSoon = isExpiringWithinDays(offer, 7);
            const daysLeft = daysUntilExpiration(offer.expirationDate);
            const timelinePct = computeValidityProgress(offer);
            const savings = offer.originalPrice - offer.promotionalPrice;

            return (
              <div
                key={offer.offerId}
                style={{ animationDelay: `${i * 50}ms` }}
                className="animate-fade-up card-interactive group bg-gradient-to-br from-[#1B2943] to-[#223351]/85 border border-[#8294FF]/20 rounded-2xl p-5 shadow-card flex flex-col justify-between space-y-4"
              >
                <div className="space-y-4">
                  {/* Card Top */}
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-10 h-10 rounded-xl bg-[#536BFF]/20 border border-[#536BFF]/40 text-[#8294FF] flex items-center justify-center shrink-0 transition-transform duration-200 group-hover:scale-110 group-hover:-rotate-6">
                        <Tag className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-[11px] font-semibold text-[#8294FF]">
                            {offer.offerId}
                          </span>
                          <span className="text-[10px] px-2 py-0.5 rounded bg-[#111B32] border border-[#8294FF]/20 text-[#A8B4CD] truncate">
                            {offer.productOrCategory}
                          </span>
                        </div>
                        <h3 className="text-sm font-semibold text-[#F1F4FF] truncate mt-0.5">
                          {offer.offerName}
                        </h3>
                      </div>
                    </div>
                    <StatusBadge status={offer.computedStatus} />
                  </div>

                  {/* Prominent Pricing Showcase */}
                  <div className="bg-[#111B32]/85 border border-[#8294FF]/25 rounded-xl p-4 flex items-center justify-between gap-3">
                    <div>
                      <span className="text-[10px] uppercase tracking-wider text-[#A8B4CD] block">
                        Promotional Price
                      </span>
                      <div className="flex items-baseline gap-2 mt-1">
                        <span className="font-display text-2xl font-bold text-[#F1F4FF]">
                          ₹{offer.promotionalPrice}
                        </span>
                        <span className="text-xs line-through text-[#A8B4CD]">
                          ₹{offer.originalPrice}
                        </span>
                      </div>
                      <span className="text-[11px] text-[#34D399] font-medium">
                        Customer saves ₹{savings}
                      </span>
                    </div>
                    <div className="px-3 py-2 rounded-xl bg-gradient-to-br from-[#536BFF] to-[#687EFF] text-white text-center shadow-[0_6px_18px_-4px_rgba(83,107,255,0.65)] shrink-0">
                      <span className="font-display text-lg font-bold block leading-none">
                        {offer.discountPercentage}%
                      </span>
                      <span className="text-[10px] font-semibold uppercase tracking-wider">
                        OFF
                      </span>
                    </div>
                  </div>

                  {/* Offer Validity Timeline Bar */}
                  <div className="space-y-1.5 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="text-[#A8B4CD]">
                        {offer.startDate.slice(0, 10)} → {offer.expirationDate.slice(0, 10)}
                      </span>
                      {expiringSoon ? (
                        <span className="inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded bg-[#352B1D] border border-[#FBBF24]/35 text-[#FBBF24]">
                          <Clock className="w-3 h-3" />
                          {daysLeft <= 0 ? 'Ends today' : `${daysLeft}d left`}
                        </span>
                      ) : offer.computedStatus === 'Expired' ? (
                        <span className="text-[10px] font-semibold text-[#F87171]">Expired</span>
                      ) : (
                        <span className="text-[10px] text-[#8294FF] font-medium">
                          {offer.computedStatus === 'Upcoming' ? 'Scheduled' : `${daysLeft}d left`}
                        </span>
                      )}
                    </div>
                    <div className="h-1.5 rounded-full bg-[#111B32] overflow-hidden border border-[#8294FF]/15">
                      <div
                        className={`h-full rounded-full transition-all duration-500 ${
                          offer.computedStatus === 'Expired'
                            ? 'bg-[#F87171]'
                            : expiringSoon
                            ? 'bg-gradient-to-r from-[#FBBF24] to-[#F87171]'
                            : 'bg-gradient-to-r from-[#34D399] to-[#536BFF]'
                        }`}
                        style={{ width: `${timelinePct}%` }}
                      />
                    </div>
                  </div>

                  {/* Stock Condition */}
                  <div className="rounded-xl bg-[#111B32]/65 border border-[#8294FF]/15 px-3 py-2 text-[11px] text-[#A8B4CD] flex items-start gap-2">
                    <PackageCheck className="w-3.5 h-3.5 text-[#8294FF] shrink-0 mt-0.5" />
                    <span className="line-clamp-2">{offer.stockConditions}</span>
                  </div>
                </div>

                {isAdmin && (
                  <div className="pt-3 border-t border-[#8294FF]/15 flex items-center justify-between gap-2">
                    <span className="text-[11px] text-[#A8B4CD] font-mono">
                      {offer.eligibleBranchIds.length
                        ? `${offer.eligibleBranchIds.length} branch(es)`
                        : 'All branches'}
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => openEdit(offer)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-[#8294FF]/25 bg-[#111B32] hover:bg-[#536BFF] hover:border-[#8294FF] hover:text-white text-xs font-medium text-[#F1F4FF] transition-all"
                      >
                        <Edit3 className="w-3 h-3" />
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => toggleActive(offer.offerId)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-[#8294FF]/25 bg-[#111B32] hover:bg-[#223351] text-xs font-medium text-[#A8B4CD] hover:text-[#F1F4FF] transition-colors"
                      >
                        <Power className="w-3 h-3" />
                        {offer.isActive ? 'Deactivate' : 'Activate'}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Add / Edit Offer Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-[#070D1C]/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#1B2943] w-full max-w-xl rounded-2xl border border-[#8294FF]/30 shadow-elevated overflow-hidden animate-fade-up">
            <div className="px-5 py-4 bg-[#192844] border-b border-[#8294FF]/20 flex items-center justify-between">
              <h3 className="text-base font-semibold text-[#F1F4FF]">
                {editingOfferId ? `Edit Offer (${editingOfferId})` : 'Add Approved Offer'}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1.5 rounded-lg hover:bg-[#223351] text-[#A8B4CD] hover:text-[#F1F4FF]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleSave} className="p-5 space-y-3.5 text-xs max-h-[82vh] overflow-y-auto">
              {error && (
                <div className="p-2.5 rounded-lg bg-[#3A212C] border border-[#F87171]/35 text-[#F87171] flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-[#F1F4FF] mb-1">Offer Name</label>
                  <input
                    type="text"
                    required
                    value={form.offerName}
                    onChange={(e) => setForm({ ...form, offerName: e.target.value })}
                    className="w-full px-3 py-2 bg-[#111B32] border border-[#8294FF]/25 rounded-lg text-[#F1F4FF] focus:outline-none focus:border-[#536BFF]"
                  />
                </div>
                <div>
                  <label className="block font-medium text-[#F1F4FF] mb-1">
                    Product / Category
                  </label>
                  <input
                    type="text"
                    required
                    value={form.productOrCategory}
                    onChange={(e) => setForm({ ...form, productOrCategory: e.target.value })}
                    className="w-full px-3 py-2 bg-[#111B32] border border-[#8294FF]/25 rounded-lg text-[#F1F4FF] focus:outline-none focus:border-[#536BFF]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block font-medium text-[#F1F4FF] mb-1">
                    Original Price (₹)
                  </label>
                  <input
                    type="number"
                    required
                    min={1}
                    value={form.originalPrice}
                    onChange={(e) =>
                      updatePriceMath(Number(e.target.value), form.discountPercentage)
                    }
                    className="w-full px-3 py-2 bg-[#111B32] border border-[#8294FF]/25 rounded-lg text-[#F1F4FF] focus:outline-none focus:border-[#536BFF]"
                  />
                </div>
                <div>
                  <label className="block font-medium text-[#F1F4FF] mb-1">Discount (%)</label>
                  <input
                    type="number"
                    required
                    min={1}
                    max={95}
                    value={form.discountPercentage}
                    onChange={(e) => updatePriceMath(form.originalPrice, Number(e.target.value))}
                    className="w-full px-3 py-2 bg-[#111B32] border border-[#8294FF]/25 rounded-lg text-[#F1F4FF] focus:outline-none focus:border-[#536BFF]"
                  />
                </div>
                <div>
                  <label className="block font-medium text-[#F1F4FF] mb-1">Promo Price (₹)</label>
                  <input
                    type="number"
                    required
                    min={0}
                    value={form.promotionalPrice}
                    onChange={(e) =>
                      setForm({ ...form, promotionalPrice: Number(e.target.value) })
                    }
                    className="w-full px-3 py-2 bg-[#111B32] border border-[#8294FF]/25 rounded-lg text-[#F1F4FF] focus:outline-none focus:border-[#536BFF]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block font-medium text-[#F1F4FF] mb-1">Start Date</label>
                  <input
                    type="date"
                    required
                    value={form.startDate}
                    onChange={(e) => setForm({ ...form, startDate: e.target.value })}
                    className="w-full px-3 py-2 bg-[#111B32] border border-[#8294FF]/25 rounded-lg text-[#F1F4FF] focus:outline-none focus:border-[#536BFF]"
                  />
                </div>
                <div>
                  <label className="block font-medium text-[#F1F4FF] mb-1">Expiration Date</label>
                  <input
                    type="date"
                    required
                    value={form.expirationDate}
                    onChange={(e) => setForm({ ...form, expirationDate: e.target.value })}
                    className="w-full px-3 py-2 bg-[#111B32] border border-[#8294FF]/25 rounded-lg text-[#F1F4FF] focus:outline-none focus:border-[#536BFF]"
                  />
                </div>
                <div>
                  <label className="block font-medium text-[#F1F4FF] mb-1">Campaign Ref</label>
                  <input
                    type="text"
                    required
                    value={form.campaignIdentifier}
                    onChange={(e) => setForm({ ...form, campaignIdentifier: e.target.value })}
                    className="w-full px-3 py-2 bg-[#111B32] border border-[#8294FF]/25 rounded-lg text-[#F1F4FF] focus:outline-none focus:border-[#536BFF]"
                  />
                </div>
              </div>

              <div>
                <label className="block font-medium text-[#F1F4FF] mb-1">Stock Conditions</label>
                <input
                  type="text"
                  required
                  value={form.stockConditions}
                  onChange={(e) => setForm({ ...form, stockConditions: e.target.value })}
                  className="w-full px-3 py-2 bg-[#111B32] border border-[#8294FF]/25 rounded-lg text-[#F1F4FF] focus:outline-none focus:border-[#536BFF]"
                />
              </div>

              <div>
                <label className="block font-medium text-[#F1F4FF] mb-1">
                  Applicable Exclusions (One per line)
                </label>
                <textarea
                  rows={2}
                  value={form.exclusionsText}
                  onChange={(e) => setForm({ ...form, exclusionsText: e.target.value })}
                  className="w-full px-3 py-2 bg-[#111B32] border border-[#8294FF]/25 rounded-lg text-[#F1F4FF] focus:outline-none focus:border-[#536BFF]"
                />
              </div>

              <div>
                <label className="block font-medium text-[#F1F4FF] mb-1">
                  Terms & Conditions (One per line)
                </label>
                <textarea
                  rows={2}
                  value={form.termsText}
                  onChange={(e) => setForm({ ...form, termsText: e.target.value })}
                  className="w-full px-3 py-2 bg-[#111B32] border border-[#8294FF]/25 rounded-lg text-[#F1F4FF] focus:outline-none focus:border-[#536BFF]"
                />
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 rounded-lg border border-[#8294FF]/25 bg-[#111B32] text-[#F1F4FF] hover:bg-[#223351] transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="btn-shine-wrap px-4 py-2 rounded-lg bg-gradient-to-r from-[#536BFF] to-[#687EFF] text-[#F1F4FF] font-semibold transition-all"
                >
                  {saving ? 'Saving...' : 'Save Offer'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
