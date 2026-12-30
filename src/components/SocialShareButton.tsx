import React, { useState } from 'react';
import {
  Check,
  Copy,
  Mail,
  MessageCircle,
  Send,
  Share2,
  Smartphone,
  X,
} from 'lucide-react';
import { Language } from '../types';

export interface SocialShareButtonProps {
  lang: Language;
  title: string;
  text?: string;
  url?: string;
  variant?: 'button' | 'compact' | 'inline';
  tone?: 'light' | 'dark';
  label?: string;
}

interface ShareChannel {
  id: string;
  label: string;
  href: string;
  bgClass: string;
  icon: React.ReactNode;
}

function buildShareUrl(explicitUrl?: string): string {
  if (explicitUrl) return explicitUrl;
  if (typeof window !== 'undefined') return window.location.href;
  return '';
}

export const SocialShareButton: React.FC<SocialShareButtonProps> = ({
  lang,
  title,
  text,
  url,
  variant = 'button',
  tone = 'light',
  label,
}) => {
  const isOm = lang === 'om';
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [copiedText, setCopiedText] = useState(false);

  const shareUrl = buildShareUrl(url);
  const fullMessage = [title, text].filter(Boolean).join('\n\n');
  const combinedWithUrl = shareUrl ? `${fullMessage}\n\n${shareUrl}` : fullMessage;

  const encodedUrl = encodeURIComponent(shareUrl);
  const encodedTitle = encodeURIComponent(title);
  const encodedMsg = encodeURIComponent(fullMessage);
  const encodedCombined = encodeURIComponent(combinedWithUrl);

  const canNativeShare =
    typeof navigator !== 'undefined' && typeof navigator.share === 'function';

  const channels: ShareChannel[] = [
    {
      id: 'facebook',
      label: 'Facebook',
      href: `https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}&quote=${encodedMsg}`,
      bgClass: 'bg-[#1877F2] text-white hover:bg-[#1465D0]',
      icon: (
        <svg viewBox="0 0 24 24" className="w-4 h-4 fill-current" aria-hidden="true">
          <path d="M13.5 22v-8.2h2.75l.41-3.2H13.5V8.56c0-.93.26-1.56 1.59-1.56h1.7V4.14c-.3-.04-1.31-.14-2.49-.14-2.46 0-4.14 1.5-4.14 4.26v2.34H7.4v3.2h2.76V22h3.34z" />
        </svg>
      ),
    },
    {
      id: 'whatsapp',
      label: 'WhatsApp',
      href: `https://api.whatsapp.com/send?text=${encodedCombined}`,
      bgClass: 'bg-[#16A34A] text-white hover:bg-[#15803D]',
      icon: <MessageCircle className="w-4 h-4" />,
    },
    {
      id: 'telegram',
      label: 'Telegram',
      href: `https://t.me/share/url?url=${encodedUrl}&text=${encodedMsg}`,
      bgClass: 'bg-[#229ED9] text-white hover:bg-[#1A8AC0]',
      icon: <Send className="w-4 h-4" />,
    },
    {
      id: 'x',
      label: 'X / Twitter',
      href: `https://twitter.com/intent/tweet?url=${encodedUrl}&text=${encodedMsg}`,
      bgClass: 'bg-[#0F172A] text-white hover:bg-[#1E293B]',
      icon: (
        <svg viewBox="0 0 24 24" className="w-3.5 h-3.5 fill-current" aria-hidden="true">
          <path d="M18.244 2H21.5l-7.11 8.126L22.75 22h-6.54l-5.12-6.695L5.22 22H1.96l7.6-8.69L1.5 2h6.7l4.63 6.12L18.244 2zm-1.14 18h1.8L7.23 3.9H5.3L17.104 20z" />
        </svg>
      ),
    },
    {
      id: 'linkedin',
      label: 'LinkedIn',
      href: `https://www.linkedin.com/sharing/share-offsite/?url=${encodedUrl}`,
      bgClass: 'bg-[#0A66C2] text-white hover:bg-[#08529E]',
      icon: (
        <svg viewBox="0 0 24 24" className="w-4 h-4 fill-current" aria-hidden="true">
          <path d="M6.94 8.5H3.56V19.5h3.38V8.5zM5.25 3.5A1.97 1.97 0 1 0 5.25 7.44a1.97 1.97 0 0 0 0-3.94zM20.44 13.02c0-3.21-1.71-4.7-4-4.7-1.84 0-2.66 1.01-3.12 1.72V8.5H9.95c.04.96 0 11 0 11h3.37v-6.14c0-.33.02-.66.12-.89.27-.66.87-1.35 1.88-1.35 1.33 0 1.86 1.02 1.86 2.51V19.5h3.38l-.12-6.48z" />
        </svg>
      ),
    },
    {
      id: 'email',
      label: isOm ? 'Imeelii' : 'Email',
      href: `mailto:?subject=${encodedTitle}&body=${encodedCombined}`,
      bgClass: 'bg-[#475569] text-white hover:bg-[#334155]',
      icon: <Mail className="w-4 h-4" />,
    },
  ];

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard unavailable in restricted iframe
    }
  };

  const handleCopyPost = async () => {
    try {
      await navigator.clipboard.writeText(combinedWithUrl);
      setCopiedText(true);
      window.setTimeout(() => setCopiedText(false), 2000);
    } catch {
      // Clipboard unavailable
    }
  };

  const handleNativeShare = async () => {
    if (!canNativeShare) return;
    try {
      await navigator.share({
        title,
        text: text || title,
        url: shareUrl,
      });
    } catch {
      // User cancelled share sheet
    }
  };

  const stop = (e: React.MouseEvent) => {
    e.stopPropagation();
  };

  if (variant === 'inline') {
    return (
      <div
        className="flex flex-wrap items-center gap-2 pt-2"
        onClick={stop}
      >
        <span className="text-xs font-semibold text-[#0B2545] mr-1 inline-flex items-center gap-1.5">
          <Share2 className="w-3.5 h-3.5 text-[#A68432]" />
          <span>{label || (isOm ? 'Maxxansa Kana Qoodi:' : 'Share this post:')}</span>
        </span>
        {channels.map((ch) => (
          <a
            key={ch.id}
            href={ch.href}
            target={ch.id === 'email' ? undefined : '_blank'}
            rel={ch.id === 'email' ? undefined : 'noopener noreferrer'}
            aria-label={ch.label}
            title={isOm ? `${ch.label} irratti qoodi` : `Share on ${ch.label}`}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${ch.bgClass}`}
          >
            {ch.icon}
            <span className="hidden sm:inline">{ch.label}</span>
          </a>
        ))}
        <button
          type="button"
          onClick={handleCopyLink}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-gray-300 bg-white text-xs font-semibold text-[#374151] hover:border-[#0B2545] hover:text-[#0B2545] transition-colors cursor-pointer"
        >
          {copied ? <Check className="w-3.5 h-3.5 text-[#16803C]" /> : <Copy className="w-3.5 h-3.5" />}
          <span>{copied ? (isOm ? 'Garagalfameera' : 'Copied') : (isOm ? 'Liinkii' : 'Copy Link')}</span>
        </button>
        {canNativeShare && (
          <button
            type="button"
            onClick={handleNativeShare}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0B2545] text-white text-xs font-semibold hover:bg-[#071A33] transition-colors cursor-pointer"
          >
            <Smartphone className="w-3.5 h-3.5 text-[#E5C97B]" />
            <span>{isOm ? 'Birootiin Qoodi' : 'More'}</span>
          </button>
        )}
      </div>
    );
  }

  const triggerClass =
    variant === 'compact'
      ? tone === 'dark'
        ? 'inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#C8A44D]/50 text-[11px] font-semibold text-[#E5C97B] hover:bg-white/10 transition-colors whitespace-nowrap cursor-pointer'
        : 'inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-[#F2F5F9] text-[11px] font-semibold text-[#0B2545] hover:border-[#0B2545] hover:bg-white transition-colors whitespace-nowrap cursor-pointer'
      : 'inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-gray-300 bg-white text-xs font-semibold text-[#0B2545] hover:border-[#0B2545] hover:bg-[#F2F5F9] transition-colors min-h-[38px] whitespace-nowrap cursor-pointer';

  return (
    <>
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          setOpen(true);
        }}
        className={triggerClass}
        aria-label={isOm ? 'Miidiyaa hawaasaatti qoodi' : 'Share to social media'}
      >
        <Share2 className={variant === 'compact' ? 'w-3 h-3' : 'w-3.5 h-3.5'} />
        <span>{label || (isOm ? 'Qoodi' : 'Share')}</span>
      </button>

      {open && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-[#071A33]/65 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={(e) => {
            e.stopPropagation();
            setOpen(false);
          }}
        >
          <div
            className="max-w-md w-full bg-white rounded-2xl border border-[#C8A44D]/50 shadow-2xl overflow-hidden text-[#1F2937]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="bg-[#0B2545] text-white px-5 py-4 flex items-center justify-between gap-3 border-b border-[#C8A44D]/40">
              <div className="min-w-0">
                <h3 className="font-display text-lg font-bold truncate">
                  {isOm ? 'Miidiyaa Hawaasaatti Qoodi' : 'Share to Social Media'}
                </h3>
                <p className="text-xs text-[#E5C97B] truncate">{title}</p>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 cursor-pointer shrink-0"
                aria-label="Close"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4">
              {text && (
                <div className="p-3 rounded-xl bg-[#F2F5F9] border border-slate-200 text-xs text-slate-700 leading-relaxed line-clamp-3">
                  {text}
                </div>
              )}

              <div className="grid grid-cols-2 gap-2.5">
                {channels.map((ch) => (
                  <a
                    key={ch.id}
                    href={ch.href}
                    target={ch.id === 'email' ? undefined : '_blank'}
                    rel={ch.id === 'email' ? undefined : 'noopener noreferrer'}
                    onClick={() => setOpen(false)}
                    className={`inline-flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl text-xs font-bold transition-colors ${ch.bgClass}`}
                  >
                    {ch.icon}
                    <span>{ch.label}</span>
                  </a>
                ))}
              </div>

              {canNativeShare && (
                <button
                  type="button"
                  onClick={handleNativeShare}
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#0B2545] text-white text-xs font-bold hover:bg-[#071A33] cursor-pointer"
                >
                  <Smartphone className="w-4 h-4 text-[#E5C97B]" />
                  <span>{isOm ? 'Appii Birootiin Qoodi (Phone)' : 'Share via Device Apps'}</span>
                </button>
              )}

              <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={handleCopyLink}
                  className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-[#0B2545] hover:bg-slate-50 cursor-pointer"
                >
                  {copied ? (
                    <Check className="w-3.5 h-3.5 text-[#16803C]" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                  <span>
                    {copied
                      ? isOm ? 'Garagalfameera' : 'Link Copied'
                      : isOm ? 'Liinkii Waraabi' : 'Copy Link'}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={handleCopyPost}
                  className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg border border-[#C8A44D]/60 bg-[#F8F2E2] text-xs font-semibold text-[#0B2545] hover:bg-[#f0e5c8] cursor-pointer"
                >
                  {copiedText ? (
                    <Check className="w-3.5 h-3.5 text-[#16803C]" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                  <span>
                    {copiedText
                      ? isOm ? 'Barreeffama Waraabame' : 'Text Copied'
                      : isOm ? 'Barreeffama Waraabi' : 'Copy Post Text'}
                  </span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
