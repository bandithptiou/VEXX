import React from 'react';
import { SearchX } from 'lucide-react';

interface EmptyStateProps {
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
}

export function EmptyState({
  title,
  description,
  actionLabel,
  onAction,
}: EmptyStateProps) {
  return (
    <div className="py-12 px-6 text-center flex flex-col items-center justify-center gap-2">
      <div className="w-11 h-11 rounded-full bg-[#1C1C1E] text-[#8E9299] flex items-center justify-center mb-1">
        <SearchX className="w-5 h-5" />
      </div>
      <p className="text-sm font-display font-semibold text-[#FFFFFF]">{title}</p>
      <p className="text-xs text-[#8E9299] max-w-sm leading-relaxed">{description}</p>
      {actionLabel && onAction && (
        <button
          type="button"
          onClick={onAction}
          className="mt-2 px-5 py-2 text-xs font-semibold text-[#000000] bg-[#DFFF35] hover:bg-[#C5E32B] rounded-full transition-colors"
        >
          {actionLabel}
        </button>
      )}
    </div>
  );
}
