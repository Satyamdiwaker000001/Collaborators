import React from 'react';
import { Users2, ShieldCheck, UserCheck, Archive } from 'lucide-react';

interface TeamOverviewCardsProps {
  totalTeams: number;
  activeTeams: number;
  totalMembers: number;
  totalMentors: number;
  archivedTeams: number;
}

export const TeamOverviewCards: React.FC<TeamOverviewCardsProps> = ({
  totalTeams,
  activeTeams,
  totalMembers,
  totalMentors,
  archivedTeams,
}) => {
  const cards = [
    {
      title: 'Total Teams',
      value: totalTeams,
      label: 'Registered Squads',
      icon: Users2,
      color: 'text-[#234d39]',
      bg: 'bg-[#dbe3dc]/40 border-[#dbe3dc]',
    },
    {
      title: 'Active Squads',
      value: activeTeams,
      label: 'Operational Teams',
      icon: ShieldCheck,
      color: 'text-emerald-700',
      bg: 'bg-emerald-50/60 border-emerald-100',
    },
    {
      title: 'Active Developers',
      value: totalMembers,
      label: 'Allocated Engineers',
      icon: UserCheck,
      color: 'text-sky-700',
      bg: 'bg-sky-50/60 border-sky-100',
    },
    {
      title: 'Active Mentors',
      value: totalMentors,
      label: 'Supervising Leads',
      icon: ShieldCheck,
      color: 'text-indigo-700',
      bg: 'bg-indigo-50/60 border-indigo-100',
    },
    {
      title: 'Archived Teams',
      value: archivedTeams,
      label: 'Inactive Workspaces',
      icon: Archive,
      color: 'text-slate-600',
      bg: 'bg-slate-50 border-slate-200/80',
    },
  ];

  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
      {cards.map((c) => {
        const Icon = c.icon;
        return (
          <div
            key={c.title}
            className={`flex flex-col justify-between p-3.5 rounded-xl border ${c.bg} transition-all`}
          >
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                {c.title}
              </span>
              <Icon className={`w-4 h-4 ${c.color}`} />
            </div>
            <div className="mt-2.5">
              <span className="text-2xl font-black tracking-tight text-slate-900">
                {c.value}
              </span>
              <p className="text-[10px] text-slate-500 font-medium mt-0.5">{c.label}</p>
            </div>
          </div>
        );
      })}
    </div>
  );
};
