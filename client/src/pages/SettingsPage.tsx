import { useEffect, useState } from 'react';
import {
  Cpu,
  FileCode2,
  ShieldCheck,
  User,
  ChevronDown,
  CheckCircle2,
  Lock,
  KeyRound,
  Sparkles,
  Volume2,
  VolumeX,
  Smartphone,
} from 'lucide-react';
import { apiRequest } from '../api/client';
import { AiStatus, PromptVersion } from '../types';
import { AiModeBadge } from '../components/StatusBadge';
import { WorkflowDiagram } from '../components/WorkflowDiagram';
import { useAuth } from '../context/AuthContext';
import { useExperience } from '../context/ExperienceContext';
import { isVibrationSupported, playFeedbackSound } from '../utils/feedback';

export function SettingsPage() {
  const { user } = useAuth();
  const { soundEnabled, setSoundEnabled, hapticsEnabled, setHapticsEnabled } = useExperience();
  const vibrationSupported = isVibrationSupported();
  const [prompts, setPrompts] = useState<PromptVersion[]>([]);
  const [rules, setRules] = useState<string[]>([]);
  const [aiStatus, setAiStatus] = useState<AiStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [rulesExpanded, setRulesExpanded] = useState(true);
  const [promptExpanded, setPromptExpanded] = useState(false);
  const [envHelpExpanded, setEnvHelpExpanded] = useState(false);
  const [promptTab, setPromptTab] = useState<'system' | 'user' | 'schema'>('system');

  useEffect(() => {
    apiRequest<{
      prompts: PromptVersion[];
      preservationRules: string[];
      aiStatus: AiStatus;
    }>('/settings/prompts')
      .then((res) => {
        setPrompts(res.prompts);
        setRules(res.preservationRules);
        setAiStatus(res.aiStatus);
      })
      .finally(() => setLoading(false));
  }, []);

  const activePrompt = prompts.find((p) => p.isActive) || prompts[0];
  const initials =
    user?.name
      ?.split(/\s+/)
      .slice(0, 2)
      .map((s) => s[0])
      .join('')
      .toUpperCase() || 'PL';

  const roleCapabilities = [
    {
      label: 'Create & Edit Campaign Drafts',
      allowed: user?.role === 'administrator' || user?.role === 'promotion_creator',
    },
    {
      label: 'Run 12-Point Offer Validation',
      allowed: true,
    },
    {
      label: 'Approve / Reject Branch Campaigns',
      allowed: user?.role === 'branch_manager',
    },
    {
      label: 'Manage Catalogs & Branches',
      allowed: user?.role === 'administrator',
    },
  ];

  return (
    <div className="space-y-6">
      {/* User Profile & AI Configuration Split Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Profile & Permissions Card */}
        <section className="card-interactive bg-gradient-to-br from-[#1B2943] to-[#223351]/85 border border-[#8294FF]/20 rounded-2xl p-5 sm:p-6 shadow-card space-y-4">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-[#536BFF] to-[#8294FF] text-[#F1F4FF] font-display font-bold text-sm flex items-center justify-center shadow-glow">
                {initials}
              </div>
              <div>
                <h2 className="text-sm font-semibold text-[#F1F4FF] flex items-center gap-1.5">
                  <User className="w-3.5 h-3.5 text-[#8294FF]" />
                  Account & Role Permissions
                </h2>
                <p className="text-xs text-[#A8B4CD]">{user?.title}</p>
              </div>
            </div>
            <span className="px-2.5 py-1 rounded-lg bg-[#536BFF]/20 border border-[#536BFF]/40 text-[11px] font-semibold text-[#8294FF] capitalize">
              {user?.role.replace('_', ' ')}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
            <div className="bg-[#111B32]/85 border border-[#8294FF]/20 rounded-xl p-3">
              <span className="text-[10px] uppercase tracking-wider text-[#A8B4CD] block">
                User Name
              </span>
              <span className="font-semibold text-[#F1F4FF] mt-0.5 block truncate">
                {user?.name}
              </span>
            </div>
            <div className="bg-[#111B32]/85 border border-[#8294FF]/20 rounded-xl p-3">
              <span className="text-[10px] uppercase tracking-wider text-[#A8B4CD] block">
                Email
              </span>
              <span className="font-medium text-[#F1F4FF] mt-0.5 block truncate">
                {user?.email}
              </span>
            </div>
            <div className="bg-[#111B32]/85 border border-[#8294FF]/20 rounded-xl p-3">
              <span className="text-[10px] uppercase tracking-wider text-[#A8B4CD] block">
                Branch Scope
              </span>
              <span className="font-mono font-medium text-[#8294FF] mt-0.5 block truncate">
                {user?.assignedBranchIds?.length
                  ? user.assignedBranchIds.join(', ')
                  : 'All / Global'}
              </span>
            </div>
          </div>

          <div className="pt-2 border-t border-[#8294FF]/15">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#A8B4CD] mb-2">
              Workspace Access Matrix
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
              {roleCapabilities.map((cap) => (
                <div
                  key={cap.label}
                  className={`px-3 py-2 rounded-xl border flex items-center gap-2 ${
                    cap.allowed
                      ? 'bg-[#143835]/60 border-[#34D399]/30 text-[#34D399]'
                      : 'bg-[#111B32]/60 border-[#8294FF]/15 text-[#A8B4CD]'
                  }`}
                >
                  {cap.allowed ? (
                    <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                  ) : (
                    <Lock className="w-3.5 h-3.5 shrink-0 opacity-70" />
                  )}
                  <span className="truncate">{cap.label}</span>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* AI Engine Configuration Card */}
        <section className="card-interactive bg-gradient-to-br from-[#1B2943] to-[#223351]/85 border border-[#8294FF]/20 rounded-2xl p-5 sm:p-6 shadow-card flex flex-col justify-between space-y-4">
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-xl bg-[#536BFF]/20 border border-[#536BFF]/40 flex items-center justify-center">
                  <Cpu className="w-5 h-5 text-[#8294FF]" />
                </div>
                <div>
                  <h2 className="text-sm font-semibold text-[#F1F4FF]">AI Engine Configuration</h2>
                  <p className="text-xs text-[#A8B4CD]">
                    Active provider and localization model status
                  </p>
                </div>
              </div>
              {aiStatus && <AiModeBadge mode={aiStatus.mode} />}
            </div>

            <div className="grid grid-cols-3 gap-2.5 text-xs">
              <div className="bg-[#111B32]/85 border border-[#8294FF]/20 rounded-xl p-3">
                <span className="text-[10px] uppercase tracking-wider text-[#A8B4CD] block">
                  Provider
                </span>
                <span className="font-semibold text-[#F1F4FF] mt-1 block capitalize">
                  {aiStatus?.provider || 'Loading...'}
                </span>
              </div>
              <div className="bg-[#111B32]/85 border border-[#8294FF]/20 rounded-xl p-3">
                <span className="text-[10px] uppercase tracking-wider text-[#A8B4CD] block">
                  Active Model
                </span>
                <span className="font-mono font-medium text-[#8294FF] mt-1 block truncate">
                  {aiStatus?.model || '—'}
                </span>
              </div>
              <div className="bg-[#111B32]/85 border border-[#8294FF]/20 rounded-xl p-3">
                <span className="text-[10px] uppercase tracking-wider text-[#A8B4CD] block">
                  Status
                </span>
                <span
                  className={`font-semibold mt-1 block ${
                    aiStatus?.configured ? 'text-[#34D399]' : 'text-[#FBBF24]'
                  }`}
                >
                  {aiStatus?.configured ? 'Live Connected' : 'Fallback Ready'}
                </span>
              </div>
            </div>
          </div>

          <div className="border border-[#8294FF]/20 rounded-xl bg-[#111B32]/75 overflow-hidden">
            <button
              type="button"
              onClick={() => setEnvHelpExpanded((v) => !v)}
              className="w-full px-3.5 py-2.5 flex items-center justify-between text-xs font-medium text-[#F1F4FF] hover:bg-[#223351]/60 transition-colors"
            >
              <span className="flex items-center gap-2">
                <KeyRound className="w-3.5 h-3.5 text-[#8294FF]" />
                Provider Credential Configuration
              </span>
              <ChevronDown
                className={`w-4 h-4 text-[#A8B4CD] transition-transform duration-200 ${
                  envHelpExpanded ? 'rotate-180' : ''
                }`}
              />
            </button>
            {envHelpExpanded && (
              <div className="px-3.5 pb-3 pt-2 border-t border-[#8294FF]/15 text-xs text-[#A8B4CD] leading-relaxed">
                API keys (<code className="font-mono text-[#8294FF]">GEMINI_API_KEY</code> or{' '}
                <code className="font-mono text-[#8294FF]">OPENAI_API_KEY</code>) are managed
                securely on the backend inside{' '}
                <code className="font-mono text-[#F1F4FF]">server/.env</code>. Deterministic
                offer-preservation rules remain active in both live and demonstration modes.
              </div>
            )}
          </div>
        </section>
      </div>

      {/* Promotion Drafting Workflow */}
      <WorkflowDiagram />

      {/* Interactive Feedback Preferences (Sound & Haptics) */}
      <section className="card-interactive bg-[#1B2943] border border-[#8294FF]/20 rounded-2xl p-5 shadow-card">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-sm font-semibold text-[#F1F4FF] flex items-center gap-2">
              {soundEnabled ? (
                <Volume2 className="w-4 h-4 text-[#8294FF]" />
              ) : (
                <VolumeX className="w-4 h-4 text-[#A8B4CD]" />
              )}
              Interactive Feedback Preferences
            </h2>
            <p className="text-xs text-[#A8B4CD] mt-0.5">
              Optional audio chimes and mobile haptics for generation, validation, and approval milestones
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => setSoundEnabled(!soundEnabled)}
              className={`px-3.5 py-2 rounded-xl border text-xs font-medium flex items-center gap-2 transition-all ${
                soundEnabled
                  ? 'bg-[#536BFF]/20 border-[#687EFF] text-[#F1F4FF]'
                  : 'bg-[#111B32] border-[#8294FF]/20 text-[#A8B4CD]'
              }`}
            >
              {soundEnabled ? (
                <Volume2 className="w-3.5 h-3.5 text-[#8294FF]" />
              ) : (
                <VolumeX className="w-3.5 h-3.5" />
              )}
              <span>Sound Effects: {soundEnabled ? 'On' : 'Off'}</span>
            </button>

            {soundEnabled && (
              <button
                type="button"
                onClick={() => playFeedbackSound('published', true)}
                className="px-3 py-2 rounded-xl border border-[#8294FF]/25 bg-[#111B32] hover:bg-[#223351] text-xs font-medium text-[#8294FF] transition-colors"
              >
                Test Sound
              </button>
            )}

            <button
              type="button"
              onClick={() => setHapticsEnabled(!hapticsEnabled)}
              title={
                vibrationSupported
                  ? 'Toggle subtle mobile vibration feedback'
                  : 'Haptic vibration is unavailable on this browser/device'
              }
              className={`px-3.5 py-2 rounded-xl border text-xs font-medium flex items-center gap-2 transition-all ${
                hapticsEnabled && vibrationSupported
                  ? 'bg-[#143835] border-[#34D399]/35 text-[#34D399]'
                  : 'bg-[#111B32] border-[#8294FF]/20 text-[#A8B4CD]'
              }`}
            >
              <Smartphone className="w-3.5 h-3.5" />
              <span>
                Haptics: {hapticsEnabled ? 'On' : 'Off'}
                {!vibrationSupported ? ' (Desktop / Unsupported)' : ''}
              </span>
            </button>
          </div>
        </div>
      </section>

      {/* Prompt Engineering & Offer Preservation Center */}
      <section className="bg-[#1B2943] border border-[#8294FF]/20 rounded-2xl p-5 sm:p-6 shadow-card space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-[#F1F4FF] flex items-center gap-2">
              <FileCode2 className="w-4 h-4 text-[#8294FF]" />
              Offer-Preservation & Prompt Governance
            </h2>
            <p className="text-xs text-[#A8B4CD] mt-0.5">
              Mandatory compliance guardrails and active prompt templates enforced during AI drafting
            </p>
          </div>
          {activePrompt && (
            <span className="px-3 py-1 rounded-lg bg-[#536BFF]/20 text-[#8294FF] border border-[#536BFF]/40 text-xs font-mono font-semibold flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5" />
              Version {activePrompt.version}
            </span>
          )}
        </div>

        {loading ? (
          <p className="text-xs text-[#A8B4CD] animate-pulse">Loading prompt configuration...</p>
        ) : (
          <div className="space-y-4">
            {/* Expandable Offer-Preservation Rules */}
            <div className="border border-[#8294FF]/20 rounded-2xl bg-[#111B32]/80 overflow-hidden">
              <button
                type="button"
                onClick={() => setRulesExpanded((e) => !e)}
                className="w-full px-4 py-3.5 flex items-center justify-between text-left hover:bg-[#223351]/60 transition-colors"
              >
                <div className="flex items-center gap-2 text-xs font-semibold text-[#F1F4FF]">
                  <ShieldCheck className="w-4 h-4 text-[#34D399]" />
                  <span>{rules.length} Offer-Preservation Rules</span>
                </div>
                <div className="flex items-center gap-2 text-xs text-[#8294FF]">
                  <span>{rulesExpanded ? 'Collapse' : 'Expand rules'}</span>
                  <ChevronDown
                    className={`w-4 h-4 transition-transform duration-200 ${
                      rulesExpanded ? 'rotate-180' : ''
                    }`}
                  />
                </div>
              </button>

              {rulesExpanded && (
                <div className="px-4 pb-4 pt-3 border-t border-[#8294FF]/15 grid grid-cols-1 md:grid-cols-2 gap-2.5 text-xs text-[#F1F4FF]">
                  {rules.map((r, idx) => (
                    <div
                      key={r}
                      className="bg-[#1B2943] border border-[#8294FF]/20 hover:border-[#687EFF]/55 rounded-xl px-3.5 py-2.5 flex items-start gap-2.5 transition-colors"
                    >
                      <span className="w-5 h-5 rounded-md bg-[#536BFF]/25 text-[#8294FF] font-mono text-[10px] font-bold flex items-center justify-center shrink-0 mt-0.5">
                        {idx + 1}
                      </span>
                      <span className="leading-relaxed text-[#F1F4FF]/90">{r}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Collapsible Prompt Template Viewer */}
            {activePrompt && (
              <div className="border border-[#8294FF]/20 rounded-2xl bg-[#111B32]/80 overflow-hidden">
                <button
                  type="button"
                  onClick={() => setPromptExpanded((v) => !v)}
                  className="w-full px-4 py-3.5 flex items-center justify-between text-left hover:bg-[#223351]/60 transition-colors"
                >
                  <div className="flex items-center gap-2 text-xs font-semibold text-[#F1F4FF]">
                    <FileCode2 className="w-4 h-4 text-[#8294FF]" />
                    <span>Active Prompt Templates ({activePrompt.title})</span>
                  </div>
                  <div className="flex items-center gap-2 text-xs text-[#8294FF]">
                    <span>{promptExpanded ? 'Hide templates' : 'Inspect templates'}</span>
                    <ChevronDown
                      className={`w-4 h-4 transition-transform duration-200 ${
                        promptExpanded ? 'rotate-180' : ''
                      }`}
                    />
                  </div>
                </button>

                {promptExpanded && (
                  <div className="p-4 border-t border-[#8294FF]/15 space-y-3">
                    <div className="flex flex-wrap items-center gap-2">
                      {(
                        [
                          { id: 'system', label: 'System Prompt' },
                          { id: 'user', label: 'User Prompt Template' },
                          { id: 'schema', label: 'Output Schema' },
                        ] as const
                      ).map((t) => (
                        <button
                          key={t.id}
                          type="button"
                          onClick={() => setPromptTab(t.id)}
                          className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold border transition-all ${
                            promptTab === t.id
                              ? 'bg-gradient-to-r from-[#536BFF] to-[#687EFF] text-[#F1F4FF] border-[#8294FF]'
                              : 'bg-[#1B2943] text-[#A8B4CD] border-[#8294FF]/20 hover:text-[#F1F4FF]'
                          }`}
                        >
                          {t.label}
                        </button>
                      ))}
                    </div>

                    <pre className="text-[11px] font-mono bg-[#0E172C] border border-[#8294FF]/20 rounded-xl p-4 whitespace-pre-wrap max-h-72 overflow-y-auto text-[#F1F4FF]/90 leading-relaxed">
                      {promptTab === 'system'
                        ? activePrompt.systemPrompt
                        : promptTab === 'user'
                        ? activePrompt.userPromptTemplate
                        : activePrompt.outputSchemaSummary}
                    </pre>
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </section>
    </div>
  );
}
