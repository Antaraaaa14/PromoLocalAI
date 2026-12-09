import {
  Instagram,
  Smartphone,
  Mail,
  CheckCheck,
  Heart,
  MessageCircle,
  Share2,
  Bookmark,
  MapPin,
  Clock,
  Tag,
  ShieldCheck,
} from 'lucide-react';
import { MarketingChannel, SupportedLanguage } from '../types';

interface ChannelAdPreviewProps {
  channel: MarketingChannel;
  language: SupportedLanguage;
  branchName: string;
  branchCity: string;
  branchAddress?: string;
  storeTimings?: string;
  offerName: string;
  offerId: string;
  originalPrice: number;
  promotionalPrice: number;
  discountPercentage: number;
  expirationDate: string;
  stockConditions?: string;
  title: string;
  message: string;
  isLiveDraft?: boolean;
  campaignId?: string;
}

export function ChannelAdPreview({
  channel,
  language,
  branchName,
  branchCity,
  branchAddress,
  storeTimings,
  offerName,
  offerId,
  originalPrice,
  promotionalPrice,
  discountPercentage,
  expirationDate,
  stockConditions,
  title,
  message,
  isLiveDraft = false,
  campaignId,
}: ChannelAdPreviewProps) {
  const validUntil = expirationDate ? expirationDate.slice(0, 10) : '';
  const storeHandle = `vervemart.${branchCity.toLowerCase().replace(/\s+/g, '')}`;

  if (channel === 'WhatsApp') {
    return (
      <div className="rounded-2xl overflow-hidden border border-[#34D399]/30 bg-[#0D172B] shadow-elevated">
        {/* WhatsApp Top Bar */}
        <div className="bg-[#14233F] px-4 py-3 border-b border-[#8294FF]/15 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-full bg-gradient-to-br from-[#34D399] to-[#059669] text-[#0E172C] font-bold text-xs flex items-center justify-center shrink-0">
              VM
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="text-xs font-semibold text-[#F1F4FF] truncate">{branchName}</span>
                <ShieldCheck className="w-3.5 h-3.5 text-[#34D399] shrink-0" />
              </div>
              <p className="text-[10px] text-[#34D399]">WhatsApp Business • {language}</p>
            </div>
          </div>
          <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-[#1B2943] text-[#A8B4CD] border border-[#8294FF]/20">
            {isLiveDraft ? 'LIVE PREVIEW' : campaignId || offerId}
          </span>
        </div>

        {/* WhatsApp Chat Canvas */}
        <div
          className="p-4 sm:p-5 space-y-3"
          style={{
            backgroundImage:
              'radial-gradient(rgba(83, 107, 255, 0.08) 1px, transparent 1px)',
            backgroundSize: '18px 18px',
          }}
        >
          <div className="max-w-lg rounded-2xl rounded-tl-sm bg-[#1B2943] border border-[#8294FF]/25 overflow-hidden shadow-card">
            {/* Hero Promo Banner inside WhatsApp card */}
            <div className="bg-gradient-to-r from-[#536BFF]/25 via-[#223351] to-[#34D399]/15 px-4 py-3 border-b border-[#8294FF]/20 flex items-center justify-between gap-2">
              <div className="min-w-0">
                <span className="text-[10px] font-semibold uppercase tracking-wider text-[#8294FF]">
                  {offerId} • {branchCity}
                </span>
                <h4 className="text-sm font-bold text-[#F1F4FF] truncate">{title || offerName}</h4>
              </div>
              <span className="px-2.5 py-1 rounded-lg bg-[#536BFF] text-white text-xs font-bold shrink-0 shadow-glow">
                {discountPercentage}% OFF
              </span>
            </div>

            <div className="p-4 space-y-3">
              <p className="text-xs sm:text-sm text-[#F1F4FF]/95 whitespace-pre-wrap leading-relaxed">
                {message}
              </p>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-2.5 border-t border-[#8294FF]/15 text-[11px]">
                <span className="font-semibold text-[#34D399]">
                  Promo ₹{promotionalPrice}{' '}
                  <span className="line-through text-[#A8B4CD] font-normal ml-1">
                    ₹{originalPrice}
                  </span>
                </span>
                <span className="text-[#A8B4CD]">Valid till {validUntil}</span>
              </div>

              <div className="flex items-center justify-end gap-1 text-[10px] text-[#8294FF]">
                <span>10:30 AM</span>
                <CheckCheck className="w-3.5 h-3.5 text-[#34D399]" />
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (channel === 'Instagram') {
    return (
      <div className="rounded-2xl overflow-hidden border border-[#8294FF]/30 bg-[#0D172B] shadow-elevated">
        {/* Post Header */}
        <div className="px-4 py-3 bg-[#14233F] border-b border-[#8294FF]/15 flex items-center justify-between">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-full p-0.5 bg-gradient-to-tr from-[#536BFF] via-[#8294FF] to-[#34D399] shrink-0">
              <div className="w-full h-full rounded-full bg-[#111B32] flex items-center justify-center">
                <Instagram className="w-3.5 h-3.5 text-[#8294FF]" />
              </div>
            </div>
            <div className="min-w-0">
              <p className="text-xs font-semibold text-[#F1F4FF] truncate">{storeHandle}</p>
              <p className="text-[10px] text-[#A8B4CD] flex items-center gap-1 truncate">
                <MapPin className="w-2.5 h-2.5 text-[#8294FF]" />
                {branchName}
              </p>
            </div>
          </div>
          <span className="text-[10px] font-medium px-2 py-0.5 rounded-full bg-[#22335A] text-[#8294FF] border border-[#536BFF]/40">
            {language} Post
          </span>
        </div>

        {/* Visual Ad Tile */}
        <div className="relative overflow-hidden bg-gradient-to-br from-[#192844] via-[#1B2943] to-[#273B66] p-5 border-b border-[#8294FF]/20">
          <div className="pointer-events-none absolute -top-10 -right-10 w-36 h-36 rounded-full bg-[#536BFF]/30 blur-2xl" />
          <div className="relative z-10 flex flex-wrap items-center justify-between gap-4">
            <div className="space-y-1.5 max-w-sm">
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#536BFF]/25 border border-[#8294FF]/40 text-[10px] font-semibold text-[#8294FF]">
                <Tag className="w-3 h-3" />
                {offerId} • EXCLUSIVE IN-STORE
              </span>
              <h4 className="font-display text-lg font-bold text-[#F1F4FF] leading-snug">
                {title || offerName}
              </h4>
              <p className="text-xs text-[#A8B4CD] flex items-center gap-1.5">
                <Clock className="w-3 h-3 text-[#8294FF]" />
                Valid until {validUntil} {storeTimings ? `• ${storeTimings}` : ''}
              </p>
            </div>
            <div className="rounded-2xl bg-[#111B32]/85 border border-[#8294FF]/40 px-4 py-3 text-center shadow-glow">
              <span className="block text-[10px] uppercase tracking-wider text-[#8294FF] font-semibold">
                Save {discountPercentage}%
              </span>
              <span className="font-display text-2xl font-bold text-[#F1F4FF]">
                ₹{promotionalPrice}
              </span>
              <span className="block text-[11px] line-through text-[#A8B4CD]">
                MRP ₹{originalPrice}
              </span>
            </div>
          </div>
        </div>

        {/* Post Action Strip + Caption */}
        <div className="p-4 space-y-2.5 bg-[#111B32]">
          <div className="flex items-center justify-between text-[#A8B4CD]">
            <div className="flex items-center gap-3.5">
              <Heart className="w-4 h-4 text-[#F87171]" />
              <MessageCircle className="w-4 h-4 hover:text-[#F1F4FF]" />
              <Share2 className="w-4 h-4 hover:text-[#F1F4FF]" />
            </div>
            <Bookmark className="w-4 h-4 hover:text-[#F1F4FF]" />
          </div>
          <div className="text-xs text-[#F1F4FF]/90 leading-relaxed whitespace-pre-wrap">
            <span className="font-semibold text-[#F1F4FF] mr-1.5">{storeHandle}</span>
            {message}
          </div>
          {isLiveDraft && (
            <p className="text-[10px] text-[#8294FF]">
              Live visual mockup • Click Generate Promotion to finalize compliant copy
            </p>
          )}
        </div>
      </div>
    );
  }

  if (channel === 'SMS') {
    const charCount = message.length;
    return (
      <div className="rounded-2xl overflow-hidden border border-[#8294FF]/25 bg-[#0D172B] shadow-elevated">
        <div className="px-4 py-3 bg-[#14233F] border-b border-[#8294FF]/15 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-[#536BFF]/20 border border-[#536BFF]/40 flex items-center justify-center">
              <Smartphone className="w-3.5 h-3.5 text-[#8294FF]" />
            </div>
            <div>
              <p className="text-xs font-semibold text-[#F1F4FF]">VM-RETAIL • SMS Alert</p>
              <p className="text-[10px] text-[#A8B4CD]">
                {branchName} • {language}
              </p>
            </div>
          </div>
          <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-[#1B2943] text-[#8294FF] border border-[#8294FF]/20">
            {charCount} chars
          </span>
        </div>

        <div className="p-4 sm:p-5 space-y-3">
          <div className="max-w-md rounded-2xl rounded-bl-sm bg-[#223351] border border-[#8294FF]/25 p-4 shadow-card">
            <p className="text-[11px] font-semibold text-[#8294FF] mb-1.5">
              {title || offerName} ({discountPercentage}% OFF)
            </p>
            <p className="text-xs sm:text-sm text-[#F1F4FF] whitespace-pre-wrap leading-relaxed">
              {message}
            </p>
          </div>
          <div className="flex items-center justify-between text-[10px] text-[#A8B4CD]">
            <span>ID: {campaignId || offerId}</span>
            <span>
              ₹{originalPrice} → ₹{promotionalPrice} • Ends {validUntil}
            </span>
          </div>
        </div>
      </div>
    );
  }

  // Email format
  return (
    <div className="rounded-2xl overflow-hidden border border-[#8294FF]/25 bg-[#0D172B] shadow-elevated">
      {/* Email Client Header */}
      <div className="px-4 py-3 bg-[#14233F] border-b border-[#8294FF]/15 space-y-1">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs text-[#F1F4FF] font-semibold truncate">
            <Mail className="w-3.5 h-3.5 text-[#8294FF] shrink-0" />
            <span className="truncate">{title || offerName}</span>
          </div>
          <span className="text-[10px] font-mono text-[#8294FF] shrink-0">
            {language} • Email
          </span>
        </div>
        <p className="text-[11px] text-[#A8B4CD] truncate">
          From: {branchName} &lt;offers@vervemart.local&gt;
        </p>
      </div>

      {/* Email Body */}
      <div className="p-4 sm:p-5 space-y-4">
        <div className="rounded-xl bg-gradient-to-r from-[#536BFF]/25 to-[#223351] border border-[#8294FF]/30 p-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-wider text-[#8294FF]">
              {offerId} • {branchCity} Store Exclusive
            </p>
            <p className="font-display text-base font-bold text-[#F1F4FF] mt-0.5">{offerName}</p>
          </div>
          <div className="text-right">
            <span className="inline-block px-2.5 py-0.5 rounded-md bg-[#536BFF] text-white text-xs font-bold">
              {discountPercentage}% OFF
            </span>
            <p className="text-xs text-[#F1F4FF] font-semibold mt-1">
              ₹{promotionalPrice}{' '}
              <span className="line-through text-[#A8B4CD] font-normal">₹{originalPrice}</span>
            </p>
          </div>
        </div>

        <div className="rounded-xl bg-[#1B2943] border border-[#8294FF]/20 p-4 text-xs sm:text-sm text-[#F1F4FF]/95 whitespace-pre-wrap leading-relaxed">
          {message}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#A8B4CD] pt-1 border-t border-[#8294FF]/15">
          <span>{branchAddress || branchName}</span>
          <span>
            {stockConditions ? `${stockConditions} • ` : ''}Ends {validUntil}
          </span>
        </div>
      </div>
    </div>
  );
}
