import React, { useState } from 'react';
import { X, Download, Share2, Sun, Moon, Star, Sparkles } from 'lucide-react';
import { BrewMethod } from '../types';
import { useLanguage } from '../utils/i18n';
import { useModalA11y } from '../utils/useModalA11y';

export interface BrewPostcardData {
  recipeName: string;
  method: BrewMethod;
  beanName?: string;
  beanOrigin?: string;
  flavorNotes?: string[];
  dose: number;
  water: number;
  ratio: string;
  temp: number;
  durationSec: number;
  rating: number;
  notes?: string;
  timestamp?: string;
}

interface BrewPostcardModalProps {
  data: BrewPostcardData;
  onClose: () => void;
}

type PostcardTheme = 'paper' | 'midnight';

function formatDuration(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m}:${s.toString().padStart(2, '0')}`;
}

function formatDateLabel(iso?: string): string {
  const d = iso ? new Date(iso) : new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  const h = String(d.getHours()).padStart(2, '0');
  const min = String(d.getMinutes()).padStart(2, '0');
  return `${y}.${m}.${day} · ${h}:${min}`;
}

async function renderPostcardBlob(data: BrewPostcardData, theme: PostcardTheme): Promise<Blob | null> {
  const canvas = document.createElement('canvas');
  canvas.width = 1080;
  canvas.height = 1350;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const isPaper = theme === 'paper';
  const bg = isPaper ? '#f6f1e7' : '#0f0e0c';
  const cardBg = isPaper ? '#fcf9f2' : '#161411';
  const ink = isPaper ? '#1e1915' : '#f3ede2';
  const muted = isPaper ? '#786e63' : '#9c9388';
  const accent = isPaper ? '#b4692a' : '#e5a955';
  const border = isPaper ? 'rgba(30,25,21,0.12)' : 'rgba(243,237,226,0.12)';

  // Outer canvas background
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Subtle ambient circle glow
  const glow = ctx.createRadialGradient(840, 240, 40, 840, 240, 520);
  glow.addColorStop(0, isPaper ? 'rgba(180,105,42,0.12)' : 'rgba(229,169,85,0.16)');
  glow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Inner postcard frame
  const pad = 64;
  ctx.fillStyle = cardBg;
  ctx.strokeStyle = border;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(pad, pad, canvas.width - pad * 2, canvas.height - pad * 2, 42);
  ctx.fill();
  ctx.stroke();

  // Top editorial eyebrow + date
  ctx.fillStyle = accent;
  ctx.font = '700 24px "JetBrains Mono", ui-monospace, monospace';
  ctx.fillText('DAILY POUR-OVER RITUAL', 120, 148);

  ctx.fillStyle = muted;
  ctx.font = '600 24px "JetBrains Mono", ui-monospace, monospace';
  ctx.textAlign = 'right';
  ctx.fillText(formatDateLabel(data.timestamp), canvas.width - 120, 148);
  ctx.textAlign = 'left';

  // Divider
  ctx.strokeStyle = border;
  ctx.beginPath();
  ctx.moveTo(120, 178);
  ctx.lineTo(canvas.width - 120, 178);
  ctx.stroke();

  // Minimalist illustrated V60 / Server emblem
  ctx.save();
  ctx.translate(canvas.width / 2, 345);
  ctx.strokeStyle = accent;
  ctx.lineWidth = 5;
  ctx.lineJoin = 'round';
  // Dripper cone
  ctx.beginPath();
  ctx.moveTo(-78, -95);
  ctx.lineTo(78, -95);
  ctx.lineTo(22, 5);
  ctx.lineTo(-22, 5);
  ctx.closePath();
  ctx.stroke();
  // Dripper rim
  ctx.beginPath();
  ctx.moveTo(-54, 8);
  ctx.lineTo(54, 8);
  ctx.stroke();
  // Server
  ctx.strokeStyle = ink;
  ctx.globalAlpha = 0.72;
  ctx.beginPath();
  ctx.moveTo(-42, 26);
  ctx.lineTo(42, 26);
  ctx.lineTo(64, 118);
  ctx.quadraticCurveTo(64, 132, 48, 132);
  ctx.lineTo(-48, 132);
  ctx.quadraticCurveTo(-64, 132, -64, 118);
  ctx.closePath();
  ctx.stroke();
  // Liquid inside server
  ctx.globalAlpha = 0.85;
  ctx.fillStyle = accent;
  ctx.beginPath();
  ctx.moveTo(-52, 76);
  ctx.lineTo(52, 76);
  ctx.lineTo(60, 116);
  ctx.quadraticCurveTo(60, 126, 46, 126);
  ctx.lineTo(-46, 126);
  ctx.quadraticCurveTo(-60, 126, -60, 116);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Method pill
  ctx.fillStyle = accent;
  ctx.font = '700 24px "JetBrains Mono", ui-monospace, monospace';
  ctx.textAlign = 'center';
  ctx.fillText(data.method.toUpperCase(), canvas.width / 2, 535);

  // Main title (Bean or Recipe)
  ctx.fillStyle = ink;
  ctx.font = '800 54px "Plus Jakarta Sans", "Noto Sans TC", "PingFang TC", "Microsoft JhengHei", system-ui, sans-serif';
  const headline = data.beanName || data.recipeName;
  ctx.fillText(headline.slice(0, 26), canvas.width / 2, 608);

  // Subtitle
  ctx.fillStyle = muted;
  ctx.font = '600 28px "Plus Jakarta Sans", "Noto Sans TC", "PingFang TC", "Microsoft JhengHei", system-ui, sans-serif';
  const subtitle = data.beanName
    ? `${data.recipeName}${data.beanOrigin ? ` · ${data.beanOrigin}` : ''}`
    : `${data.ratio} · ${data.temp}°C`;
  ctx.fillText(subtitle.slice(0, 44), canvas.width / 2, 658);

  // Rating stars
  ctx.fillStyle = accent;
  ctx.font = '700 36px "Plus Jakarta Sans", "Noto Sans TC", "PingFang TC", "Microsoft JhengHei", system-ui, sans-serif';
  const stars = '★'.repeat(Math.max(1, Math.min(5, data.rating))) + '☆'.repeat(Math.max(0, 5 - data.rating));
  ctx.fillText(stars, canvas.width / 2, 725);

  // Specs Grid (4 columns)
  const specBoxY = 785;
  const specBoxH = 148;
  ctx.fillStyle = isPaper ? 'rgba(30,25,21,0.04)' : 'rgba(255,255,255,0.04)';
  ctx.strokeStyle = border;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(120, specBoxY, canvas.width - 240, specBoxH, 28);
  ctx.fill();
  ctx.stroke();

  const specs = [
    { label: 'DOSE', value: `${data.dose}g` },
    { label: 'WATER', value: `${data.water}g` },
    { label: 'TEMP', value: `${data.temp}°C` },
    { label: 'TIME', value: formatDuration(data.durationSec) },
  ];
  const colW = (canvas.width - 240) / 4;
  specs.forEach((spec, idx) => {
    const cx = 120 + colW * idx + colW / 2;
    ctx.fillStyle = muted;
    ctx.font = '700 20px "JetBrains Mono", ui-monospace, monospace';
    ctx.fillText(spec.label, cx, specBoxY + 54);
    ctx.fillStyle = idx === 1 ? accent : ink;
    ctx.font = '800 38px "JetBrains Mono", ui-monospace, monospace';
    ctx.fillText(spec.value, cx, specBoxY + 108);
  });

  // Flavor tags
  if (data.flavorNotes && data.flavorNotes.length > 0) {
    ctx.fillStyle = accent;
    ctx.font = '600 24px "Plus Jakarta Sans", "Noto Sans TC", "PingFang TC", "Microsoft JhengHei", system-ui, sans-serif';
    ctx.fillText(data.flavorNotes.slice(0, 4).join('  ·  '), canvas.width / 2, 995);
  }

  // Tasting memo quote
  if (data.notes) {
    ctx.fillStyle = ink;
    ctx.globalAlpha = 0.8;
    ctx.font = 'italic 30px Georgia, "Noto Serif TC", serif';
    ctx.fillText(`“${data.notes.slice(0, 46)}”`, canvas.width / 2, 1075);
    ctx.globalAlpha = 1;
  }

  // Footer stamp
  ctx.strokeStyle = border;
  ctx.beginPath();
  ctx.moveTo(120, 1185);
  ctx.lineTo(canvas.width - 120, 1185);
  ctx.stroke();

  ctx.fillStyle = muted;
  ctx.font = '700 22px "JetBrains Mono", ui-monospace, monospace';
  ctx.fillText('POUR-OVER COMPANION  ·  ARTISANAL BREW LOG', canvas.width / 2, 1236);

  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), 'image/png');
  });
}

export const BrewPostcardModal: React.FC<BrewPostcardModalProps> = ({ data, onClose }) => {
  const { language } = useLanguage();
  const dialogRef = useModalA11y(onClose);
  const [theme, setTheme] = useState<PostcardTheme>('paper');
  const [isExporting, setIsExporting] = useState(false);

  const isPaper = theme === 'paper';

  const handleDownload = async () => {
    setIsExporting(true);
    const blob = await renderPostcardBlob(data, theme);
    if (blob) {
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      const dateStr = new Date().toISOString().split('T')[0];
      a.href = url;
      a.download = `brew-postcard-${dateStr}.png`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    }
    setIsExporting(false);
  };

  const handleNativeShare = async () => {
    setIsExporting(true);
    const blob = await renderPostcardBlob(data, theme);
    if (blob) {
      const file = new File([blob], 'brew-postcard.png', { type: 'image/png' });
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        try {
          await navigator.share({
            title: data.beanName || data.recipeName,
            text: `${data.recipeName} · ${data.dose}g / ${data.water}g (${data.ratio})`,
            files: [file],
          });
          setIsExporting(false);
          return;
        } catch {
          // User cancelled or share unavailable — fall through to download
        }
      }
      // Fallback to direct PNG download
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `brew-postcard-${new Date().toISOString().split('T')[0]}.png`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    }
    setIsExporting(false);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto select-none"
    >
      <div ref={dialogRef} tabIndex={-1} aria-label={language === 'zh' ? '\u624b\u6c96\u660e\u4fe1\u7247' : 'Brew Postcard'} className="outline-none w-full max-w-sm bg-[#141311] border border-white/[0.08] rounded-3xl p-4 space-y-4 shadow-2xl">
        {/* Top Bar */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5 text-xs font-bold text-amber-300">
            <Sparkles className="w-4 h-4 text-amber-400" />
            <span>{language === 'zh' ? '手沖儀式明信片' : 'Brew Ritual Postcard'}</span>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setTheme('paper')}
              className={`px-2.5 py-1 rounded-full text-[10px] font-bold flex items-center gap-1 transition-all ${
                isPaper ? 'bg-[#f6f1e7] text-[#1e1915]' : 'bg-white/[0.05] text-[#f0eeeb]/50'
              }`}
            >
              <Sun className="w-3 h-3" />
              <span>{language === 'zh' ? '晨光紙感' : 'Paper'}</span>
            </button>
            <button
              type="button"
              onClick={() => setTheme('midnight')}
              className={`px-2.5 py-1 rounded-full text-[10px] font-bold flex items-center gap-1 transition-all ${
                !isPaper ? 'bg-amber-500 text-[#0a0a08]' : 'bg-white/[0.05] text-[#f0eeeb]/50'
              }`}
            >
              <Moon className="w-3 h-3" />
              <span>{language === 'zh' ? '喫茶暗夜' : 'Dark'}</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label={language === 'zh' ? '關閉' : 'Close'}
              className="w-7 h-7 rounded-full bg-white/[0.05] flex items-center justify-center text-[#f0eeeb]/50 hover:text-white"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Live Editorial Postcard Preview */}
        <div
          className={`rounded-2xl p-5 border transition-colors duration-300 relative overflow-hidden ${
            isPaper
              ? 'bg-[#f6f1e7] text-[#1e1915] border-[#1e1915]/10'
              : 'bg-[#0f0e0c] text-[#f3ede2] border-white/[0.08]'
          }`}
        >
          <div className="flex items-center justify-between text-[9px] font-mono tracking-widest uppercase mb-3 pb-2 border-b border-current/10">
            <span className={isPaper ? 'text-[#b4692a] font-bold' : 'text-amber-400 font-bold'}>
              DAILY RITUAL
            </span>
            <span className="opacity-55">{formatDateLabel(data.timestamp)}</span>
          </div>

          {/* Minimalist dripper mark */}
          <div className="flex justify-center my-2">
            <svg viewBox="0 0 80 90" className="w-14 h-16" aria-hidden="true">
              <path
                d="M 14,12 L 66,12 L 48,44 L 32,44 Z"
                fill="none"
                stroke={isPaper ? '#b4692a' : '#e5a955'}
                strokeWidth="2.4"
                strokeLinejoin="round"
              />
              <line x1="22" y1="46" x2="58" y2="46" stroke={isPaper ? '#b4692a' : '#e5a955'} strokeWidth="2.2" strokeLinecap="round" />
              <path
                d="M 26,52 L 54,52 L 60,78 C 60,82 56,84 52,84 L 28,84 C 24,84 20,82 20,78 Z"
                fill="none"
                stroke="currentColor"
                strokeOpacity="0.65"
                strokeWidth="2"
              />
              <path
                d="M 23,68 L 57,68 L 59,78 C 59,81 56,82 52,82 L 28,82 C 24,82 21,81 21,78 Z"
                fill={isPaper ? '#b4692a' : '#e5a955'}
                opacity="0.82"
              />
            </svg>
          </div>

          <div className="text-center space-y-1">
            <div className={`text-[10px] font-mono font-bold tracking-widest uppercase ${isPaper ? 'text-[#b4692a]' : 'text-amber-400'}`}>
              {data.method}
            </div>
            <h3 className="text-lg font-black tracking-tight leading-tight">
              {data.beanName || data.recipeName}
            </h3>
            <div className="text-[11px] opacity-60 font-medium">
              {data.beanName
                ? `${data.recipeName}${data.beanOrigin ? ` · ${data.beanOrigin}` : ''}`
                : `${data.ratio} · ${data.temp}°C`}
            </div>
            <div className="flex items-center justify-center gap-0.5 pt-1">
              {[1, 2, 3, 4, 5].map((s) => (
                <Star
                  key={s}
                  className={`w-3.5 h-3.5 ${
                    s <= data.rating
                      ? isPaper ? 'fill-[#b4692a] text-[#b4692a]' : 'fill-amber-400 text-amber-400'
                      : 'opacity-20'
                  }`}
                />
              ))}
            </div>
          </div>

          {/* Specs row */}
          <div className={`grid grid-cols-4 gap-1 text-center font-mono mt-4 p-2.5 rounded-xl border ${
            isPaper ? 'bg-[#1e1915]/[0.04] border-[#1e1915]/10' : 'bg-white/[0.03] border-white/[0.06]'
          }`}>
            <div>
              <div className="text-[8px] opacity-50">DOSE</div>
              <div className="text-xs font-extrabold">{data.dose}g</div>
            </div>
            <div>
              <div className="text-[8px] opacity-50">WATER</div>
              <div className={`text-xs font-extrabold ${isPaper ? 'text-[#b4692a]' : 'text-amber-400'}`}>{data.water}g</div>
            </div>
            <div>
              <div className="text-[8px] opacity-50">TEMP</div>
              <div className="text-xs font-extrabold">{data.temp}°C</div>
            </div>
            <div>
              <div className="text-[8px] opacity-50">TIME</div>
              <div className="text-xs font-extrabold">{formatDuration(data.durationSec)}</div>
            </div>
          </div>

          {data.flavorNotes && data.flavorNotes.length > 0 && (
            <div className={`text-center text-[10px] font-semibold mt-3 ${isPaper ? 'text-[#b4692a]' : 'text-amber-300/90'}`}>
              {data.flavorNotes.slice(0, 4).join(' · ')}
            </div>
          )}

          {data.notes && (
            <p className="text-center text-[11px] italic opacity-75 mt-2 line-clamp-2 font-serif">
              “{data.notes}”
            </p>
          )}

          <div className="mt-4 pt-2 border-t border-current/10 text-center text-[8px] font-mono tracking-[0.18em] opacity-45 uppercase">
            POUR-OVER COMPANION · ARTISANAL BREW LOG
          </div>
        </div>

        {/* Actions */}
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={handleDownload}
            disabled={isExporting}
            className="py-3 rounded-2xl bg-white/[0.05] hover:bg-white/[0.1] border border-white/[0.08] text-xs font-bold text-[#f0eeeb] flex items-center justify-center gap-1.5 active:scale-95 transition-all"
          >
            <Download className="w-3.5 h-3.5 text-amber-400" />
            <span>{language === 'zh' ? '儲存圖片' : 'Save PNG'}</span>
          </button>
          <button
            type="button"
            onClick={handleNativeShare}
            disabled={isExporting}
            className="py-3 rounded-2xl bg-gradient-to-r from-amber-500 to-orange-500 text-[#0a0a08] text-xs font-black flex items-center justify-center gap-1.5 active:scale-95 transition-all"
          >
            <Share2 className="w-3.5 h-3.5" />
            <span>{language === 'zh' ? '分享明信片' : 'Share Card'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
