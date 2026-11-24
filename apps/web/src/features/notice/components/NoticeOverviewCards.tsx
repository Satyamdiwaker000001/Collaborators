import React from 'react';
import { Megaphone, Send, Clock, Archive } from 'lucide-react';

interface NoticeOverviewCardsProps {
  total: number;
  published: number;
  drafts: number;
  archived: number;
}

export const NoticeOverviewCards: React.FC<NoticeOverviewCardsProps> = ({
  total,
  published,
  drafts,
  archived,
}) => {
  const cards = [
    {
      title: 'Total Bulletins',
      value: total,
      label: 'Broadcast Repository',
      icon: Megaphone,
      color: 'text-[#0077b6]',
      bg: 'bg-[#caf0f8]/40 border-[#caf0f8]',
    },
    {
      title: 'Active / Published',
      value: published,
      label: 'Live Across Workspaces',
      icon: Send,
      color: 'text-emerald-700',
      bg: 'bg-emerald-50/60 border-emerald-100',
    },
    {
      title: 'Draft Notices',
      value: drafts,
      label: 'Awaiting Administrator Release',
      icon: Clock,
      color: 'text-amber-700',
      bg: 'bg-amber-50/60 border-amber-100',
    },
    {
      title: 'Archived Releases',
      value: archived,
      label: 'Historical Log & Post-Mortems',
      icon: Archive,
      color: 'text-indigo-700',
      bg: 'bg-indigo-50/60 border-indigo-100',
    },
  ];

  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      {cards.map((c) => {
        const Icon = c.icon;
        return (
          <div
            key={c.title}
            className={`flex flex-col justify-between p-4 rounded-2xl border ${c.bg} transition-all`}
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-600">{c.title}</span>
              <div className={`p-1.5 rounded-lg bg-white/80 ${c.color} shadow-xs`}>
                <Icon className="w-4 h-4" />
              </div>
            </div>
            <div className="mt-3">
              <div className="text-2xl font-black text-slate-900">{c.value}</div>
              <div className="text-[11px] font-medium text-slate-500 mt-0.5">{c.label}</div>
            </div>
          </div>
        );
      })}
    </div>
  );
};
