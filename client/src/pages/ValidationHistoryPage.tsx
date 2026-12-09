import { useEffect, useMemo, useState } from 'react';
import {
  ShieldCheck,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  Activity,
  PieChart as PieChartIcon,
  Search,
  BarChart3,
  FileText,
} from 'lucide-react';
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Tooltip,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Legend,
} from 'recharts';
import { apiRequest } from '../api/client';
import { ValidationReport } from '../types';
import { StatusBadge } from '../components/StatusBadge';
import { ValidationPanel } from '../components/ValidationPanel';

const TOOLTIP_STYLE = {
  backgroundColor: '#192844',
  border: '1px solid rgba(130, 148, 255, 0.3)',
  borderRadius: '12px',
  color: '#F1F4FF',
  fontSize: '12px',
  boxShadow: '0 14px 32px rgba(4, 9, 22, 0.75)',
};

export function ValidationHistoryPage() {
  const [reports, setReports] = useState<ValidationReport[]>([]);
  const [allReports, setAllReports] = useState<ValidationReport[]>([]);
  const [selected, setSelected] = useState<ValidationReport | null>(null);
  const [statusFilter, setStatusFilter] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);

  const loadReports = async () => {
    setLoading(true);
    try {
      const qs = statusFilter ? `?status=${encodeURIComponent(statusFilter)}` : '';
      const [filteredRes, baselineRes] = await Promise.all([
        apiRequest<{ reports: ValidationReport[] }>(`/validations${qs}`),
        qs
          ? apiRequest<{ reports: ValidationReport[] }>('/validations')
          : Promise.resolve(null),
      ]);
      setReports(filteredRes.reports);
      setAllReports(baselineRes ? baselineRes.reports : filteredRes.reports);
      setSelected(filteredRes.reports[0] || null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadReports();
  }, [statusFilter]);

  const stats = useMemo(() => {
    const total = allReports.length;
    const passed = allReports.filter((r) => r.overallStatus === 'Passed').length;
    const failed = allReports.filter((r) => r.overallStatus === 'Failed').length;
    const needsReview = allReports.filter((r) => r.overallStatus === 'Needs Review').length;
    const rate = total > 0 ? Math.round((passed / total) * 100) : 0;
    return { total, passed, failed, needsReview, rate };
  }, [allReports]);

  const distributionData = useMemo(
    () =>
      [
        { name: 'Passed', value: stats.passed, color: '#34D399' },
        { name: 'Failed', value: stats.failed, color: '#F87171' },
        { name: 'Needs Review', value: stats.needsReview, color: '#FBBF24' },
      ].filter((d) => d.value > 0),
    [stats]
  );

  const timelineData = useMemo(() => {
    const byDate = new Map<
      string,
      { label: string; Passed: number; Failed: number; sortKey: number }
    >();
    for (const r of allReports) {
      const dt = new Date(r.validatedAt);
      const dayKey = dt.toISOString().slice(0, 10);
      const label = dt.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
      const entry = byDate.get(dayKey) || {
        label,
        Passed: 0,
        Failed: 0,
        sortKey: new Date(dayKey).getTime(),
      };
      if (r.overallStatus === 'Passed') entry.Passed += 1;
      else entry.Failed += 1;
      byDate.set(dayKey, entry);
    }
    return Array.from(byDate.values())
      .sort((a, b) => a.sortKey - b.sortKey)
      .map(({ label, Passed, Failed }) => ({ date: label, Passed, Failed }));
  }, [allReports]);

  const visibleReports = useMemo(() => {
    if (!searchQuery.trim()) return reports;
    const q = searchQuery.trim().toLowerCase();
    return reports.filter(
      (r) =>
        r.validationId.toLowerCase().includes(q) ||
        r.campaignId.toLowerCase().includes(q) ||
        r.offerId.toLowerCase().includes(q) ||
        r.branchId.toLowerCase().includes(q)
    );
  }, [reports, searchQuery]);

  const kpiCards = [
    {
      label: 'Total Validation Runs',
      value: String(stats.total),
      sub: 'Logged compliance audits',
      icon: ShieldCheck,
      tone: 'bg-[#536BFF]/20 text-[#8294FF] border-[#536BFF]/40',
    },
    {
      label: 'Passed Validations',
      value: String(stats.passed),
      sub: 'Eligible for manager sign-off',
      icon: CheckCircle2,
      tone: 'bg-[#143835] text-[#34D399] border-[#34D399]/35',
    },
    {
      label: 'Failed Validations',
      value: String(stats.failed),
      sub: 'Blocked by offer-preservation rules',
      icon: XCircle,
      tone: 'bg-[#3A212C] text-[#F87171] border-[#F87171]/35',
    },
    {
      label: 'Validation Success Rate',
      value: `${stats.rate}%`,
      sub: 'Compliant rate across runs',
      icon: Activity,
      tone: 'bg-[#536BFF]/20 text-[#8294FF] border-[#536BFF]/40',
    },
  ];

  return (
    <div className="space-y-6">
      {/* Compliance KPI Cards */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {kpiCards.map((card, i) => {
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

      {/* Compliance Analytics Charts */}
      {!loading && allReports.length > 0 && (
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-4 card-interactive bg-[#1B2943] border border-[#8294FF]/20 rounded-2xl p-5 shadow-card flex flex-col justify-between">
            <div>
              <h3 className="text-sm font-semibold text-[#F1F4FF] flex items-center gap-2">
                <PieChartIcon className="w-4 h-4 text-[#8294FF]" />
                Pass / Fail Distribution
              </h3>
              <p className="text-xs text-[#A8B4CD] mt-0.5">
                Audit breakdown across {allReports.length} validation runs
              </p>
            </div>
            <div className="h-48">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={distributionData}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={45}
                    outerRadius={68}
                    paddingAngle={4}
                    stroke="none"
                  >
                    {distributionData.map((entry) => (
                      <Cell key={entry.name} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={TOOLTIP_STYLE} />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="flex flex-wrap gap-3 justify-center pt-2 border-t border-[#8294FF]/15">
              {distributionData.map((item) => (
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

          <div className="lg:col-span-8 card-interactive bg-[#1B2943] border border-[#8294FF]/20 rounded-2xl p-5 shadow-card">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-sm font-semibold text-[#F1F4FF] flex items-center gap-2">
                  <BarChart3 className="w-4 h-4 text-[#8294FF]" />
                  Validation Activity Timeline
                </h3>
                <p className="text-xs text-[#A8B4CD] mt-0.5">
                  Daily passed vs blocked offer-preservation runs
                </p>
              </div>
            </div>
            <div className="h-56">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={timelineData} margin={{ top: 6, right: 12, left: -22, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(130, 148, 255, 0.12)" />
                  <XAxis
                    dataKey="date"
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
                  <Bar dataKey="Passed" fill="#34D399" radius={[6, 6, 0, 0]} maxBarSize={42} />
                  <Bar dataKey="Failed" fill="#F87171" radius={[6, 6, 0, 0]} maxBarSize={42} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </section>
      )}

      {/* Filter & Search Bar */}
      <section className="bg-[#1B2943] border border-[#8294FF]/20 rounded-2xl p-4 sm:p-5 shadow-card flex flex-wrap items-center justify-between gap-4">
        <div className="relative flex-1 min-w-[240px]">
          <Search className="w-4 h-4 text-[#A8B4CD] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by Validation ID, Campaign ID, Offer ID, or Branch..."
            className="w-full pl-10 pr-3.5 py-2.5 text-xs bg-[#111B32] border border-[#8294FF]/25 rounded-xl text-[#F1F4FF] placeholder:text-[#A8B4CD]/60 focus:outline-none focus:border-[#536BFF]"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {(['', 'Passed', 'Failed', 'Needs Review'] as const).map((statusOpt) => (
            <button
              key={statusOpt || 'all'}
              type="button"
              onClick={() => setStatusFilter(statusOpt)}
              className={`nav-pill-hover px-3.5 py-2 rounded-xl text-xs font-semibold border transition-all ${
                statusFilter === statusOpt
                  ? 'bg-gradient-to-r from-[#536BFF] to-[#687EFF] text-[#F1F4FF] border-[#8294FF]'
                  : 'bg-[#111B32] text-[#A8B4CD] border-[#8294FF]/20 hover:text-[#F1F4FF]'
              }`}
            >
              {statusOpt || 'All Outcomes'}
            </button>
          ))}
        </div>
      </section>

      {/* Main Split View: Records List + Detailed Audit Report */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div className="lg:col-span-5 bg-[#1B2943] border border-[#8294FF]/20 rounded-2xl shadow-card overflow-hidden">
          <div className="px-4 py-3.5 bg-[#192844] border-b border-[#8294FF]/15 flex items-center justify-between">
            <h3 className="text-sm font-semibold text-[#F1F4FF]">Validation Runs</h3>
            <span className="px-2 py-0.5 rounded-md bg-[#223351] text-xs font-semibold text-[#8294FF]">
              {visibleReports.length} records
            </span>
          </div>

          {loading ? (
            <div className="p-6 text-xs text-[#A8B4CD] animate-pulse">
              Loading validation history...
            </div>
          ) : visibleReports.length === 0 ? (
            <div className="p-8 text-center text-xs text-[#A8B4CD]">
              No validation reports found.
            </div>
          ) : (
            <div className="divide-y divide-[#8294FF]/15 max-h-[720px] overflow-y-auto">
              {visibleReports.map((r) => {
                const isSelected = selected?.validationId === r.validationId;
                const failedCheckCount = r.checks.filter((c) => c.status === 'Failed').length;
                return (
                  <button
                    key={r.validationId}
                    type="button"
                    onClick={() => setSelected(r)}
                    className={`w-full text-left p-4 transition-all duration-150 border-l-4 ${
                      isSelected
                        ? 'border-l-[#536BFF] bg-[#536BFF]/15'
                        : r.overallStatus === 'Failed'
                        ? 'border-l-[#F87171]/60 hover:bg-[#223351]/70'
                        : 'border-l-transparent hover:bg-[#223351]/70'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-xs font-semibold text-[#8294FF]">
                        {r.validationId} • {r.campaignId}
                      </span>
                      <StatusBadge status={r.overallStatus} />
                    </div>
                    <p className="text-xs text-[#A8B4CD] mt-1.5">
                      Offer: <strong className="text-[#F1F4FF]">{r.offerId}</strong> • Branch:{' '}
                      <strong className="text-[#F1F4FF]">{r.branchId}</strong>
                    </p>
                    <div className="flex flex-wrap items-center justify-between gap-2 mt-1.5">
                      <span className="text-[11px] text-[#A8B4CD]">
                        {r.validatedByName} • {new Date(r.validatedAt).toLocaleString()}
                      </span>
                      {failedCheckCount > 0 && (
                        <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-[#3A212C] border border-[#F87171]/35 text-[#F87171]">
                          {failedCheckCount} issue(s)
                        </span>
                      )}
                    </div>
                    {r.campaignId === 'CMP-NEG-004' && (
                      <span className="mt-2 inline-flex items-center gap-1 text-[10px] font-semibold text-[#F87171] bg-[#3A212C] border border-[#F87171]/30 px-2 py-0.5 rounded">
                        <AlertTriangle className="w-3 h-3" />
                        Blocked Negative Test Sample
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <div className="lg:col-span-7 space-y-5">
          {selected ? (
            <div key={selected.validationId} className="space-y-5 animate-fade-up">
              <ValidationPanel report={selected} />

              {selected.draftSnapshot && (
                <div className="bg-[#1B2943] border border-[#8294FF]/20 rounded-2xl p-5 shadow-card space-y-2.5">
                  <h4 className="text-xs font-semibold uppercase tracking-wider text-[#A8B4CD] flex items-center gap-1.5">
                    <FileText className="w-3.5 h-3.5 text-[#8294FF]" />
                    Audited Draft Snapshot
                  </h4>
                  <pre className="text-xs text-[#F1F4FF]/90 whitespace-pre-wrap leading-relaxed bg-[#111B32] border border-[#8294FF]/20 rounded-xl p-4 font-sans">
                    {selected.draftSnapshot}
                  </pre>
                </div>
              )}
            </div>
          ) : (
            <div className="bg-[#1B2943] border border-[#8294FF]/20 rounded-2xl p-10 text-center text-xs text-[#A8B4CD]">
              Select a validation record to inspect its discrepancies and 12-point checklist.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
