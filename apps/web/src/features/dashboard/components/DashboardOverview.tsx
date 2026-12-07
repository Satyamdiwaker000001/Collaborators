import React from 'react';
import { LucideIcon, ArrowUpRight } from 'lucide-react';
import { Link } from 'react-router-dom';

export interface KPICardItem {
  id: string;
  label: string;
  value: string | number;
  icon: LucideIcon;
  href?: string;
  supportingText?: string;
  trend?: {
    value: string;
    isPositive?: boolean;
  };
  isLoading?: boolean;
}

interface DashboardOverviewProps {
  cards: KPICardItem[];
  isLoading?: boolean;
}

export const DashboardOverview: React.FC<DashboardOverviewProps> = ({ cards, isLoading = false }) => {
  const isAnyLoading = isLoading || cards.some((c) => c.isLoading);

  return (
    <section aria-label="KPI / Summary Cards">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {cards.map((card) => {
          const Icon = card.icon;

          if (isAnyLoading) {
            return (
              <div
                key={card.id}
                className="clay-stat-card p-5 flex flex-col justify-between h-[120px] animate-pulse"
              >
                <div className="flex items-center gap-2.5">
                  <div className="h-8 w-8 rounded-xl bg-slate-200" />
                  <div className="h-3 w-24 bg-slate-200 rounded" />
                </div>
                <div className="h-7 w-14 bg-slate-200 rounded mt-3" />
              </div>
            );
          }

          const content = (
            <div className="clay-stat-card p-5 flex flex-col justify-between h-full group hover:border-[#234d39]/30 transition-all duration-200">
              {/* Row 1: Icon and Label horizontally aligned in same row */}
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#dbe3dc]/60 text-[#234d39] clay-icon-bubble shrink-0">
                    <Icon className="w-4 h-4 text-[#234d39]" />
                  </div>
                  <span className="text-xs font-semibold text-slate-600 tracking-wide truncate">
                    {card.label}
                  </span>
                </div>
                {card.href && (
                  <ArrowUpRight className="w-3.5 h-3.5 text-slate-400 group-hover:text-[#234d39] transition-colors shrink-0" />
                )}
              </div>

              {/* Row 2: Metric value below */}
              <div className="mt-3.5 flex items-baseline justify-between gap-2">
                <div className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
                  {card.value}
                </div>
                {card.trend && (
                  <span
                    className={`text-[11px] font-bold px-1.5 py-0.5 rounded ${
                      card.trend.isPositive
                        ? 'bg-emerald-50 text-emerald-700'
                        : 'bg-rose-50 text-rose-700'
                    }`}
                  >
                    {card.trend.value}
                  </span>
                )}
                {card.supportingText && !card.trend && (
                  <span className="text-[11px] text-slate-400 font-medium truncate">
                    {card.supportingText}
                  </span>
                )}
              </div>
            </div>
          );

          if (card.href) {
            return (
              <Link key={card.id} to={card.href} className="block no-underline">
                {content}
              </Link>
            );
          }

          return <div key={card.id}>{content}</div>;
        })}
      </div>
    </section>
  );
};
