import React, { useEffect, useMemo, useState } from 'react';
import {
  Store,
  Plus,
  Edit3,
  X,
  MapPin,
  UserCheck,
  Languages,
  Clock,
  AlertCircle,
  CheckCircle2,
  Building2,
  Megaphone,
  BarChart3,
  ShieldAlert,
  Mail,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Cell,
} from 'recharts';
import { apiRequest } from '../api/client';
import { Branch, Promotion, SupportedLanguage } from '../types';
import { StatusBadge } from '../components/StatusBadge';
import { useAuth } from '../context/AuthContext';

interface ManagerMeta {
  userId: string;
  name: string;
  email: string;
  title: string;
}

const ALL_LANGUAGES: SupportedLanguage[] = ['English', 'Hindi', 'Marathi'];

const TOOLTIP_STYLE = {
  backgroundColor: '#192844',
  border: '1px solid rgba(130, 148, 255, 0.3)',
  borderRadius: '12px',
  color: '#F1F4FF',
  fontSize: '12px',
  boxShadow: '0 14px 32px rgba(4, 9, 22, 0.75)',
};

export function BranchManagementPage() {
  const { user } = useAuth();
  const [branches, setBranches] = useState<Branch[]>([]);
  const [managers, setManagers] = useState<ManagerMeta[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [selectedBranchDetail, setSelectedBranchDetail] = useState<{
    branch: Branch;
    promotions: Promotion[];
  } | null>(null);
  const [loadingDetail, setLoadingDetail] = useState(false);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingBranchId, setEditingBranchId] = useState<string | null>(null);
  const [form, setForm] = useState({
    branchId: '',
    name: '',
    city: 'Mumbai',
    address: '',
    availableLanguages: ['English', 'Hindi', 'Marathi'] as SupportedLanguage[],
    managerUserId: '',
    storeTimings: '10:00 AM – 9:30 PM',
    branchSpecificDetails: '',
    restrictionsText: '',
    isActive: true,
  });
  const [saving, setSaving] = useState(false);

  const isAdmin = user?.role === 'administrator';

  const selectBranchDetail = async (branchId: string) => {
    setLoadingDetail(true);
    try {
      const res = await apiRequest<{ branch: Branch; promotions: Promotion[] }>(
        `/branches/${encodeURIComponent(branchId)}`
      );
      setSelectedBranchDetail(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load branch details.');
    } finally {
      setLoadingDetail(false);
    }
  };

  const loadData = async () => {
    setLoading(true);
    try {
      const [bRes, mRes] = await Promise.all([
        apiRequest<{ branches: Branch[] }>('/branches'),
        apiRequest<{ managers: ManagerMeta[] }>('/branches/meta/managers'),
      ]);
      setBranches(bRes.branches);
      setManagers(mRes.managers);
      if (bRes.branches.length > 0) {
        const currentId = selectedBranchDetail?.branch.branchId;
        const nextId =
          currentId && bRes.branches.some((b) => b.branchId === currentId)
            ? currentId
            : bRes.branches[0].branchId;
        await selectBranchDetail(nextId);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load branches.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const stats = useMemo(() => {
    const active = branches.filter((b) => b.isActive).length;
    const cities = new Set(branches.map((b) => b.city)).size;
    const totalPromos = branches.reduce((acc, b) => acc + (b.promotionCount || 0), 0);
    return { total: branches.length, active, cities, totalPromos };
  }, [branches]);

  const maxPromoCount = useMemo(
    () => Math.max(1, ...branches.map((b) => b.promotionCount || 0)),
    [branches]
  );

  const chartData = useMemo(
    () =>
      branches.map((b) => ({
        branchId: b.branchId,
        city: b.city,
        promotions: b.promotionCount || 0,
        languages: b.availableLanguages.length,
      })),
    [branches]
  );

  const openAdd = () => {
    setEditingBranchId(null);
    setForm({
      branchId: '',
      name: '',
      city: 'Mumbai',
      address: '',
      availableLanguages: ['English', 'Hindi'],
      managerUserId: managers[0]?.userId || '',
      storeTimings: '10:00 AM – 9:30 PM',
      branchSpecificDetails: '',
      restrictionsText: '',
      isActive: true,
    });
    setError('');
    setModalOpen(true);
  };

  const openEdit = (b: Branch) => {
    setEditingBranchId(b.branchId);
    setForm({
      branchId: b.branchId,
      name: b.name,
      city: b.city,
      address: b.address,
      availableLanguages: b.availableLanguages,
      managerUserId: b.managerUserId,
      storeTimings: b.storeTimings,
      branchSpecificDetails: b.branchSpecificDetails,
      restrictionsText: b.restrictions.join('\n'),
      isActive: b.isActive,
    });
    setError('');
    setModalOpen(true);
  };

  const toggleLanguage = (lang: SupportedLanguage) => {
    setForm((prev) => {
      const exists = prev.availableLanguages.includes(lang);
      const next = exists
        ? prev.availableLanguages.filter((l) => l !== lang)
        : [...prev.availableLanguages, lang];
      return { ...prev, availableLanguages: next.length ? next : prev.availableLanguages };
    });
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      const payload = {
        branchId: form.branchId.trim() || undefined,
        name: form.name.trim(),
        city: form.city.trim(),
        address: form.address.trim(),
        availableLanguages: form.availableLanguages,
        managerUserId: form.managerUserId,
        storeTimings: form.storeTimings.trim(),
        branchSpecificDetails: form.branchSpecificDetails.trim(),
        restrictions: form.restrictionsText
          .split('\n')
          .map((s) => s.trim())
          .filter(Boolean),
        isActive: form.isActive,
      };
      if (editingBranchId) {
        await apiRequest(`/branches/${encodeURIComponent(editingBranchId)}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
      } else {
        await apiRequest('/branches', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
      }
      setModalOpen(false);
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save branch.');
    } finally {
      setSaving(false);
    }
  };

  const overviewCards = [
    {
      label: 'Total Branches',
      value: stats.total,
      sub: 'Configured store network',
      icon: Store,
      tone: 'bg-[#536BFF]/20 text-[#8294FF] border-[#536BFF]/40',
    },
    {
      label: 'Active Branches',
      value: stats.active,
      sub: 'Open for promotion drafting',
      icon: CheckCircle2,
      tone: 'bg-[#143835] text-[#34D399] border-[#34D399]/35',
    },
    {
      label: 'Cities Covered',
      value: stats.cities,
      sub: 'Regional retail markets',
      icon: Building2,
      tone: 'bg-[#352B1D] text-[#FBBF24] border-[#FBBF24]/35',
    },
    {
      label: 'Branch Campaigns',
      value: stats.totalPromos,
      sub: 'Total promotions linked',
      icon: Megaphone,
      tone: 'bg-[#536BFF]/20 text-[#8294FF] border-[#536BFF]/40',
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <section className="bg-gradient-to-r from-[#1B2943] via-[#192844] to-[#223351] border border-[#8294FF]/25 rounded-2xl p-5 shadow-card flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <h2 className="text-base font-semibold text-[#F1F4FF]">
              Retail Branch Network & Managers
            </h2>
            <span className="px-2.5 py-0.5 rounded-md bg-[#223351] border border-[#8294FF]/25 text-xs font-medium text-[#8294FF]">
              {branches.length} Locations
            </span>
          </div>
          <p className="text-xs text-[#A8B4CD] mt-1">
            Monitor branch-wise promotion activity, regional languages, and assigned managers
          </p>
        </div>
        {isAdmin && (
          <button
            type="button"
            onClick={openAdd}
            className="btn-shine-wrap px-4 py-2.5 rounded-xl bg-gradient-to-r from-[#536BFF] to-[#687EFF] hover:from-[#5E76FF] hover:to-[#8294FF] text-[#F1F4FF] text-xs font-semibold flex items-center gap-1.5 shadow-[0_8px_22px_-6px_rgba(83,107,255,0.6)] transition-all"
          >
            <Plus className="w-4 h-4" />
            Add Branch
          </button>
        )}
      </section>

      {/* Branch Overview Statistics */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {overviewCards.map((card, i) => {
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

      {/* Branch Performance Comparison Chart */}
      {!loading && branches.length > 0 && (
        <section className="card-interactive bg-[#1B2943] border border-[#8294FF]/20 rounded-2xl p-5 shadow-card">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <div>
              <h3 className="text-sm font-semibold text-[#F1F4FF] flex items-center gap-2">
                <BarChart3 className="w-4 h-4 text-[#8294FF]" />
                Branch Promotion Activity Comparison
              </h3>
              <p className="text-xs text-[#A8B4CD] mt-0.5">
                Campaign volume across retail store locations
              </p>
            </div>
            <span className="text-xs text-[#8294FF] font-medium">
              Click a branch card below to inspect store activity
            </span>
          </div>

          <div className="h-52">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 6, right: 16, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(130, 148, 255, 0.12)" />
                <XAxis
                  dataKey="branchId"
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
                <Bar
                  dataKey="promotions"
                  name="Active Promotions"
                  radius={[8, 8, 0, 0]}
                  maxBarSize={58}
                >
                  {chartData.map((entry) => (
                    <Cell
                      key={entry.branchId}
                      fill={
                        selectedBranchDetail?.branch.branchId === entry.branchId
                          ? '#8294FF'
                          : '#536BFF'
                      }
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
      )}

      {error && !modalOpen && (
        <div className="p-3.5 rounded-xl bg-[#3A212C] border border-[#F87171]/35 text-xs text-[#F87171]">
          {error}
        </div>
      )}

      {/* Main Split View: Branch Cards + Interactive Branch Detail Panel */}
      {loading ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 animate-pulse">
          <div className="lg:col-span-7 grid grid-cols-1 md:grid-cols-2 gap-4">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-60 bg-[#1B2943] rounded-2xl border border-[#8294FF]/15" />
            ))}
          </div>
          <div className="lg:col-span-5 h-80 bg-[#1B2943] rounded-2xl border border-[#8294FF]/15" />
        </div>
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
          {/* Branch Cards Grid */}
          <div className="xl:col-span-7 grid grid-cols-1 md:grid-cols-2 gap-4">
            {branches.map((branch, i) => {
              const isSelected = selectedBranchDetail?.branch.branchId === branch.branchId;
              const activityPct = Math.round(((branch.promotionCount || 0) / maxPromoCount) * 100);

              return (
                <div
                  key={branch.branchId}
                  role="button"
                  tabIndex={0}
                  onClick={() => selectBranchDetail(branch.branchId)}
                  onKeyDown={(e) => e.key === 'Enter' && selectBranchDetail(branch.branchId)}
                  style={{ animationDelay: `${i * 60}ms` }}
                  className={`animate-fade-up card-interactive cursor-pointer group rounded-2xl p-5 border flex flex-col justify-between space-y-4 ${
                    isSelected
                      ? 'bg-gradient-to-br from-[#536BFF]/22 via-[#1B2943] to-[#223351] border-[#687EFF] shadow-[0_0_26px_rgba(83,107,255,0.3)]'
                      : 'bg-gradient-to-br from-[#1B2943] to-[#223351]/85 border-[#8294FF]/20 shadow-card'
                  }`}
                >
                  <div className="space-y-3.5">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-3 min-w-0">
                        <div
                          className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 transition-transform duration-200 group-hover:scale-110 group-hover:-rotate-6 ${
                            isSelected
                              ? 'bg-[#536BFF] border-[#8294FF] text-white'
                              : 'bg-[#536BFF]/20 border-[#536BFF]/40 text-[#8294FF]'
                          }`}
                        >
                          <Store className="w-4 h-4" />
                        </div>
                        <div className="min-w-0">
                          <span className="font-mono text-[11px] font-semibold text-[#8294FF]">
                            {branch.branchId}
                          </span>
                          <h3 className="text-sm font-semibold text-[#F1F4FF] truncate">
                            {branch.name}
                          </h3>
                        </div>
                      </div>
                      <StatusBadge status={branch.isActive ? 'Active' : 'Inactive'} />
                    </div>

                    <div className="space-y-2 text-xs text-[#A8B4CD]">
                      <p className="flex items-start gap-2">
                        <MapPin className="w-3.5 h-3.5 text-[#8294FF] shrink-0 mt-0.5" />
                        <span>
                          <strong className="text-[#F1F4FF] font-medium">{branch.city}</strong> —{' '}
                          {branch.address}
                        </span>
                      </p>
                      <p className="flex items-center gap-2">
                        <UserCheck className="w-3.5 h-3.5 text-[#8294FF] shrink-0" />
                        <span className="text-[#F1F4FF] font-medium">{branch.managerName}</span>
                      </p>
                      <p className="flex items-center gap-2">
                        <Clock className="w-3.5 h-3.5 text-[#8294FF] shrink-0" />
                        <span>{branch.storeTimings}</span>
                      </p>
                    </div>

                    <div className="flex items-center gap-2 flex-wrap">
                      <Languages className="w-3.5 h-3.5 text-[#8294FF] shrink-0" />
                      <div className="flex flex-wrap gap-1.5">
                        {branch.availableLanguages.map((lang) => (
                          <span
                            key={lang}
                            className="px-2 py-0.5 rounded-md bg-[#111B32] border border-[#8294FF]/20 text-[11px] font-medium text-[#F1F4FF]"
                          >
                            {lang}
                          </span>
                        ))}
                      </div>
                    </div>

                    {/* Promotion Volume Bar */}
                    <div className="space-y-1">
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="text-[#A8B4CD]">Campaign Activity</span>
                        <span className="font-semibold text-[#8294FF]">
                          {branch.promotionCount || 0} promotions
                        </span>
                      </div>
                      <div className="h-1.5 rounded-full bg-[#111B32] overflow-hidden border border-[#8294FF]/15">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-[#536BFF] to-[#8294FF] transition-all duration-500"
                          style={{ width: `${activityPct}%` }}
                        />
                      </div>
                    </div>
                  </div>

                  <div className="pt-3 border-t border-[#8294FF]/15 flex items-center justify-between gap-2">
                    <span className="text-[11px] font-semibold text-[#8294FF]">
                      {isSelected ? 'Viewing Details' : 'Click to Inspect'}
                    </span>
                    {isAdmin && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          openEdit(branch);
                        }}
                        className="px-3 py-1.5 rounded-lg border border-[#8294FF]/25 bg-[#111B32] hover:bg-[#536BFF] hover:border-[#8294FF] text-xs font-medium text-[#F1F4FF] flex items-center gap-1.5 transition-all"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                        Edit
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Right Selected Branch Detail Panel */}
          <div className="xl:col-span-5">
            {loadingDetail ? (
              <div className="bg-[#1B2943] border border-[#8294FF]/20 rounded-2xl p-6 h-80 animate-pulse" />
            ) : selectedBranchDetail ? (
              <div
                key={selectedBranchDetail.branch.branchId}
                className="animate-fade-up bg-[#1B2943] border border-[#8294FF]/25 rounded-2xl p-5 sm:p-6 shadow-elevated space-y-5"
              >
                <div className="flex items-start justify-between gap-3 pb-4 border-b border-[#8294FF]/15">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-semibold text-[#8294FF]">
                        {selectedBranchDetail.branch.branchId}
                      </span>
                      <StatusBadge
                        status={selectedBranchDetail.branch.isActive ? 'Active' : 'Inactive'}
                      />
                    </div>
                    <h3 className="text-lg font-bold text-[#F1F4FF] mt-1">
                      {selectedBranchDetail.branch.name}
                    </h3>
                    <p className="text-xs text-[#A8B4CD] mt-0.5">
                      {selectedBranchDetail.branch.city} • {selectedBranchDetail.branch.address}
                    </p>
                  </div>
                  {isAdmin && (
                    <button
                      type="button"
                      onClick={() => openEdit(selectedBranchDetail.branch)}
                      className="p-2 rounded-xl border border-[#8294FF]/25 bg-[#111B32] hover:bg-[#536BFF] text-[#F1F4FF] transition-colors shrink-0"
                      title="Edit Branch"
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>
                  )}
                </div>

                {/* Manager & Store Info */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div className="bg-[#111B32]/85 border border-[#8294FF]/20 rounded-xl p-3.5 space-y-1">
                    <span className="text-[10px] uppercase tracking-wider text-[#A8B4CD]">
                      Branch Manager
                    </span>
                    <p className="font-semibold text-[#F1F4FF]">
                      {selectedBranchDetail.branch.managerName}
                    </p>
                    <p className="text-[11px] text-[#8294FF] flex items-center gap-1 truncate">
                      <Mail className="w-3 h-3 shrink-0" />
                      {selectedBranchDetail.branch.managerEmail}
                    </p>
                  </div>
                  <div className="bg-[#111B32]/85 border border-[#8294FF]/20 rounded-xl p-3.5 space-y-1">
                    <span className="text-[10px] uppercase tracking-wider text-[#A8B4CD]">
                      Store Hours & Languages
                    </span>
                    <p className="font-semibold text-[#F1F4FF]">
                      {selectedBranchDetail.branch.storeTimings}
                    </p>
                    <p className="text-[11px] text-[#A8B4CD]">
                      {selectedBranchDetail.branch.availableLanguages.join(' • ')}
                    </p>
                  </div>
                </div>

                <div className="bg-[#111B32]/75 border border-[#8294FF]/15 rounded-xl p-3.5 text-xs space-y-2">
                  <p className="text-[#F1F4FF] font-medium">Store Operations & Highlights</p>
                  <p className="text-[#A8B4CD] leading-relaxed">
                    {selectedBranchDetail.branch.branchSpecificDetails}
                  </p>
                  {selectedBranchDetail.branch.restrictions.length > 0 && (
                    <div className="pt-2 border-t border-[#8294FF]/15 space-y-1">
                      <span className="text-[11px] font-semibold text-[#FBBF24] flex items-center gap-1">
                        <ShieldAlert className="w-3.5 h-3.5" />
                        Branch Compliance Notes
                      </span>
                      <ul className="list-disc list-inside text-[11px] text-[#A8B4CD] space-y-0.5">
                        {selectedBranchDetail.branch.restrictions.map((r) => (
                          <li key={r}>{r}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>

                {/* Branch Campaigns List */}
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <h4 className="text-xs font-semibold uppercase tracking-wider text-[#A8B4CD]">
                      Branch Promotions ({selectedBranchDetail.promotions.length})
                    </h4>
                  </div>

                  {selectedBranchDetail.promotions.length === 0 ? (
                    <div className="rounded-xl bg-[#111B32] border border-[#8294FF]/15 p-5 text-center text-xs text-[#A8B4CD]">
                      No promotions created for this branch yet.
                    </div>
                  ) : (
                    <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
                      {selectedBranchDetail.promotions.map((p) => (
                        <div
                          key={p.campaignId}
                          className="rounded-xl bg-[#111B32]/85 border border-[#8294FF]/20 hover:border-[#687EFF]/60 p-3 flex items-center justify-between gap-3 transition-colors"
                        >
                          <div className="min-w-0">
                            <p className="text-[11px] font-mono font-semibold text-[#8294FF]">
                              {p.campaignId}
                            </p>
                            <p className="text-xs font-medium text-[#F1F4FF] truncate">
                              {p.promotionName}
                            </p>
                            <p className="text-[11px] text-[#A8B4CD]">
                              {p.language} • {p.marketingChannel} • {p.offerId}
                            </p>
                          </div>
                          <StatusBadge status={p.status} />
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <div className="bg-[#1B2943] border border-[#8294FF]/20 rounded-2xl p-8 text-center text-xs text-[#A8B4CD]">
                Select a branch card to inspect its store profile and linked campaigns.
              </div>
            )}
          </div>
        </div>
      )}

      {/* Add / Edit Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-[#070D1C]/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#1B2943] w-full max-w-lg rounded-2xl border border-[#8294FF]/30 shadow-elevated overflow-hidden animate-fade-up">
            <div className="px-5 py-4 bg-[#192844] border-b border-[#8294FF]/20 flex items-center justify-between">
              <h3 className="text-base font-semibold text-[#F1F4FF]">
                {editingBranchId ? `Edit Branch (${editingBranchId})` : 'Add Retail Branch'}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1.5 rounded-lg hover:bg-[#223351] text-[#A8B4CD] hover:text-[#F1F4FF] transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleSave} className="p-5 space-y-3.5 text-xs max-h-[80vh] overflow-y-auto">
              {error && (
                <div className="p-2.5 rounded-lg bg-[#3A212C] border border-[#F87171]/35 text-[#F87171] flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-[#F1F4FF] mb-1">Branch ID</label>
                  <input
                    type="text"
                    disabled={Boolean(editingBranchId)}
                    value={form.branchId}
                    onChange={(e) => setForm({ ...form, branchId: e.target.value })}
                    placeholder="Auto (e.g. BR-MUM-03)"
                    className="w-full px-3 py-2 bg-[#111B32] border border-[#8294FF]/25 rounded-lg text-[#F1F4FF] disabled:opacity-65 focus:outline-none focus:border-[#536BFF]"
                  />
                </div>
                <div>
                  <label className="block font-medium text-[#F1F4FF] mb-1">City</label>
                  <input
                    type="text"
                    required
                    value={form.city}
                    onChange={(e) => setForm({ ...form, city: e.target.value })}
                    className="w-full px-3 py-2 bg-[#111B32] border border-[#8294FF]/25 rounded-lg text-[#F1F4FF] focus:outline-none focus:border-[#536BFF]"
                  />
                </div>
              </div>

              <div>
                <label className="block font-medium text-[#F1F4FF] mb-1">Branch Name</label>
                <input
                  type="text"
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className="w-full px-3 py-2 bg-[#111B32] border border-[#8294FF]/25 rounded-lg text-[#F1F4FF] focus:outline-none focus:border-[#536BFF]"
                />
              </div>

              <div>
                <label className="block font-medium text-[#F1F4FF] mb-1">Address</label>
                <input
                  type="text"
                  required
                  value={form.address}
                  onChange={(e) => setForm({ ...form, address: e.target.value })}
                  className="w-full px-3 py-2 bg-[#111B32] border border-[#8294FF]/25 rounded-lg text-[#F1F4FF] focus:outline-none focus:border-[#536BFF]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-[#F1F4FF] mb-1">Assigned Manager</label>
                  <select
                    value={form.managerUserId}
                    onChange={(e) => setForm({ ...form, managerUserId: e.target.value })}
                    className="w-full px-3 py-2 bg-[#111B32] border border-[#8294FF]/25 rounded-lg text-[#F1F4FF] focus:outline-none focus:border-[#536BFF]"
                  >
                    {managers.map((m) => (
                      <option key={m.userId} value={m.userId}>
                        {m.name} ({m.title})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-medium text-[#F1F4FF] mb-1">Store Timings</label>
                  <input
                    type="text"
                    required
                    value={form.storeTimings}
                    onChange={(e) => setForm({ ...form, storeTimings: e.target.value })}
                    className="w-full px-3 py-2 bg-[#111B32] border border-[#8294FF]/25 rounded-lg text-[#F1F4FF] focus:outline-none focus:border-[#536BFF]"
                  />
                </div>
              </div>

              <div>
                <label className="block font-medium text-[#F1F4FF] mb-1.5">
                  Available Languages
                </label>
                <div className="flex gap-2">
                  {ALL_LANGUAGES.map((lang) => {
                    const active = form.availableLanguages.includes(lang);
                    return (
                      <button
                        key={lang}
                        type="button"
                        onClick={() => toggleLanguage(lang)}
                        className={`px-3 py-1.5 rounded-lg border font-semibold transition-colors ${
                          active
                            ? 'bg-gradient-to-r from-[#536BFF] to-[#687EFF] text-[#F1F4FF] border-[#8294FF]'
                            : 'bg-[#111B32] text-[#A8B4CD] border-[#8294FF]/20 hover:border-[#687EFF]'
                        }`}
                      >
                        {lang}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="block font-medium text-[#F1F4FF] mb-1">
                  Branch-Specific Details
                </label>
                <textarea
                  rows={2}
                  required
                  value={form.branchSpecificDetails}
                  onChange={(e) => setForm({ ...form, branchSpecificDetails: e.target.value })}
                  className="w-full px-3 py-2 bg-[#111B32] border border-[#8294FF]/25 rounded-lg text-[#F1F4FF] focus:outline-none focus:border-[#536BFF]"
                />
              </div>

              <div>
                <label className="block font-medium text-[#F1F4FF] mb-1">
                  Restrictions (One per line)
                </label>
                <textarea
                  rows={2}
                  value={form.restrictionsText}
                  onChange={(e) => setForm({ ...form, restrictionsText: e.target.value })}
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
                  {saving ? 'Saving...' : 'Save Branch'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
