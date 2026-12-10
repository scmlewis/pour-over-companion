import React from 'react';
import { ChevronLeft } from 'lucide-react';
import { useLanguage } from '../utils/i18n';

interface ScreenHeaderProps {
  onBack?: () => void;
  title: string;
  rightAction?: React.ReactNode;
}

export const ScreenHeader: React.FC<ScreenHeaderProps> = ({
  onBack, title, rightAction,
}) => {
  const { language } = useLanguage();
  return (
    <div className="sticky top-0 z-20 -mx-4 px-4 bg-[#0a0a08] border-b border-white/[0.04] flex items-center justify-between" style={{ paddingTop: 'calc(env(safe-area-inset-top) + 0.75rem)', paddingBottom: '0.75rem' }}>
      {onBack ? (
        <button
          onClick={onBack}
          aria-label={language === 'zh' ? '返回' : 'Back'}
          className="w-10 h-10 -ml-1.5 rounded-full flex items-center justify-center text-[#f0eeeb]/40 hover:text-white hover:bg-white/5 active:scale-90 transition-all duration-500"
          style={{ transitionTimingFunction: 'var(--ease-spring)' }}
        >
          <ChevronLeft className="w-6 h-6 stroke-[2]" />
        </button>
      ) : <span className="w-10" />}

      <div className="text-center">
        <h2 className="text-base font-black text-[#f0eeeb]/80 tracking-tight" style={{ fontFamily: 'var(--font-display)' }}>
          {title}
        </h2>
      </div>

      {rightAction || <span className="w-10" />}
    </div>
  );
};
