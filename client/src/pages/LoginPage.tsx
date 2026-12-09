import React, { useEffect, useState } from 'react';
import {
  Lock,
  Mail,
  ArrowRight,
  AlertCircle,
  Eye,
  EyeOff,
  ChevronDown,
  Tag,
  Sparkles,
  MapPin,
  Check,
  CheckCircle2,
  Store,
  TrendingUp,
  MessageSquare,
  Instagram,
  Smartphone,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const REMEMBER_EMAIL_KEY = 'promolocal_remembered_email';

const DEMO_ACCOUNTS = [
  {
    id: 'creator',
    role: 'Promotion Creator',
    email: 'creator@promolocal.in',
    pass: 'Creator@123',
  },
  {
    id: 'manager-mumbai',
    role: 'Branch Manager (Mumbai)',
    email: 'manager.mumbai@promolocal.in',
    pass: 'Manager@123',
  },
  {
    id: 'manager-pune',
    role: 'Branch Manager (Pune)',
    email: 'manager.pune@promolocal.in',
    pass: 'Manager@123',
  },
  {
    id: 'admin',
    role: 'Administrator',
    email: 'admin@promolocal.in',
    pass: 'Admin@123',
  },
];

const PARTICLES = [
  { top: '10%', left: '7%', size: 4, delay: '0s', duration: '8s' },
  { top: '24%', left: '21%', size: 2.5, delay: '1.1s', duration: '10s' },
  { top: '66%', left: '10%', size: 3.5, delay: '2s', duration: '9s' },
  { top: '84%', left: '33%', size: 2.5, delay: '0.5s', duration: '11s' },
  { top: '15%', left: '51%', size: 3, delay: '1.7s', duration: '9.5s' },
  { top: '42%', left: '46%', size: 2.5, delay: '2.5s', duration: '8.5s' },
  { top: '76%', left: '61%', size: 4, delay: '0.9s', duration: '10.5s' },
  { top: '12%', left: '84%', size: 3, delay: '1.4s', duration: '9s' },
  { top: '57%', left: '92%', size: 3, delay: '2.2s', duration: '11.5s' },
  { top: '87%', left: '82%', size: 2.5, delay: '0.3s', duration: '8.8s' },
  { top: '37%', left: '5%', size: 2.5, delay: '1.9s', duration: '9.2s' },
  { top: '50%', left: '73%', size: 2.5, delay: '0.8s', duration: '10.2s' },
  { top: '29%', left: '39%', size: 2, delay: '1.3s', duration: '12s' },
  { top: '71%', left: '47%', size: 3, delay: '2.7s', duration: '9.8s' },
];

export function LoginPage() {
  const { login } = useAuth();
  const [email, setEmail] = useState('creator@promolocal.in');
  const [password, setPassword] = useState('Creator@123');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [forgotOpen, setForgotOpen] = useState(false);
  const [demoMenuOpen, setDemoMenuOpen] = useState(false);
  const [selectedDemoRole, setSelectedDemoRole] = useState('Promotion Creator');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [formInteracting, setFormInteracting] = useState(false);
  const [parallax, setParallax] = useState({ x: 0, y: 0, px: 50, py: 50 });
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    const saved = localStorage.getItem(REMEMBER_EMAIL_KEY);
    if (saved) {
      setEmail(saved);
      const matched = DEMO_ACCOUNTS.find((a) => a.email === saved);
      if (matched) setSelectedDemoRole(matched.role);
    }

    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReducedMotion(mq.matches);
    const onChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (reducedMotion) return;
    const { innerWidth, innerHeight } = window;
    const x = (e.clientX / innerWidth - 0.5) * 2;
    const y = (e.clientY / innerHeight - 0.5) * 2;
    const px = Math.round((e.clientX / innerWidth) * 100);
    const py = Math.round((e.clientY / innerHeight) * 100);
    setParallax({ x, y, px, py });
  };

  const handleSelectDemo = (acc: (typeof DEMO_ACCOUNTS)[number]) => {
    setEmail(acc.email);
    setPassword(acc.pass);
    setSelectedDemoRole(acc.role);
    setDemoMenuOpen(false);
    setError('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      if (rememberMe) {
        localStorage.setItem(REMEMBER_EMAIL_KEY, email.trim());
      } else {
        localStorage.removeItem(REMEMBER_EMAIL_KEY);
      }
      await login(email, password);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to sign in. Please check your credentials.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      onMouseMove={handleMouseMove}
      className="min-h-screen bg-[#111B32] text-[#F1F4FF] relative overflow-hidden flex items-center justify-center px-4 py-10 sm:px-8 lg:px-12"
    >
      {/* Interactive Mouse-Following Radial Ambient Spotlight */}
      {!reducedMotion && (
        <div
          className="pointer-events-none absolute inset-0 transition-opacity duration-500"
          style={{
            background: `radial-gradient(620px circle at ${parallax.px}% ${parallax.py}%, rgba(83, 107, 255, 0.16), transparent 68%)`,
          }}
          aria-hidden="true"
        />
      )}

      {/* Layered Ambient Orbs with Subtle Parallax */}
      <div
        className="pointer-events-none absolute inset-0 transition-transform duration-300 ease-out"
        style={
          reducedMotion
            ? undefined
            : { transform: `translate3d(${parallax.x * -14}px, ${parallax.y * -14}px, 0)` }
        }
        aria-hidden="true"
      >
        <div className="animate-orb absolute -top-28 -left-20 w-[560px] h-[560px] rounded-full bg-[#536BFF]/22 blur-[145px]" />
        <div
          className="animate-orb absolute -bottom-32 right-[-6%] w-[560px] h-[560px] rounded-full bg-[#8294FF]/18 blur-[150px]"
          style={{ animationDelay: '-5s' }}
        />
        <div className="absolute top-1/2 left-[24%] -translate-y-1/2 w-[440px] h-[440px] rounded-full bg-[#687EFF]/14 blur-[125px]" />
      </div>

      {/* Architectural Grid Layer */}
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.075]"
        style={{
          backgroundImage:
            'linear-gradient(to right, #8294FF 1px, transparent 1px), linear-gradient(to bottom, #8294FF 1px, transparent 1px)',
          backgroundSize: '64px 64px',
          maskImage: 'radial-gradient(ellipse at 44% 50%, black 26%, transparent 80%)',
        }}
        aria-hidden="true"
      />

      {/* Slowly Drifting Glowing Micro-Particles */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
        {PARTICLES.map((p, idx) => (
          <span
            key={idx}
            className="login-particle absolute rounded-full bg-[#8294FF]"
            style={{
              top: p.top,
              left: p.left,
              width: `${p.size}px`,
              height: `${p.size}px`,
              animationDelay: p.delay,
              animationDuration: p.duration,
              boxShadow: '0 0 12px rgba(83, 107, 255, 0.9)',
            }}
          />
        ))}
      </div>

      {/* Animated Curved Connecting Light Trails & Orbital Rings */}
      <svg
        className="pointer-events-none absolute inset-0 w-full h-full opacity-95"
        viewBox="0 0 1440 900"
        preserveAspectRatio="xMidYMid slice"
        fill="none"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="loginTrailElectric" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#536BFF" stopOpacity="0" />
            <stop offset="50%" stopColor="#687EFF" stopOpacity="0.95" />
            <stop offset="100%" stopColor="#8294FF" stopOpacity="0" />
          </linearGradient>
          <linearGradient id="loginTrailSoft" x1="0%" y1="100%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#8294FF" stopOpacity="0" />
            <stop offset="50%" stopColor="#F1F4FF" stopOpacity="0.72" />
            <stop offset="100%" stopColor="#536BFF" stopOpacity="0" />
          </linearGradient>
        </defs>

        <path
          d="M 40 600 C 260 180, 620 175, 845 435 C 1010 625, 1230 625, 1410 330"
          stroke="#8294FF"
          strokeOpacity="0.14"
          strokeWidth="1.25"
        />
        <path
          d="M 70 300 C 300 690, 660 680, 895 405 C 1050 220, 1260 235, 1410 490"
          stroke="#536BFF"
          strokeOpacity="0.15"
          strokeWidth="1.25"
        />
        <ellipse
          cx="430"
          cy="475"
          rx="340"
          ry="178"
          transform="rotate(-11 430 475)"
          stroke="#687EFF"
          strokeOpacity="0.13"
          strokeWidth="1"
        />
        <ellipse
          cx="430"
          cy="475"
          rx="255"
          ry="126"
          transform="rotate(8 430 475)"
          stroke="#8294FF"
          strokeOpacity="0.09"
          strokeWidth="1"
          strokeDasharray="6 8"
        />

        <path
          d="M 40 600 C 260 180, 620 175, 845 435 C 1010 625, 1230 625, 1410 330"
          stroke="url(#loginTrailElectric)"
          strokeWidth="2.3"
          strokeLinecap="round"
          className="login-trail-path"
        />
        <path
          d="M 70 300 C 300 690, 660 680, 895 405 C 1050 220, 1260 235, 1410 490"
          stroke="url(#loginTrailSoft)"
          strokeWidth="1.9"
          strokeLinecap="round"
          className="login-trail-path-slow"
        />
      </svg>

      {/* Main Split Grid: Left Promotional Showcase + Right Creative Glass Panel */}
      <div className="relative z-10 w-full max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-8 items-center">
        {/* Left Promotional Illustration & Brand Showcase */}
        <div
          className="lg:col-span-7 hidden lg:flex flex-col justify-center space-y-7 pr-4 transition-transform duration-300 ease-out"
          style={
            reducedMotion
              ? undefined
              : { transform: `translate3d(${parallax.x * 12}px, ${parallax.y * 8}px, 0)` }
          }
        >
          {/* Concise Brand & Headline */}
          <div className="space-y-3 max-w-lg animate-fade-up">
            <div className="inline-flex items-center gap-2.5 px-3.5 py-1.5 rounded-full bg-[#1B2943]/85 border border-[#8294FF]/30 text-xs font-medium text-[#F1F4FF]/90 backdrop-blur-md shadow-[0_0_20px_rgba(83,107,255,0.2)]">
              <span className="w-2 h-2 rounded-full bg-[#536BFF] shadow-[0_0_10px_#536BFF] animate-pulse" />
              <span>PromoLocal AI</span>
              <span className="text-[#8294FF]/60">•</span>
              <span className="text-[#8294FF] text-[11px]">Offer-Safe Studio</span>
            </div>
            <h1 className="font-display text-3xl xl:text-[42px] font-bold tracking-tight text-[#F1F4FF] leading-[1.14]">
              Smarter Promotions.
              <br />
              <span className="bg-gradient-to-r from-[#8294FF] via-[#A4B3FF] to-[#536BFF] bg-clip-text text-transparent">
                Every Local Market.
              </span>
            </h1>
            <p className="text-sm text-[#A8B4CD] leading-relaxed">
              Create localized retail promotions while preserving approved commercial terms.
            </p>
          </div>

          {/* Enhanced 3D Promotional Retail & AI Stage */}
          <div className="login-stage-3d relative flex items-center justify-center w-full max-w-[540px] h-[365px]">
            {/* Ambient Stage Lighting */}
            <div className="absolute inset-x-12 bottom-5 h-20 rounded-full bg-[#536BFF]/32 blur-2xl" />

            {/* Pulsing Location Indicator 1 */}
            <div className="pointer-events-none absolute top-3 left-4 flex items-center gap-2 z-20">
              <div className="relative flex items-center justify-center">
                <span className="login-pin-ring absolute w-7 h-7 rounded-full bg-[#536BFF]/50" />
                <div className="w-6 h-6 rounded-full bg-[#192844] border border-[#536BFF] flex items-center justify-center shadow-[0_0_18px_rgba(83,107,255,0.75)]">
                  <MapPin className="w-3 h-3 text-[#F1F4FF]" />
                </div>
              </div>
              <span className="text-[11px] font-medium text-[#F1F4FF]/90 bg-[#192844]/90 backdrop-blur-md border border-[#8294FF]/30 px-2.5 py-0.5 rounded-lg shadow-sm">
                Andheri West
              </span>
            </div>

            {/* Pulsing Location Indicator 2 */}
            <div className="pointer-events-none absolute bottom-3 left-6 flex items-center gap-2 z-20">
              <div className="relative flex items-center justify-center">
                <span
                  className="login-pin-ring absolute w-7 h-7 rounded-full bg-[#8294FF]/45"
                  style={{ animationDelay: '1.1s' }}
                />
                <div className="w-6 h-6 rounded-full bg-[#192844] border border-[#8294FF] flex items-center justify-center shadow-[0_0_16px_rgba(130,148,255,0.6)]">
                  <MapPin className="w-3 h-3 text-[#F1F4FF]" />
                </div>
              </div>
              <span className="text-[11px] font-medium text-[#A8B4CD] bg-[#192844]/90 backdrop-blur-md border border-[#8294FF]/25 px-2.5 py-0.5 rounded-lg">
                Pune Kothrud
              </span>
            </div>

            {/* Back Stacked Depth Card (subtle glass shadow layer) */}
            <div
              className="absolute w-[350px] h-[215px] translate-x-5 translate-y-4 rotate-3 rounded-2xl bg-[#192844]/55 border border-[#8294FF]/20 backdrop-blur-md"
              aria-hidden="true"
            />

            {/* Central 3D Floating Promotional Studio Card */}
            <div className="login-storefront-3d relative w-[372px] rounded-2xl bg-gradient-to-br from-[#233557]/95 via-[#1C2C4A]/95 to-[#17243E]/95 border border-[#8294FF]/35 hover:border-[#8294FF]/70 shadow-[0_32px_70px_-12px_rgba(4,9,22,0.9),0_0_36px_-6px_rgba(83,107,255,0.34)] p-4 backdrop-blur-xl transition-colors duration-300">
              {/* Studio Card Header */}
              <div className="flex items-center justify-between pb-3 border-b border-[#8294FF]/15">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-[#536BFF]/35 to-[#8294FF]/20 border border-[#687EFF]/55 flex items-center justify-center shadow-[0_0_14px_rgba(83,107,255,0.35)]">
                    <Store className="w-4 h-4 text-[#F1F4FF]" />
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-[#F1F4FF]">Campaign Studio</p>
                    <p className="text-[10px] text-[#A8B4CD]">Branch Offer • Locked Terms</p>
                  </div>
                </div>
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md text-[10px] font-semibold bg-[#143835] text-[#34D399] border border-[#34D399]/35">
                  <CheckCircle2 className="w-3 h-3" />
                  12/12 Passed
                </span>
              </div>

              {/* Offer Highlight + Activity Sparkline */}
              <div className="mt-3 grid grid-cols-5 gap-3">
                <div className="col-span-3 bg-[#111B32]/85 rounded-xl p-3 border border-[#8294FF]/20 space-y-2">
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-[11px] font-medium text-[#A8B4CD] truncate">
                      Winter Appliances
                    </span>
                    <span className="px-1.5 py-0.5 rounded bg-gradient-to-r from-[#536BFF] to-[#687EFF] text-white text-[10px] font-bold shrink-0">
                      25% OFF
                    </span>
                  </div>
                  <div className="flex items-baseline gap-2">
                    <span className="font-display text-lg font-bold text-[#F1F4FF]">₹3,000</span>
                    <span className="text-[11px] line-through text-[#A8B4CD]/70">₹4,000</span>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-[#223351] overflow-hidden">
                    <div className="h-full w-4/5 rounded-full bg-gradient-to-r from-[#536BFF] to-[#34D399]" />
                  </div>
                </div>

                <div className="col-span-2 bg-[#111B32]/85 rounded-xl p-3 border border-[#8294FF]/20 flex flex-col justify-between">
                  <div className="flex items-center justify-between text-[10px] text-[#A8B4CD]">
                    <span>Reach</span>
                    <TrendingUp className="w-3 h-3 text-[#8294FF]" />
                  </div>
                  <svg className="w-full h-11 mt-1" viewBox="0 0 100 42" fill="none">
                    <defs>
                      <linearGradient id="sparkArea" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#536BFF" stopOpacity="0.45" />
                        <stop offset="100%" stopColor="#536BFF" stopOpacity="0" />
                      </linearGradient>
                    </defs>
                    <path
                      d="M4 36 C 22 32, 32 18, 48 22 C 64 26, 74 9, 96 7 L 96 40 L 4 40 Z"
                      fill="url(#sparkArea)"
                    />
                    <path
                      d="M4 36 C 22 32, 32 18, 48 22 C 64 26, 74 9, 96 7"
                      stroke="#687EFF"
                      strokeWidth="2.4"
                      strokeLinecap="round"
                    />
                    <circle cx="96" cy="7" r="3.2" fill="#8294FF" />
                  </svg>
                </div>
              </div>

              {/* Localized Message Strip */}
              <div className="mt-3 rounded-xl bg-[#111B32]/75 border border-[#8294FF]/20 px-3 py-2 flex items-center justify-between text-[11px]">
                <span className="text-[#F1F4FF]/95 truncate">
                  "विशेष बचत प्रस्ताव — ₹3,000 (25% छूट)"
                </span>
                <span className="inline-flex items-center gap-1 text-[10px] text-[#34D399] font-semibold shrink-0 ml-2">
                  <MessageSquare className="w-3 h-3" />
                  WhatsApp
                </span>
              </div>
            </div>

            {/* Orbiting Card 1: Floating Discount Tag */}
            <div className="login-orbit-a absolute -top-2 right-3 bg-[#223351]/90 backdrop-blur-xl border border-[#687EFF]/45 hover:border-[#8294FF] rounded-2xl px-4 py-2.5 shadow-elevated hover:scale-105 hover:-rotate-2 transition-all duration-300 cursor-default z-20">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-[#536BFF] to-[#687EFF] flex items-center justify-center shadow-[0_0_16px_rgba(83,107,255,0.6)]">
                  <Tag className="w-4 h-4 text-[#F1F4FF]" />
                </div>
                <div>
                  <p className="text-xs font-bold text-[#F1F4FF] leading-none">20% – 25% OFF</p>
                  <p className="text-[10px] text-[#A8B4CD] mt-1">Discount Guardrail</p>
                </div>
              </div>
            </div>

            {/* Orbiting Card 2: Multi-Language AI Drafts */}
            <div className="login-orbit-b absolute bottom-14 -left-4 bg-[#223351]/90 backdrop-blur-xl border border-[#8294FF]/40 hover:border-[#8294FF] rounded-2xl px-4 py-2.5 shadow-elevated hover:scale-105 hover:rotate-2 transition-all duration-300 cursor-default z-20">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-[#8294FF]/20 border border-[#8294FF]/50 flex items-center justify-center">
                  <Sparkles className="w-4 h-4 text-[#8294FF]" />
                </div>
                <div>
                  <p className="text-xs font-semibold text-[#F1F4FF] leading-none">
                    English • हिंदी • मराठी
                  </p>
                  <p className="text-[10px] text-[#A8B4CD] mt-1">AI Localized Copy</p>
                </div>
              </div>
            </div>

            {/* Orbiting Card 3: Omnichannel Retail Sync */}
            <div className="login-orbit-c absolute -bottom-1 right-6 bg-[#223351]/90 backdrop-blur-xl border border-[#8294FF]/35 hover:border-[#687EFF] rounded-2xl px-3.5 py-2 shadow-elevated hover:scale-105 transition-all duration-300 cursor-default z-20">
              <div className="flex items-center gap-2.5 text-[11px]">
                <div className="flex items-center -space-x-1">
                  <span className="w-6 h-6 rounded-full bg-[#143835] border border-[#34D399]/50 flex items-center justify-center">
                    <MessageSquare className="w-3 h-3 text-[#34D399]" />
                  </span>
                  <span className="w-6 h-6 rounded-full bg-[#22335A] border border-[#8294FF]/50 flex items-center justify-center">
                    <Instagram className="w-3 h-3 text-[#8294FF]" />
                  </span>
                  <span className="w-6 h-6 rounded-full bg-[#192844] border border-[#536BFF]/50 flex items-center justify-center">
                    <Smartphone className="w-3 h-3 text-[#F1F4FF]" />
                  </span>
                </div>
                <span className="font-medium text-[#F1F4FF]">Omnichannel Ready</span>
              </div>
            </div>
          </div>
        </div>

        {/* Right Creative Glassmorphism Login Card */}
        <div className="lg:col-span-5 flex justify-center lg:justify-end">
          <div
            className="w-full max-w-[460px] animate-login-panel relative group/panel"
            onFocus={() => setFormInteracting(true)}
            onBlur={(e) => {
              if (!e.currentTarget.contains(e.relatedTarget as Node)) {
                setFormInteracting(false);
              }
            }}
          >
            {/* Dynamic Outer Focus / Hover Aura */}
            <div
              className={`pointer-events-none absolute -inset-[1px] rounded-2xl bg-gradient-to-br from-[#536BFF]/55 via-[#8294FF]/30 to-[#536BFF]/45 blur-md transition-opacity duration-500 ${
                formInteracting
                  ? 'opacity-90'
                  : 'opacity-25 group-hover/panel:opacity-55'
              }`}
              aria-hidden="true"
            />

            <div className="relative rounded-2xl bg-gradient-to-b from-[#1D2D4C]/88 via-[#192743]/88 to-[#15213A]/92 backdrop-blur-2xl border border-[#8294FF]/30 group-hover/panel:border-[#8294FF]/55 p-8 sm:p-10 shadow-[0_30px_80px_-14px_rgba(3,8,20,0.92),inset_0_1px_0_rgba(241,244,255,0.12)] transition-all duration-300">
              {/* Top Specular Edge Highlight */}
              <div
                className="pointer-events-none absolute inset-x-10 top-0 h-[1px] bg-gradient-to-r from-transparent via-[#8294FF]/70 to-transparent"
                aria-hidden="true"
              />

              {/* Brand */}
              <div className="flex items-center justify-between gap-3 mb-7 animate-fade-up">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#1B2B4B] to-[#111B32] border border-[#536BFF]/60 flex items-center justify-center shadow-[0_0_24px_rgba(83,107,255,0.4)] transition-transform duration-300 group-hover/panel:scale-105">
                    <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                      <path d="M4 9.5L6.2 5H17.8L20 9.5H4Z" fill="#536BFF" />
                      <path
                        d="M5.5 9.5V18.5C5.5 19.3284 6.17157 20 7 20H17C17.8284 20 18.5 19.3284 18.5 18.5V9.5"
                        stroke="#F1F4FF"
                        strokeWidth="1.6"
                      />
                      <rect
                        x="9.5"
                        y="13"
                        width="5"
                        height="7"
                        rx="1"
                        fill="#8294FF"
                        fillOpacity="0.4"
                        stroke="#8294FF"
                        strokeWidth="1.3"
                      />
                    </svg>
                  </div>
                  <span className="font-display text-lg font-bold tracking-tight text-[#F1F4FF]">
                    PromoLocal AI
                  </span>
                </div>
                <span className="px-2.5 py-1 rounded-full bg-[#111B32]/80 border border-[#8294FF]/25 text-[10px] font-medium text-[#8294FF]">
                  Retail Studio
                </span>
              </div>

              {/* Heading */}
              <div className="mb-6 animate-delay-1">
                <h2 className="font-display text-2xl font-bold tracking-tight text-[#F1F4FF]">
                  Welcome Back
                </h2>
                <p className="text-sm text-[#A8B4CD] mt-1">
                  Sign in to continue to your workspace.
                </p>
              </div>

              {error && (
                <div className="mb-5 p-3 rounded-xl bg-[#3A212C]/90 border border-[#F87171]/40 flex items-start gap-2.5 text-xs text-[#F1F4FF] animate-fade-up">
                  <AlertCircle className="w-4 h-4 text-[#F87171] shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-4 animate-delay-2">
                {/* Work Email */}
                <div>
                  <label className="block text-xs font-medium text-[#A8B4CD] mb-1.5">
                    Work Email
                  </label>
                  <div className="relative group/input">
                    <Mail className="w-4 h-4 text-[#A8B4CD]/75 group-hover/input:text-[#8294FF] group-focus-within/input:text-[#536BFF] absolute left-3.5 top-1/2 -translate-y-1/2 transition-colors duration-200" />
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="w-full pl-10 pr-4 py-2.5 text-sm bg-[#101A31]/80 hover:bg-[#101A31] border border-[#8294FF]/20 hover:border-[#687EFF]/45 rounded-xl text-[#F1F4FF] placeholder:text-[#A8B4CD]/40 focus:bg-[#0D162B] focus:outline-none focus:border-[#536BFF] focus:ring-2 focus:ring-[#536BFF]/30 focus:shadow-[0_0_22px_-4px_rgba(83,107,255,0.45)] transition-all duration-200"
                      placeholder="name@company.com"
                    />
                  </div>
                </div>

                {/* Password */}
                <div>
                  <label className="block text-xs font-medium text-[#A8B4CD] mb-1.5">
                    Password
                  </label>
                  <div className="relative group/input">
                    <Lock className="w-4 h-4 text-[#A8B4CD]/75 group-hover/input:text-[#8294FF] group-focus-within/input:text-[#536BFF] absolute left-3.5 top-1/2 -translate-y-1/2 transition-colors duration-200" />
                    <input
                      type={showPassword ? 'text' : 'password'}
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="w-full pl-10 pr-11 py-2.5 text-sm bg-[#101A31]/80 hover:bg-[#101A31] border border-[#8294FF]/20 hover:border-[#687EFF]/45 rounded-xl text-[#F1F4FF] placeholder:text-[#A8B4CD]/40 focus:bg-[#0D162B] focus:outline-none focus:border-[#536BFF] focus:ring-2 focus:ring-[#536BFF]/30 focus:shadow-[0_0_22px_-4px_rgba(83,107,255,0.45)] transition-all duration-200"
                      placeholder="Enter your password"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((s) => !s)}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 rounded-lg text-[#A8B4CD]/80 hover:text-[#F1F4FF] hover:bg-[#536BFF]/20 active:scale-95 transition-all duration-200"
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                {/* Remember Me & Forgot Password */}
                <div className="flex items-center justify-between pt-0.5">
                  <label className="inline-flex items-center gap-2 text-xs text-[#A8B4CD] hover:text-[#F1F4FF] cursor-pointer select-none transition-colors">
                    <input
                      type="checkbox"
                      checked={rememberMe}
                      onChange={(e) => setRememberMe(e.target.checked)}
                      className="w-3.5 h-3.5 rounded border-[#8294FF]/35 bg-[#111B32] accent-[#536BFF]"
                    />
                    Remember Me
                  </label>
                  <button
                    type="button"
                    onClick={() => setForgotOpen((f) => !f)}
                    className="text-xs font-medium text-[#8294FF] hover:text-[#F1F4FF] transition-colors"
                  >
                    Forgot Password?
                  </button>
                </div>

                {forgotOpen && (
                  <div className="p-3 rounded-xl bg-[#101A31]/85 border border-[#8294FF]/25 text-[11px] text-[#A8B4CD] animate-fade-up">
                    Contact your workspace administrator to reset your password, or select a role
                    from Demo Access below.
                  </div>
                )}

                {/* Gradient Sign In Button with Shine Sweep & Outer Glow */}
                <button
                  type="submit"
                  disabled={submitting}
                  className="btn-shine-wrap group w-full py-3.5 px-4 rounded-xl bg-gradient-to-r from-[#4C63FF] via-[#5870FF] to-[#7B8FFF] hover:from-[#5B73FF] hover:via-[#6B82FF] hover:to-[#91A3FF] text-[#F1F4FF] text-sm font-semibold flex items-center justify-center gap-2 shadow-[0_12px_30px_-6px_rgba(83,107,255,0.7)] hover:shadow-[0_0_34px_rgba(104,126,255,0.75)] transition-all duration-200 hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.98] disabled:opacity-60 disabled:pointer-events-none"
                >
                  {submitting ? (
                    <>
                      <span className="w-4 h-4 rounded-full border-2 border-[#F1F4FF] border-t-transparent animate-spin" />
                      <span>Signing In...</span>
                    </>
                  ) : (
                    <>
                      <span>Sign In</span>
                      <ArrowRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-1" />
                    </>
                  )}
                </button>
              </form>

              {/* Demo Access Dropdown */}
              <div className="mt-6 pt-5 border-t border-[#8294FF]/15 relative animate-delay-3">
                <label className="block text-[11px] font-medium text-[#A8B4CD] mb-2">
                  Demo Access
                </label>
                <button
                  type="button"
                  onClick={() => setDemoMenuOpen((o) => !o)}
                  aria-expanded={demoMenuOpen}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#101A31]/75 hover:bg-[#101A31] border border-[#8294FF]/20 hover:border-[#687EFF]/60 text-left text-xs text-[#F1F4FF] flex items-center justify-between transition-all duration-200"
                >
                  <span className="flex items-center gap-2 truncate font-medium">
                    <span className="w-2 h-2 rounded-full bg-[#34D399] shadow-[0_0_8px_#34D399]" />
                    <span className="truncate">{selectedDemoRole}</span>
                  </span>
                  <ChevronDown
                    className={`w-4 h-4 text-[#A8B4CD] transition-transform duration-200 ${
                      demoMenuOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>

                {demoMenuOpen && (
                  <div className="mt-2 rounded-xl bg-[#192844]/95 backdrop-blur-xl border border-[#8294FF]/30 shadow-elevated overflow-hidden divide-y divide-[#8294FF]/10 animate-fade-up">
                    {DEMO_ACCOUNTS.map((acc) => {
                      const active = email === acc.email;
                      return (
                        <button
                          key={acc.id}
                          type="button"
                          onClick={() => handleSelectDemo(acc)}
                          className={`w-full px-3.5 py-2.5 text-left flex items-center justify-between gap-2 transition-colors ${
                            active
                              ? 'bg-[#536BFF]/25 text-[#F1F4FF]'
                              : 'text-[#A8B4CD] hover:bg-[#536BFF]/14 hover:text-[#F1F4FF]'
                          }`}
                        >
                          <div className="min-w-0">
                            <p className="text-xs font-semibold truncate">{acc.role}</p>
                            <p className="text-[11px] text-[#A8B4CD]/75 truncate">{acc.email}</p>
                          </div>
                          {active && <Check className="w-3.5 h-3.5 text-[#8294FF] shrink-0" />}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
