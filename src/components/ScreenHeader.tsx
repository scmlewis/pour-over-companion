import React from 'react';
import { ChevronLeft } from 'lucide-react';
import { motion } from 'motion/react';
import { useLanguage } from '../utils/i18n';
import { SPRING_SNAPPY } from '../utils/motion';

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
    <header
      className="sticky top-0 z-20 -mx-4 px-4 bg-[#0a0a08]/85 backdrop-blur-xl border-b border-white/[0.06] flex items-center justify-between mb-3"
      style={{ paddingTop: 'calc(env(safe-area-inset-top) + 0.75rem)', paddingBottom: '0.75rem' }}
    >
      {onBack ? (
        <motion.button
          whileTap={{ scale: 0.88 }}
          transition={SPRING_SNAPPY}
          onClick={onBack}
          aria-label={language === 'zh' ? '返回' : 'Back'}
          className="w-10 h-10 -ml-1.5 rounded-full flex items-center justify-center text-[#f0eeeb]/55 hover:text-white hover:bg-white/[0.06] transition-colors duration-200"
        >
          <ChevronLeft className="w-5 h-5 stroke-[2.2]" />
        </motion.button>
      ) : <span className="w-10" />}

      <div className="text-center min-w-0 px-2">
        <h2 className="text-sm font-black text-[#f0eeeb]/90 tracking-tight truncate" style={{ fontFamily: 'var(--font-display)' }}>
          {title}
        </h2>
      </div>

      {rightAction || <span className="w-10" />}
    </header>
  );
};
