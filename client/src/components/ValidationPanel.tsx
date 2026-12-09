import { ValidationReport } from '../types';
import { StatusBadge } from './StatusBadge';
import { CheckSquare, AlertCircle, ShieldCheck, ArrowRight } from 'lucide-react';

interface ValidationPanelProps {
  report: ValidationReport;
}

export function ValidationPanel({ report }: ValidationPanelProps) {
  const failedChecks = report.checks.filter((c) => c.status === 'Failed');
  const passedCount = report.checklist.filter((c) => c.status === 'Passed').length;
  const totalChecklist = report.checklist.length || 12;
  const passRatio = Math.round((passedCount / totalChecklist) * 100);

  return (
    <div className="space-y-4">
      <div className="bg-gradient-to-br from-[#1B2943] to-[#192844] border border-[#8294FF]/25 rounded-2xl p-5 shadow-card">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="w-8 h-8 rounded-lg bg-[#536BFF]/20 border border-[#536BFF]/40 flex items-center justify-center">
                <ShieldCheck className="w-4 h-4 text-[#8294FF]" />
              </span>
              <h4 className="text-sm font-semibold text-[#F1F4FF]">
                Validation Report ({report.validationId})
              </h4>
              <StatusBadge status={report.overallStatus} />
            </div>
            <p className="text-xs text-[#A8B4CD] mt-1.5">{report.aiReviewSummary}</p>
          </div>
          <div className="text-right text-xs text-[#A8B4CD] bg-[#111B32]/70 border border-[#8294FF]/15 rounded-xl px-3.5 py-2">
            <p>
              Mode:{' '}
              <span className="font-medium text-[#F1F4FF]">
                {report.aiReviewMode === 'ai' ? 'Live AI + Rules' : 'Deterministic + Heuristic'}
              </span>
            </p>
            <p className="mt-0.5">
              Gate:{' '}
              <span
                className={`font-semibold ${
                  report.canSubmitForApproval ? 'text-[#34D399]' : 'text-[#F87171]'
                }`}
              >
                {report.canSubmitForApproval ? 'Eligible for Approval' : 'Blocked'}
              </span>
            </p>
          </div>
        </div>

        {failedChecks.length > 0 && (
          <div className="mt-4 bg-[#3A212C]/70 border border-[#F87171]/35 rounded-xl p-4">
            <div className="flex items-center justify-between gap-2 mb-3">
              <div className="flex items-center gap-2 text-[#F87171] font-semibold text-xs">
                <AlertCircle className="w-4 h-4 shrink-0" />
                {failedChecks.length} Discrepancy Check(s) Must Be Resolved
              </div>
              <span className="px-2 py-0.5 rounded bg-[#F87171]/15 border border-[#F87171]/30 text-[10px] font-semibold text-[#F87171]">
                High Severity
              </span>
            </div>
            <div className="space-y-2.5">
              {failedChecks.map((check) => (
                <div
                  key={check.checkKey}
                  className="bg-[#111B32]/90 border border-[#F87171]/25 hover:border-[#F87171]/55 rounded-xl p-3.5 text-xs space-y-1.5 transition-colors"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-[#F1F4FF]">{check.field}</span>
                    <StatusBadge status={check.status} />
                  </div>
                  <p className="text-[#A8B4CD]">
                    <span className="font-medium text-[#F1F4FF]">Approved:</span>{' '}
                    {check.originalApprovedInfo}
                  </p>
                  <p className="text-[#F87171]">
                    <span className="font-medium">Issue:</span> {check.detectedIssue}
                  </p>
                  <p className="text-[#8294FF] flex items-start gap-1.5">
                    <ArrowRight className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                    <span>
                      <span className="font-medium">Suggested Fix:</span> {check.requiredCorrection}
                    </span>
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      <div className="bg-[#1B2943] border border-[#8294FF]/20 rounded-2xl p-5 shadow-card">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
          <h4 className="text-sm font-semibold text-[#F1F4FF] flex items-center gap-2">
            <CheckSquare className="w-4 h-4 text-[#8294FF]" />
            12-Point Compliance Checklist
          </h4>
          <span className="text-xs font-semibold px-2.5 py-1 rounded-lg bg-[#223351] border border-[#8294FF]/25 text-[#F1F4FF]">
            {passedCount} / {report.checklist.length} Passed ({passRatio}%)
          </span>
        </div>

        <div className="h-1.5 rounded-full bg-[#111B32] overflow-hidden mb-3">
          <div
            className={`h-full rounded-full transition-all duration-500 ${
              passRatio === 100
                ? 'bg-gradient-to-r from-[#34D399] to-[#536BFF]'
                : 'bg-gradient-to-r from-[#F87171] to-[#FBBF24]'
            }`}
            style={{ width: `${passRatio}%` }}
          />
        </div>

        <div className="divide-y divide-[#8294FF]/15">
          {report.checklist.map((item) => (
            <div
              key={item.id}
              className="py-2.5 flex items-start justify-between gap-3 hover:bg-[#223351]/60 px-2.5 -mx-2.5 rounded-xl transition-colors"
            >
              <div className="min-w-0">
                <p className="text-xs font-medium text-[#F1F4FF]">
                  {item.id}. {item.question}
                </p>
                <p className="text-[11px] text-[#A8B4CD] mt-0.5">{item.note}</p>
              </div>
              <StatusBadge status={item.status} />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
