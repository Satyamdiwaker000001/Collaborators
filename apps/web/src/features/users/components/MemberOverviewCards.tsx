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
  const cards = [
    {
      title: 'Total Members',
      value: total,
      label: 'Registered Colleagues',
      icon: Users,
      color: 'text-[#234d39]',
      bg: 'bg-[#dbe3dc]/40 border-[#dbe3dc]',
    },
    {
      title: 'Active Accounts',
      value: active,
      label: 'Operational & Verified',
      icon: UserCheck,
      color: 'text-emerald-700',
      bg: 'bg-emerald-50/60 border-emerald-100',
    },
    {
      title: 'Pending Invites',
      value: invited,
      label: 'Awaiting Activation',
      icon: Clock,
      color: 'text-amber-700',
      bg: 'bg-amber-50/60 border-amber-100',
    },
    {
      title: 'Suspended',
      value: suspended,
      label: 'Access Restricted',
      icon: ShieldAlert,
      color: 'text-rose-700',
      bg: 'bg-rose-50/60 border-rose-100',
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
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                {c.title}
              </span>
              <Icon className={`w-4 h-4 ${c.color}`} />
            </div>
            <div className="mt-3">
              <span className="text-2xl font-black tracking-tight text-slate-900">
                {c.value}
              </span>
              <p className="text-[11px] text-slate-500 font-medium mt-0.5">{c.label}</p>
            </div>
          </div>
        );
      })}
    </div>
  );
};
