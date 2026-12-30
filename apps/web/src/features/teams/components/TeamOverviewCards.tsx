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
  const secondary = [
    {
      title: 'Active Squads',
      value: activeTeams,
      label: 'Operational teams',
      icon: ShieldCheck,
      pill: 'bg-[#ecfccb] text-[#3f6212] dark:bg-lime-400/15 dark:text-lime-300',
    },
    {
      title: 'Developers',
      value: totalMembers,
      label: 'Allocated engineers',
      icon: UserCheck,
      pill: 'bg-[#dbeafe] text-[#1d4ed8] dark:bg-blue-400/15 dark:text-blue-300',
    },
    {
      title: 'Mentors',
      value: totalMentors,
      label: 'Supervising leads',
      icon: ShieldCheck,
      pill: 'bg-[#ede9fe] text-[#6d28d9] dark:bg-violet-400/15 dark:text-violet-300',
    },
    {
      title: 'Archived',
      value: archivedTeams,
      label: 'Inactive squads',
      icon: Archive,
      pill: 'bg-[#f2f2f0] text-[#6b6b66] dark:bg-white/10 dark:text-zinc-300',
    },
  ];

  return (
    <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
      <div className="atrium-grad-green rounded-3xl p-5 text-[#111111] flex flex-col justify-between min-h-[124px]">
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium text-[#111111]/75">Total Teams</span>
          <span className="flex h-7 w-7 items-center justify-center rounded-full bg-white/60">
            <Users2 className="w-3.5 h-3.5" />
          </span>
        </div>
        <div>
          <p className="atrium-dot-num text-3xl font-bold tracking-tight mt-2">{totalTeams}</p>
          <p className="text-[11px] text-[#111111]/65 mt-0.5">Registered squads</p>
        </div>
      </div>

      {secondary.map((c) => {
        const Icon = c.icon;
        return (
          <div
            key={c.title}
            className="rounded-3xl border border-black/[0.05] dark:border-white/10 bg-white dark:bg-[#161619] p-5 flex flex-col justify-between min-h-[124px]"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-[#6b6b66] dark:text-zinc-400">{c.title}</span>
              <span className={`flex h-7 w-7 items-center justify-center rounded-full ${c.pill}`}>
                <Icon className="w-3.5 h-3.5" />
              </span>
            </div>
            <div>
              <p className="text-3xl font-normal tracking-[-0.03em] text-[#111111] dark:text-stone-100 mt-2">
                {c.value}
              </p>
              <p className="text-[11px] text-[#6b6b66] dark:text-zinc-400 mt-0.5">{c.label}</p>
            </div>
          </div>
        );
      })}
    </div>
  );
};
