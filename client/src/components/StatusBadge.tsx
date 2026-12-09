import { CheckCircle2, AlertTriangle, XCircle, Clock, ShieldCheck, FileText, Ban } from 'lucide-react';

interface StatusBadgeProps {
  status: string;
  size?: 'sm' | 'md';
}

export function StatusBadge({ status, size = 'sm' }: StatusBadgeProps) {
  const base =
    size === 'sm'
      ? 'inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium border whitespace-nowrap transition-all duration-150 hover:brightness-110'
      : 'inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-semibold border whitespace-nowrap transition-all duration-150 hover:brightness-110';

  switch (status) {
    case 'Passed':
    case 'Active':
    case 'Approved':
    case 'Published':
      return (
        <span className={`${base} bg-[#143835] text-[#34D399] border-[#34D399]/30`}>
          <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
          {status}
        </span>
      );
    case 'Validated':
      return (
        <span className={`${base} bg-[#22335A] text-[#8294FF] border-[#536BFF]/40`}>
          <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
          {status}
        </span>
      );
    case 'Pending Approval':
    case 'Upcoming':
    case 'Needs Review':
    case 'Pending':
      return (
        <span className={`${base} bg-[#352B1D] text-[#FBBF24] border-[#FBBF24]/30`}>
          <Clock className="w-3.5 h-3.5 shrink-0" />
          {status}
        </span>
      );
    case 'Failed':
    case 'Validation Failed':
    case 'Rejected':
    case 'Expired':
      return (
        <span className={`${base} bg-[#3A212C] text-[#F87171] border-[#F87171]/30`}>
          <XCircle className="w-3.5 h-3.5 shrink-0" />
          {status}
        </span>
      );
    case 'Inactive':
      return (
        <span className={`${base} bg-[#223351] text-[#A8B4CD] border-[#8294FF]/20`}>
          <Ban className="w-3.5 h-3.5 shrink-0" />
          {status}
        </span>
      );
    case 'Draft':
    case 'Not Validated':
    default:
      return (
        <span className={`${base} bg-[#192844] text-[#F1F4FF] border-[#8294FF]/25`}>
          <FileText className="w-3.5 h-3.5 shrink-0" />
          {status}
        </span>
      );
  }
}

export function AiModeBadge({ mode }: { mode: string }) {
  if (mode === 'gemini' || mode === 'openai' || mode === 'live_ai') {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium bg-[#143835] text-[#34D399] border border-[#34D399]/30">
        <CheckCircle2 className="w-3.5 h-3.5" />
        Live AI ({mode.toUpperCase()})
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium bg-[#352B1D] text-[#FBBF24] border border-[#FBBF24]/30">
      <AlertTriangle className="w-3.5 h-3.5" />
      Demonstration Mode
    </span>
  );
}
