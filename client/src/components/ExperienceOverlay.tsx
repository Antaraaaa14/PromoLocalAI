import { Link } from 'react-router-dom';
import {
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Sparkles,
  X,
  ArrowRight,
  Info,
} from 'lucide-react';
import { useExperience, NotificationTone } from '../context/ExperienceContext';

function toneClasses(tone: NotificationTone) {
  switch (tone) {
    case 'success':
      return {
        border: 'border-[#34D399]/35',
        accent: 'bg-[#34D399]',
        iconBg: 'bg-[#143835] text-[#34D399]',
      };
    case 'warning':
      return {
        border: 'border-[#FBBF24]/35',
        accent: 'bg-[#FBBF24]',
        iconBg: 'bg-[#352B1D] text-[#FBBF24]',
      };
    case 'error':
      return {
        border: 'border-[#F87171]/35',
        accent: 'bg-[#F87171]',
        iconBg: 'bg-[#3A212C] text-[#F87171]',
      };
    default:
      return {
        border: 'border-[#8294FF]/35',
        accent: 'bg-[#536BFF]',
        iconBg: 'bg-[#22335A] text-[#8294FF]',
      };
  }
}

function ToneIcon({ tone }: { tone: NotificationTone }) {
  switch (tone) {
    case 'success':
      return <CheckCircle2 className="w-4 h-4" />;
    case 'warning':
      return <AlertTriangle className="w-4 h-4" />;
    case 'error':
      return <XCircle className="w-4 h-4" />;
    default:
      return <Info className="w-4 h-4" />;
  }
}

export function ExperienceOverlay() {
  const { toasts, dismissToast, celebration, clearCelebration } = useExperience();

  return (
    <>
      {/* Tasteful Workflow Milestone Celebration Pill (Top-Center, Non-Blocking) */}
      {celebration && (
        <div
          key={celebration.id}
          className="pointer-events-none fixed top-20 left-1/2 -translate-x-1/2 z-50 px-4 w-full max-w-md flex justify-center"
        >
          <div
            className={`pointer-events-auto celebration-pop relative overflow-hidden rounded-2xl bg-[#192844]/95 backdrop-blur-xl border ${
              toneClasses(celebration.tone).border
            } shadow-[0_18px_42px_-10px_rgba(4,9,22,0.85),0_0_26px_rgba(83,107,255,0.28)] px-4 py-3 flex items-center gap-3 w-full`}
          >
            <div
              className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                toneClasses(celebration.tone).iconBg
              }`}
            >
              {celebration.event === 'generated' || celebration.event === 'published' ? (
                <Sparkles className="w-4 h-4 animate-pulse" />
              ) : (
                <ToneIcon tone={celebration.tone} />
              )}
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold text-[#F1F4FF] truncate">{celebration.title}</p>
              <p className="text-[11px] text-[#A8B4CD] truncate">{celebration.subtitle}</p>
            </div>
            <button
              type="button"
              onClick={clearCelebration}
              className="p-1 rounded-lg text-[#A8B4CD] hover:text-[#F1F4FF] hover:bg-[#223351] transition-colors shrink-0"
              aria-label="Dismiss milestone"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Interactive Smart Notification Toasts (Bottom-Right) */}
      {toasts.length > 0 && (
        <div className="pointer-events-none fixed bottom-5 right-5 z-40 flex flex-col gap-2.5 w-[340px] max-w-[calc(100vw-2.5rem)]">
          {toasts.map((toast) => {
            const styles = toneClasses(toast.tone);
            return (
              <div
                key={toast.id}
                className={`pointer-events-auto toast-slide-in relative overflow-hidden rounded-xl bg-[#192844]/95 backdrop-blur-xl border ${styles.border} shadow-elevated p-3.5 flex items-start gap-3`}
              >
                <span className={`absolute left-0 top-0 bottom-0 w-1 ${styles.accent}`} />
                <div
                  className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 mt-0.5 ${styles.iconBg}`}
                >
                  <ToneIcon tone={toast.tone} />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-semibold text-[#F1F4FF] leading-snug">
                    {toast.title}
                  </p>
                  <p className="text-[11px] text-[#A8B4CD] mt-0.5 leading-snug">
                    {toast.message}
                  </p>
                  {toast.linkTo && (
                    <Link
                      to={toast.linkTo}
                      onClick={() => dismissToast(toast.id)}
                      className="inline-flex items-center gap-1 text-[11px] font-medium text-[#8294FF] hover:text-[#F1F4FF] mt-1.5 transition-colors"
                    >
                      <span>Open</span>
                      <ArrowRight className="w-3 h-3" />
                    </Link>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => dismissToast(toast.id)}
                  className="p-1 rounded-md text-[#A8B4CD] hover:text-[#F1F4FF] hover:bg-[#223351] transition-colors shrink-0"
                  aria-label="Dismiss notification"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            );
          })}
        </div>
      )}
    </>
  );
}
