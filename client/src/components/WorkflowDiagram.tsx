import { ArrowRight, CheckCircle2, GitBranch, ShieldAlert, UserCheck } from 'lucide-react';

export function WorkflowDiagram() {
  const primarySteps = [
    { step: '1', title: 'Source Records', detail: 'Offers + Branch DB' },
    { step: '2', title: 'Context Setup', detail: 'Language & Channel' },
    { step: '3', title: 'Prompt Engine', detail: 'Offer-Preserving Rules' },
    { step: '4', title: 'Localized Draft', detail: 'Structured Copy' },
    { step: '5', title: 'Validation', detail: '12-Point Audit' },
    { step: '6', title: 'Sign-off', detail: 'Branch Manager' },
    { step: '7', title: 'Published', detail: 'Library Archive' },
  ];

  const decisionBranches = [
    {
      title: 'Expired or Inactive Offer',
      outcome: 'Blocked at selection & API gate',
      tone: 'border-[#F87171]/35 bg-[#3A212C]/80 text-[#F87171]',
    },
    {
      title: 'Validation Failed',
      outcome: 'Returned to creator for correction',
      tone: 'border-[#FBBF24]/35 bg-[#352B1D]/80 text-[#FBBF24]',
    },
    {
      title: 'Manager Rejection',
      outcome: 'Returned with mandatory reason',
      tone: 'border-[#F87171]/35 bg-[#3A212C]/80 text-[#F87171]',
    },
    {
      title: 'Validated & Approved',
      outcome: 'Eligible for library publishing',
      tone: 'border-[#34D399]/35 bg-[#143835]/80 text-[#34D399]',
    },
  ];

  return (
    <div className="bg-[#1B2943] border border-[#8294FF]/20 rounded-2xl p-5 sm:p-6 shadow-card">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
        <h3 className="text-sm font-semibold text-[#F1F4FF] flex items-center gap-2">
          <GitBranch className="w-4 h-4 text-[#8294FF]" />
          Promotion Drafting Workflow
        </h3>
        <span className="text-[11px] font-medium px-3 py-1 rounded-lg bg-[#223351] border border-[#8294FF]/25 text-[#A8B4CD]">
          Draft → Validation → Pending Approval → Approved / Rejected → Published
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-7 gap-2.5 items-stretch">
        {primarySteps.map((item, idx) => (
          <div key={item.step} className="flex items-center gap-1.5">
            <div className="group flex-1 h-full bg-[#111B32]/85 border border-[#8294FF]/20 rounded-xl p-3 flex flex-col justify-between transition-all duration-200 hover:-translate-y-1 hover:border-[#687EFF]/75 hover:shadow-[0_12px_24px_-8px_rgba(83,107,255,0.35)]">
              <div className="flex items-center justify-between mb-2">
                <span className="w-5 h-5 rounded-full bg-gradient-to-br from-[#536BFF] to-[#8294FF] text-[#F1F4FF] text-[11px] font-bold flex items-center justify-center shadow-sm group-hover:scale-110 transition-transform">
                  {item.step}
                </span>
                {idx === 4 && <ShieldAlert className="w-3.5 h-3.5 text-[#8294FF]" />}
                {idx === 5 && <UserCheck className="w-3.5 h-3.5 text-[#FBBF24]" />}
                {idx === 6 && <CheckCircle2 className="w-3.5 h-3.5 text-[#34D399]" />}
              </div>
              <div>
                <p className="text-xs font-semibold text-[#F1F4FF] leading-snug">{item.title}</p>
                <p className="text-[11px] text-[#A8B4CD] mt-0.5 leading-snug">{item.detail}</p>
              </div>
            </div>
            {idx < primarySteps.length - 1 && (
              <ArrowRight className="hidden lg:block w-3.5 h-3.5 text-[#8294FF]/60 shrink-0" />
            )}
          </div>
        ))}
      </div>

      <div className="mt-4 pt-4 border-t border-[#8294FF]/15 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
        {decisionBranches.map((branch) => (
          <div
            key={branch.title}
            className={`rounded-xl border p-3.5 transition-all duration-200 hover:-translate-y-0.5 ${branch.tone}`}
          >
            <p className="text-xs font-semibold leading-snug">{branch.title}</p>
            <p className="text-[11px] mt-1 opacity-90 text-[#F1F4FF]/85">{branch.outcome}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
