import React from 'react';
import { SectionTabItem } from '../../config/navigation';

interface SectionTabsProps {
  tabs: SectionTabItem[];
  activeTabId: string;
  onSelectTab: (tab: SectionTabItem) => void;
  ariaLabel: string;
}

export function SectionTabs({
  tabs,
  activeTabId,
  onSelectTab,
  ariaLabel,
}: SectionTabsProps) {
  if (tabs.length <= 1) return null;

  const activeTab = tabs.find((t) => t.id === activeTabId) ?? tabs[0];

  return (
    <div className="mb-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
      <div
        role="tablist"
        aria-label={ariaLabel}
        className="flex items-center gap-1 p-1 rounded-full bg-[#0D1610] border border-[#1E2F23] overflow-x-auto no-scrollbar w-fit max-w-full"
      >
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = tab.id === activeTabId;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => onSelectTab(tab)}
              className={`inline-flex items-center gap-2 px-4 h-9 rounded-full text-xs font-semibold transition-all duration-150 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#DFFF35] ${
                isActive
                  ? 'bg-[#DFFF35] text-[#000000]'
                  : 'text-[#8E9299] hover:text-[#FFFFFF] hover:bg-white/[0.04]'
              }`}
            >
              <Icon className="w-3.5 h-3.5 shrink-0" />
              <span className="sm:hidden">{tab.shortLabel ?? tab.label}</span>
              <span className="hidden sm:inline">{tab.label}</span>
            </button>
          );
        })}
      </div>

      {activeTab?.description && (
        <p className="hidden lg:block text-xs text-[#8E9299] truncate max-w-md">
          {activeTab.description}
        </p>
      )}
    </div>
  );
}
