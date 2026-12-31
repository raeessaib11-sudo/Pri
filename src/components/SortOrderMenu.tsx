import React, { useEffect, useRef, useState } from 'react';
import { ArrowDown, ArrowUp, ArrowUpDown, Check } from 'lucide-react';
import { SORT_ORDER_OPTIONS, type SortDirection, type SortKey } from '../types/audio';
import { getSortKeyLabel } from '../utils/sortTracks';

interface SortOrderMenuProps {
  sortKey: SortKey;
  sortDirection: SortDirection;
  onSelectSortKey: (key: SortKey) => void;
  onSelectDirection: (direction: SortDirection) => void;
  align?: 'left' | 'right';
}

export const SortOrderMenu: React.FC<SortOrderMenuProps> = ({
  sortKey,
  sortDirection,
  onSelectSortKey,
  onSelectDirection,
  align = 'right',
}) => {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const handleOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, [open]);

  const activeLabel = getSortKeyLabel(sortKey);

  return (
    <div ref={containerRef} className="relative inline-block shrink-0">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={`Sort order: ${activeLabel}, ${sortDirection === 'asc' ? 'Ascending' : 'Descending'}`}
        className={`min-h-[40px] md:min-h-[34px] flex items-center gap-2 px-3 py-1.5 rounded-xl border text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
          open || sortKey !== 'default'
            ? 'bg-[var(--rp-surface-2)] text-[var(--rp-text)] border-[var(--rp-accent)]/50'
            : 'bg-[var(--rp-surface)] text-[var(--rp-text)] border-[var(--rp-border)] hover:border-[var(--rp-accent)]/40'
        }`}
      >
        <ArrowUpDown className="w-3.5 h-3.5 text-[var(--rp-accent)] shrink-0" />
        <span>Sort order</span>
        <span className="text-[var(--rp-muted)] hidden sm:inline">·</span>
        <span className="text-[var(--rp-accent)] font-semibold hidden sm:inline">
          {activeLabel}
        </span>
        {sortDirection === 'asc' ? (
          <ArrowUp className="w-3 h-3 text-[var(--rp-muted)] shrink-0" />
        ) : (
          <ArrowDown className="w-3 h-3 text-[var(--rp-muted)] shrink-0" />
        )}
      </button>

      {open && (
        <div
          role="menu"
          className={`absolute ${
            align === 'right' ? 'right-0' : 'left-0'
          } top-full mt-2 z-50 w-60 rounded-2xl bg-[var(--rp-surface)] border border-[var(--rp-border)] shadow-2xl overflow-hidden`}
        >
          <div className="px-3.5 py-2.5 border-b border-[var(--rp-border)] flex items-center gap-2">
            <ArrowUpDown className="w-3.5 h-3.5 text-[var(--rp-accent)] shrink-0" />
            <span className="text-xs font-display font-semibold text-[var(--rp-text)]">
              Sort order
            </span>
          </div>

          <div className="p-2 border-b border-[var(--rp-border)] grid grid-cols-2 gap-1.5">
            <button
              type="button"
              role="menuitemradio"
              aria-checked={sortDirection === 'asc'}
              onClick={() => onSelectDirection('asc')}
              className={`min-h-[38px] flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-xl border text-xs font-medium transition-colors whitespace-nowrap ${
                sortDirection === 'asc'
                  ? 'bg-[var(--rp-accent)] text-[var(--rp-accent-fg)] border-[var(--rp-accent)] font-semibold'
                  : 'bg-[var(--rp-bg)] text-[var(--rp-text)] border-[var(--rp-border)] hover:opacity-90'
              }`}
            >
              <ArrowUp className="w-3.5 h-3.5 shrink-0" />
              Ascending
            </button>
            <button
              type="button"
              role="menuitemradio"
              aria-checked={sortDirection === 'desc'}
              onClick={() => onSelectDirection('desc')}
              className={`min-h-[38px] flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-xl border text-xs font-medium transition-colors whitespace-nowrap ${
                sortDirection === 'desc'
                  ? 'bg-[var(--rp-accent)] text-[var(--rp-accent-fg)] border-[var(--rp-accent)] font-semibold'
                  : 'bg-[var(--rp-bg)] text-[var(--rp-text)] border-[var(--rp-border)] hover:opacity-90'
              }`}
            >
              <ArrowDown className="w-3.5 h-3.5 shrink-0" />
              Descending
            </button>
          </div>

          <div className="py-1 max-h-72 overflow-y-auto">
            {SORT_ORDER_OPTIONS.map((option) => {
              const active = sortKey === option.id;
              return (
                <button
                  key={option.id}
                  type="button"
                  role="menuitemradio"
                  aria-checked={active}
                  onClick={() => {
                    onSelectSortKey(option.id);
                    setOpen(false);
                  }}
                  className={`w-full min-h-[40px] flex items-center justify-between gap-2 px-3.5 py-2 text-xs text-left transition-colors ${
                    active
                      ? 'bg-[var(--rp-surface-2)] text-[var(--rp-accent)] font-semibold'
                      : 'text-[var(--rp-text)] hover:bg-[var(--rp-surface-2)]'
                  }`}
                >
                  <span>{option.label}</span>
                  {active && <Check className="w-3.5 h-3.5 text-[var(--rp-accent)] shrink-0" />}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
