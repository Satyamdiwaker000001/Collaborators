import React from 'react';
import { Users, UserCheck, Clock, ShieldAlert } from 'lucide-react';

interface MemberOverviewCardsProps {
  total: number;
  active: number;
  invited: number;
  suspended: number;
}

export const MemberOverviewCards: React.FC<MemberOverviewCardsProps> = ({
  total,
  active,
  invited,
  suspended,
}) => {
  const secondary = [
    {
      title: 'Active Accounts',
      value: active,
      label: 'Verified & operational',
      icon: UserCheck,
      pill: 'bg-[#ecfccb] text-[#3f6212] dark:bg-lime-400/15 dark:text-lime-300',
    },
    {
      title: 'Pending Invites',
      value: invited,
      label: 'Awaiting activation',
      icon: Clock,
      pill: 'bg-[#fef3c7] text-[#b45309] dark:bg-amber-400/15 dark:text-amber-300',
    },
    {
      title: 'Suspended',
      value: suspended,
      label: 'Access restricted',
      icon: ShieldAlert,
      pill: 'bg-[#ffe4e6] text-[#be123c] dark:bg-rose-400/15 dark:text-rose-300',
    },
  ];

  return (
    <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
      <div className="atrium-grad-green rounded-3xl p-5 text-[#111111] flex flex-col justify-between min-h-[124px]">
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium text-[#111111]/75">Total Members</span>
          <span className="flex h-7 w-7 items-center justify-center rounded-full bg-white/60">
            <Users className="w-3.5 h-3.5" />
          </span>
        </div>
        <div>
          <p className="atrium-dot-num text-3xl font-bold tracking-tight mt-2">{total}</p>
          <p className="text-[11px] text-[#111111]/65 mt-0.5">Registered colleagues</p>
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
