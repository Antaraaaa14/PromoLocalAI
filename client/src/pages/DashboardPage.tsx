import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Megaphone,
  Clock,
  CheckCircle2,
  CalendarClock,
  Plus,
  ArrowRight,
  ArrowUpRight,
  Eye,
  FileText,
  Calendar,
  TrendingUp,
  BarChart3,
  PieChart as PieChartIcon,
  Globe2,
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
} from 'recharts';
import { apiRequest } from '../api/client';
import { AiStatus, Offer, Promotion } from '../types';
import { StatusBadge } from '../components/StatusBadge';
import { useAuth } from '../context/AuthContext';

interface DashboardData {
  metrics: {
    totalPromotions: number;
    pendingApprovals: number;
    approvedPromotions: number;
    offersExpiringSoon: number;
  };
  recentPromotions: Array<{
    campaignId: string;
    promotionName: string;
    branchId: string;
    branchName: string;
    language: string;
    marketingChannel: string;
    status: string;
    latestValidationStatus: string;
    updatedAt: string;
  }>;
  pendingApprovals: Promotion[];
  expiringOffers: Offer[];
  aiStatus: AiStatus;
}

function AnimatedNumber({ target }: { target: number }) {
  const [display, setDisplay] = useState(0);

  useEffect(() => {
    let frame = 0;
    const totalFrames = 24;
    const timer = setInterval(() => {
      frame += 1;
      const progress = Math.min(frame / totalFrames, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplay(Math.round(target * eased));
      if (frame >= totalFrames) clearInterval(timer);
    }, 16);
    return () => clearInterval(timer);
  }, [target]);

  return <span>{display}</span>;
}

const CHART_TOOLTIP_STYLE = {
  backgroundColor: '#192844',
  border: '1px solid rgba(130, 148, 255, 0.3)',
  borderRadius: '12px',
  color: '#F1F4FF',
  fontSize: '12px',
  boxShadow: '0 14px 32px rgba(4, 9, 22, 0.7)',
};

export function DashboardPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [data, setData] = useState<DashboardData | null>(null);
  const [allPromotions, setAllPromotions] = useState<Promotion[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    Promise.all([
      apiRequest<DashboardData>('/dashboard/summary'),
      apiRequest<{ promotions: Promotion[] }>('/promotions'),
    ])
      .then(([summary, promoRes]) => {
        setData(summary);
        setAllPromotions(promoRes.promotions || []);
      })
      .catch((err) => setError(err instanceof Error ? err.message : 'Failed to load dashboard.'))
      .finally(() => setLoading(false));
  }, []);

  // Compute real analytics directly from MongoDB promotion records
  const activityData = useMemo(() => {
    const countsByDate = new Map<string, { label: string; count: number; sortKey: number }>();
    for (const promo of allPromotions) {
      const dt = new Date(promo.updatedAt || promo.createdAt);
      const isoDay = dt.toISOString().slice(0, 10);
      const label = dt.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
      const existing = countsByDate.get(isoDay);
      if (existing) {
        existing.count += 1;
      } else {
        countsByDate.set(isoDay, { label, count: 1, sortKey: new Date(isoDay).getTime() });
      }
    }
    return Array.from(countsByDate.values())
      .sort((a, b) => a.sortKey - b.sortKey)
      .map(({ label, count }) => ({ date: label, promotions: count }));
  }, [allPromotions]);

  const statusDistribution = useMemo(() => {
    const groups = [
      {
        name: 'Published',
        value: allPromotions.filter((p) => p.status === 'Published').length,
        color: '#34D399',
      },
      {
        name: 'Approved',
        value: allPromotions.filter((p) => p.status === 'Approved' || p.status === 'Validated')
          .length,
        color: '#536BFF',
      },
      {
        name: 'Pending',
        value: allPromotions.filter((p) => p.status === 'Pending Approval' || p.status === 'Draft')
          .length,
        color: '#FBBF24',
      },
      {
        name: 'Failed',
        value: allPromotions.filter(
          (p) => p.status === 'Validation Failed' || p.status === 'Rejected'
        ).length,
        color: '#F87171',
      },
    ].filter((g) => g.value > 0);
    return groups;
  }, [allPromotions]);

  const channelPerformance = useMemo(() => {
    const channels = ['WhatsApp', 'Instagram', 'SMS', 'Email'] as const;
    return channels.map((ch) => ({
      channel: ch,
      count: allPromotions.filter((p) => p.marketingChannel === ch).length,
    }));
  }, [allPromotions]);

  const languageDistribution = useMemo(() => {
    const langs = [
      { label: 'English', color: 'from-[#536BFF] to-[#8294FF]' },
      { label: 'Hindi', color: 'from-[#687EFF] to-[#A8B4CD]' },
      { label: 'Marathi', color: 'from-[#34D399] to-[#536BFF]' },
    ];
    const total = allPromotions.length || 1;
    return langs.map((l) => {
      const count = allPromotions.filter((p) => p.language === l.label).length;
      const pct = allPromotions.length ? Math.round((count / total) * 100) : 0;
      return { ...l, count, pct };
    });
  }, [allPromotions]);

  if (loading) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-36 bg-[#1B2943] rounded-2xl border border-[#8294FF]/15" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-28 bg-[#1B2943] rounded-xl border border-[#8294FF]/15" />
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="h-72 bg-[#1B2943] rounded-xl border border-[#8294FF]/15" />
          <div className="h-72 bg-[#1B2943] rounded-xl border border-[#8294FF]/15" />
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="bg-[#3A212C] border border-[#F87171]/35 rounded-xl p-5 text-sm text-[#F1F4FF]">
        {error || 'Unable to load dashboard summary.'}
      </div>
    );
  }

  const firstName = user?.name?.trim().split(/\s+/)[0] || 'there';

  const statCards = [
    {
      label: 'Total Promotions',
      value: data.metrics.totalPromotions,
      sub: `${allPromotions.length} tracked records`,
      icon: Megaphone,
      iconTone: 'bg-[#536BFF]/20 text-[#8294FF] border-[#536BFF]/40',
      to: '/library',
    },
    {
      label: 'Pending Approvals',
      value: data.metrics.pendingApprovals,
      sub: 'Awaiting manager sign-off',
      icon: Clock,
      iconTone: 'bg-[#352B1D] text-[#FBBF24] border-[#FBBF24]/30',
      to: '/approvals',
    },
    {
      label: 'Approved Promotions',
      value: data.metrics.approvedPromotions,
      sub: 'Approved or published',
      icon: CheckCircle2,
      iconTone: 'bg-[#143835] text-[#34D399] border-[#34D399]/30',
      to: '/library',
    },
    {
      label: 'Offers Expiring Soon',
      value: data.metrics.offersExpiringSoon,
      sub: 'Within next 7 days',
      icon: CalendarClock,
      iconTone: 'bg-[#3A212C] text-[#F87171] border-[#F87171]/30',
      to: '/offers',
    },
  ];

  return (
    <div className="space-y-6">
      {/* Hero Welcome Banner */}
      <section className="animate-fade-up hero-animated-bg relative overflow-hidden rounded-2xl border border-[#8294FF]/25 bg-gradient-to-br from-[#1D2D4C]/95 via-[#192844] to-[#213352] p-6 sm:p-7 shadow-[0_18px_42px_-12px_rgba(4,9,22,0.78),inset_0_1px_0_rgba(241,244,255,0.08)] hover:border-[#687EFF]/50 transition-all duration-300">
        <div
          className="pointer-events-none absolute -top-20 -right-12 w-72 h-72 rounded-full bg-[#536BFF]/20 blur-3xl animate-orb"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute -bottom-24 left-1/3 w-64 h-64 rounded-full bg-[#8294FF]/12 blur-3xl"
          aria-hidden="true"
        />

        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="max-w-xl">
            <h2 className="font-display text-2xl font-bold text-[#F1F4FF] tracking-tight">
              Welcome back, {firstName}
            </h2>
            <p className="text-sm text-[#A8B4CD] mt-1.5">
              Here's what's happening with your promotions today.
            </p>
            <div className="mt-4 h-0.5 w-14 rounded-full bg-gradient-to-r from-[#536BFF] to-[#8294FF]" />
          </div>

          <div className="flex items-center gap-6 shrink-0">
            {/* Floating Mini Promotional Card Visual */}
            <div className="hidden md:flex items-center gap-3 animate-float-slow bg-[#111B32]/80 backdrop-blur-xl border border-[#8294FF]/25 rounded-xl px-4 py-2.5 shadow-[0_12px_30px_-8px_rgba(4,9,22,0.7)]">
              <div className="w-8 h-8 rounded-lg bg-[#536BFF]/25 border border-[#687EFF]/45 flex items-center justify-center">
                <TrendingUp className="w-4 h-4 text-[#8294FF]" />
              </div>
              <div>
                <p className="text-xs font-semibold text-[#F1F4FF]">Live Sync</p>
                <p className="text-[11px] text-[#A8B4CD]">
                  {data.metrics.approvedPromotions} ready campaigns
                </p>
              </div>
            </div>

            {(user?.role === 'administrator' || user?.role === 'promotion_creator') && (
              <Link
                to="/create"
                className="btn-shine-wrap group inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-gradient-to-r from-[#536BFF] to-[#687EFF] hover:from-[#5E76FF] hover:to-[#8294FF] text-[#F1F4FF] text-sm font-semibold transition-all duration-200 shadow-[0_10px_28px_-6px_rgba(83,107,255,0.6)] hover:shadow-[0_0_28px_rgba(104,126,255,0.6)] hover:scale-[1.03] active:scale-[0.98]"
              >
                <Plus className="w-4 h-4 transition-transform duration-200 group-hover:rotate-90" />
                <span>Create Promotion</span>
                <ArrowRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-1" />
              </Link>
            )}
          </div>
        </div>
      </section>

      {/* Four Interactive Analytics Cards */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {statCards.map((card, index) => {
          const Icon = card.icon;
          return (
            <Link
              key={card.label}
              to={card.to}
              style={{ animationDelay: `${index * 60}ms` }}
              className="animate-fade-up group bg-gradient-to-br from-[#1E2E4E]/95 via-[#1B2943] to-[#17243D] border border-[#8294FF]/22 rounded-xl p-5 shadow-[0_10px_28px_-10px_rgba(4,9,22,0.65),inset_0_1px_0_rgba(241,244,255,0.08)] hover:-translate-y-1 hover:border-[#687EFF]/65 hover:shadow-[0_18px_36px_-12px_rgba(4,9,22,0.85),0_0_24px_rgba(83,107,255,0.22)] transition-all duration-200 ease-out flex flex-col justify-between gap-4"
            >
              <div className="flex items-center justify-between">
                <div
                  className={`w-10 h-10 rounded-xl border flex items-center justify-center transition-all duration-200 group-hover:scale-105 ${card.iconTone}`}
                >
                  <Icon className="w-4 h-4" />
                </div>
                <ArrowUpRight className="w-4 h-4 text-[#A8B4CD] group-hover:text-[#8294FF] group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all duration-200" />
              </div>

              <div>
                <p className="font-display text-3xl font-bold text-[#F1F4FF] leading-none tracking-tight tabular-nums">
                  <AnimatedNumber target={card.value} />
                </p>
                <p className="text-xs font-semibold tracking-wide text-[#F1F4FF]/95 mt-2.5">
                  {card.label}
                </p>
                <p className="text-[11px] text-[#A8B4CD]/90 mt-0.5">{card.sub}</p>
              </div>
            </Link>
          );
        })}
      </section>

      {/* Analytics Section (4 Real Data-Driven Charts) */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* 1. Promotion Activity Chart */}
        <div className="lg:col-span-7 bg-gradient-to-br from-[#1D2D4C]/95 via-[#1B2943] to-[#17243D] border border-[#8294FF]/22 hover:-translate-y-0.5 hover:border-[#687EFF]/55 hover:shadow-[0_16px_34px_-12px_rgba(4,9,22,0.8),0_0_22px_rgba(83,107,255,0.16)] rounded-xl p-5 shadow-[0_10px_28px_-10px_rgba(4,9,22,0.65),inset_0_1px_0_rgba(241,244,255,0.08)] transition-all duration-200 ease-out">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-[#536BFF]/20 border border-[#536BFF]/35 flex items-center justify-center">
                <TrendingUp className="w-4 h-4 text-[#8294FF]" />
              </div>
              <h3 className="font-display text-sm font-semibold tracking-tight text-[#F1F4FF]">
                Promotion Activity
              </h3>
            </div>
            <span className="text-[11px] text-[#A8B4CD]">By update date</span>
          </div>

          {activityData.length === 0 ? (
            <div className="h-56 flex items-center justify-center text-xs text-[#A8B4CD]">
              No campaign activity recorded yet.
            </div>
          ) : (
            <div className="h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={activityData} margin={{ top: 8, right: 12, left: -20, bottom: 0 }}>
                  <defs>
                    <linearGradient id="promoActivityGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#536BFF" stopOpacity={0.45} />
                      <stop offset="95%" stopColor="#536BFF" stopOpacity={0.02} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(168,180,205,0.12)" />
                  <XAxis
                    dataKey="date"
                    tick={{ fill: '#A8B4CD', fontSize: 11 }}
                    axisLine={{ stroke: 'rgba(168,180,205,0.2)' }}
                    tickLine={false}
                  />
                  <YAxis
                    allowDecimals={false}
                    tick={{ fill: '#A8B4CD', fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip contentStyle={CHART_TOOLTIP_STYLE} />
                  <Area
                    type="monotone"
                    dataKey="promotions"
                    name="Promotions"
                    stroke="#687EFF"
                    strokeWidth={2.5}
                    fillOpacity={1}
                    fill="url(#promoActivityGrad)"
                    isAnimationActive
                    animationBegin={60}
                    animationDuration={850}
                    animationEasing="ease-out"
                    activeDot={{ r: 5, fill: '#8294FF', stroke: '#F1F4FF', strokeWidth: 2 }}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        {/* 2. Promotion Status Distribution Donut */}
        <div className="lg:col-span-5 bg-gradient-to-br from-[#1D2D4C]/95 via-[#1B2943] to-[#17243D] border border-[#8294FF]/22 hover:-translate-y-0.5 hover:border-[#687EFF]/55 hover:shadow-[0_16px_34px_-12px_rgba(4,9,22,0.8),0_0_22px_rgba(83,107,255,0.16)] rounded-xl p-5 shadow-[0_10px_28px_-10px_rgba(4,9,22,0.65),inset_0_1px_0_rgba(241,244,255,0.08)] transition-all duration-200 ease-out flex flex-col justify-between">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-[#536BFF]/20 border border-[#536BFF]/35 flex items-center justify-center">
                <PieChartIcon className="w-4 h-4 text-[#8294FF]" />
              </div>
              <h3 className="font-display text-sm font-semibold tracking-tight text-[#F1F4FF]">
                Status Distribution
              </h3>
            </div>
            <span className="text-[11px] text-[#A8B4CD] tabular-nums">{allPromotions.length} total</span>
          </div>

          {statusDistribution.length === 0 ? (
            <div className="h-56 flex items-center justify-center text-xs text-[#A8B4CD]">
              No promotions available.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 items-center gap-2 h-56">
              <div className="h-48 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={statusDistribution}
                      cx="50%"
                      cy="50%"
                      innerRadius={48}
                      outerRadius={72}
                      paddingAngle={4}
                      dataKey="value"
                      stroke="none"
                      isAnimationActive
                      animationBegin={60}
                      animationDuration={850}
                      animationEasing="ease-out"
                    >
                      {statusDistribution.map((entry) => (
                        <Cell key={entry.name} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip contentStyle={CHART_TOOLTIP_STYLE} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="space-y-2.5 px-2">
                {statusDistribution.map((item) => (
                  <div
                    key={item.name}
                    className="flex items-center justify-between text-xs px-2.5 py-1.5 rounded-lg bg-[#111B32]/65 border border-[#8294FF]/15"
                  >
                    <div className="flex items-center gap-2">
                      <span
                        className="w-2.5 h-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: item.color }}
                      />
                      <span className="text-[#A8B4CD]">{item.name}</span>
                    </div>
                    <span className="font-semibold text-[#F1F4FF]">{item.value}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* 3. Channel Performance Bar Chart */}
        <div className="lg:col-span-7 bg-gradient-to-br from-[#1D2D4C]/95 via-[#1B2943] to-[#17243D] border border-[#8294FF]/22 hover:-translate-y-0.5 hover:border-[#687EFF]/55 hover:shadow-[0_16px_34px_-12px_rgba(4,9,22,0.8),0_0_22px_rgba(83,107,255,0.16)] rounded-xl p-5 shadow-[0_10px_28px_-10px_rgba(4,9,22,0.65),inset_0_1px_0_rgba(241,244,255,0.08)] transition-all duration-200 ease-out">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-[#536BFF]/20 border border-[#536BFF]/35 flex items-center justify-center">
                <BarChart3 className="w-4 h-4 text-[#8294FF]" />
              </div>
              <h3 className="font-display text-sm font-semibold tracking-tight text-[#F1F4FF]">
                Channel Performance
              </h3>
            </div>
            <span className="text-[11px] text-[#A8B4CD]">Campaigns per channel</span>
          </div>

          <div className="h-52 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={channelPerformance}
                margin={{ top: 8, right: 12, left: -20, bottom: 0 }}
              >
                <defs>
                  <linearGradient id="channelBarGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#8294FF" />
                    <stop offset="100%" stopColor="#536BFF" />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(168,180,205,0.12)" />
                <XAxis
                  dataKey="channel"
                  tick={{ fill: '#A8B4CD', fontSize: 11 }}
                  axisLine={{ stroke: 'rgba(168,180,205,0.2)' }}
                  tickLine={false}
                />
                <YAxis
                  allowDecimals={false}
                  tick={{ fill: '#A8B4CD', fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  cursor={{ fill: 'rgba(83, 107, 255, 0.12)' }}
                  contentStyle={CHART_TOOLTIP_STYLE}
                />
                <Bar
                  dataKey="count"
                  name="Campaigns"
                  fill="url(#channelBarGrad)"
                  radius={[8, 8, 0, 0]}
                  barSize={40}
                  isAnimationActive
                  animationBegin={60}
                  animationDuration={850}
                  animationEasing="ease-out"
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* 4. Language Distribution */}
        <div className="lg:col-span-5 bg-gradient-to-br from-[#1D2D4C]/95 via-[#1B2943] to-[#17243D] border border-[#8294FF]/22 hover:-translate-y-0.5 hover:border-[#687EFF]/55 hover:shadow-[0_16px_34px_-12px_rgba(4,9,22,0.8),0_0_22px_rgba(83,107,255,0.16)] rounded-xl p-5 shadow-[0_10px_28px_-10px_rgba(4,9,22,0.65),inset_0_1px_0_rgba(241,244,255,0.08)] transition-all duration-200 ease-out flex flex-col justify-between">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-[#536BFF]/20 border border-[#536BFF]/35 flex items-center justify-center">
                <Globe2 className="w-4 h-4 text-[#8294FF]" />
              </div>
              <h3 className="font-display text-sm font-semibold tracking-tight text-[#F1F4FF]">
                Language Distribution
              </h3>
            </div>
            <span className="text-[11px] text-[#A8B4CD]">Localized copy</span>
          </div>

          <div className="space-y-4 my-auto">
            {languageDistribution.map((lang) => (
              <div
                key={lang.label}
                className="group p-3 rounded-xl bg-[#111B32]/65 border border-[#8294FF]/15 hover:border-[#687EFF]/45 transition-all"
              >
                <div className="flex items-center justify-between text-xs mb-2">
                  <span className="font-semibold text-[#F1F4FF]">{lang.label}</span>
                  <span className="text-[#A8B4CD]">
                    <strong className="text-[#F1F4FF]">{lang.count}</strong> ({lang.pct}%)
                  </span>
                </div>
                <div className="h-2 w-full rounded-full bg-[#223351] overflow-hidden">
                  <div
                    className={`h-full rounded-full bg-gradient-to-r ${lang.color} transition-all duration-700`}
                    style={{ width: `${Math.max(lang.pct, lang.count > 0 ? 8 : 0)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Recent Promotions Table */}
      <section className="bg-gradient-to-br from-[#1D2D4C]/95 via-[#1B2943] to-[#17243D] border border-[#8294FF]/22 hover:border-[#687EFF]/50 rounded-xl shadow-[0_12px_30px_-10px_rgba(4,9,22,0.7),inset_0_1px_0_rgba(241,244,255,0.08)] overflow-hidden transition-all duration-200">
        <div className="px-5 py-4 border-b border-[#8294FF]/15 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-[#536BFF]/20 border border-[#536BFF]/35 flex items-center justify-center shrink-0">
              <FileText className="w-4 h-4 text-[#8294FF]" />
            </div>
            <h3 className="font-display text-sm font-semibold text-[#F1F4FF]">
              Recent Promotions
            </h3>
          </div>
          <Link
            to="/library"
            className="group text-xs font-semibold text-[#8294FF] hover:text-[#F1F4FF] inline-flex items-center gap-1 transition-colors"
          >
            <span className="group-hover:underline underline-offset-4">View All</span>
            <ArrowRight className="w-3.5 h-3.5 transition-transform duration-150 group-hover:translate-x-1" />
          </Link>
        </div>

        {data.recentPromotions.length === 0 ? (
          <div className="p-10 text-center text-xs text-[#A8B4CD]">
            No promotions drafted yet.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#192844] border-b border-[#8294FF]/15 text-[11px] font-semibold uppercase tracking-wider text-[#A8B4CD]">
                  <th className="py-3 px-4 whitespace-nowrap">Campaign ID</th>
                  <th className="py-3 px-4">Promotion Name</th>
                  <th className="py-3 px-4">Branch</th>
                  <th className="py-3 px-4 whitespace-nowrap">Language</th>
                  <th className="py-3 px-4 whitespace-nowrap">Channel</th>
                  <th className="py-3 px-4 whitespace-nowrap">Status</th>
                  <th className="py-3 px-4 whitespace-nowrap">Last Updated</th>
                  <th className="py-3 px-4 text-right whitespace-nowrap">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#8294FF]/12 text-xs">
                {data.recentPromotions.map((promo) => (
                  <tr
                    key={promo.campaignId}
                    onClick={() =>
                      navigate(`/library?campaign=${encodeURIComponent(promo.campaignId)}`)
                    }
                    className="group hover:bg-[#223351]/85 transition-colors duration-150 cursor-pointer"
                  >
                    <td className="py-3.5 px-4 font-mono font-semibold text-[#F1F4FF] whitespace-nowrap">
                      {promo.campaignId}
                    </td>
                    <td
                      className="py-3.5 px-4 font-medium text-[#F1F4FF] max-w-[260px]"
                      title={promo.promotionName}
                    >
                      <span className="block truncate">{promo.promotionName}</span>
                    </td>
                    <td
                      className="py-3.5 px-4 text-[#A8B4CD] max-w-[200px]"
                      title={promo.branchName}
                    >
                      <span className="block truncate">{promo.branchName}</span>
                    </td>
                    <td className="py-3.5 px-4 text-[#F1F4FF] whitespace-nowrap">
                      {promo.language}
                    </td>
                    <td className="py-3.5 px-4 text-[#F1F4FF] whitespace-nowrap">
                      {promo.marketingChannel}
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <StatusBadge status={promo.status} />
                    </td>
                    <td className="py-3.5 px-4 text-[#A8B4CD] whitespace-nowrap">
                      {new Date(promo.updatedAt).toLocaleDateString()}
                    </td>
                    <td
                      className="py-3.5 px-4 text-right whitespace-nowrap"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <Link
                        to={`/library?campaign=${encodeURIComponent(promo.campaignId)}`}
                        className="group/btn inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-[#8294FF] bg-[#536BFF]/15 border border-[#536BFF]/30 hover:bg-[#536BFF] hover:text-[#F1F4FF] hover:shadow-[0_0_16px_rgba(83,107,255,0.45)] transition-all duration-150"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span>Inspect</span>
                        <ArrowRight className="w-3 h-3 transition-transform duration-150 group-hover/btn:translate-x-0.5" />
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Bottom Useful Sections: Pending Approvals & Expiring Offers */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-gradient-to-br from-[#1D2D4C]/95 via-[#1B2943] to-[#17243D] border border-[#8294FF]/22 hover:-translate-y-0.5 hover:border-[#687EFF]/55 hover:shadow-[0_16px_34px_-12px_rgba(4,9,22,0.8),0_0_22px_rgba(83,107,255,0.16)] rounded-xl shadow-[0_10px_28px_-10px_rgba(4,9,22,0.65),inset_0_1px_0_rgba(241,244,255,0.08)] overflow-hidden transition-all duration-200 ease-out">
          <div className="px-5 py-4 border-b border-[#8294FF]/15 flex items-center justify-between">
            <h3 className="font-display text-sm font-semibold text-[#F1F4FF]">
              Pending Approvals
            </h3>
            <Link
              to="/approvals"
              className="group text-xs font-semibold text-[#8294FF] hover:text-[#F1F4FF] inline-flex items-center gap-1 transition-colors"
            >
              <span>Approval Center</span>
              <ArrowRight className="w-3.5 h-3.5 transition-transform duration-150 group-hover:translate-x-1" />
            </Link>
          </div>
          {data.pendingApprovals.length === 0 ? (
            <div className="p-8 text-center">
              <CheckCircle2 className="w-7 h-7 text-[#34D399] mx-auto mb-2" />
              <p className="text-sm font-medium text-[#F1F4FF]">No pending approvals</p>
            </div>
          ) : (
            <div className="divide-y divide-[#8294FF]/12">
              {data.pendingApprovals.map((item) => (
                <div
                  key={item.campaignId}
                  className="p-4 flex items-center justify-between gap-3 hover:bg-[#223351]/70 transition-colors"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-mono font-semibold text-[#F1F4FF]">
                        {item.campaignId}
                      </span>
                      <StatusBadge status={item.status} />
                    </div>
                    <p className="text-xs font-medium text-[#A8B4CD] mt-1.5 truncate">
                      {item.promotionName}
                    </p>
                  </div>
                  <Link
                    to="/approvals"
                    className="group inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-[#8294FF]/30 bg-[#223351] text-xs font-medium text-[#F1F4FF] hover:bg-[#536BFF] hover:border-[#536BFF] hover:shadow-[0_0_16px_rgba(83,107,255,0.4)] transition-all shrink-0"
                  >
                    <span>Review</span>
                    <ArrowRight className="w-3 h-3 transition-transform duration-150 group-hover:translate-x-0.5" />
                  </Link>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="bg-gradient-to-br from-[#1D2D4C]/95 via-[#1B2943] to-[#17243D] border border-[#8294FF]/22 hover:-translate-y-0.5 hover:border-[#687EFF]/55 hover:shadow-[0_16px_34px_-12px_rgba(4,9,22,0.8),0_0_22px_rgba(83,107,255,0.16)] rounded-xl shadow-[0_10px_28px_-10px_rgba(4,9,22,0.65),inset_0_1px_0_rgba(241,244,255,0.08)] overflow-hidden transition-all duration-200 ease-out">
          <div className="px-5 py-4 border-b border-[#8294FF]/15 flex items-center justify-between">
            <h3 className="font-display text-sm font-semibold text-[#F1F4FF]">Expiring Offers</h3>
            <Link
              to="/offers"
              className="group text-xs font-semibold text-[#8294FF] hover:text-[#F1F4FF] inline-flex items-center gap-1 transition-colors"
            >
              <span>Offer Management</span>
              <ArrowRight className="w-3.5 h-3.5 transition-transform duration-150 group-hover:translate-x-1" />
            </Link>
          </div>
          {data.expiringOffers.length === 0 ? (
            <div className="p-8 text-center">
              <Calendar className="w-7 h-7 text-[#A8B4CD] mx-auto mb-2" />
              <p className="text-sm font-medium text-[#F1F4FF]">No offers expiring soon</p>
            </div>
          ) : (
            <div className="divide-y divide-[#8294FF]/12">
              {data.expiringOffers.map((offer) => (
                <div
                  key={offer.offerId}
                  className="p-4 flex items-center justify-between gap-3 hover:bg-[#223351]/70 transition-colors"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-[#F1F4FF] truncate">
                      {offer.offerName}
                    </p>
                    <p className="text-xs text-[#A8B4CD] mt-1">
                      Expires {new Date(offer.expirationDate).toLocaleDateString()}
                    </p>
                  </div>
                  <span className="px-2.5 py-1 rounded-md bg-[#352B1D] text-[#FBBF24] border border-[#FBBF24]/30 text-xs font-medium shrink-0">
                    Expiring Soon
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
