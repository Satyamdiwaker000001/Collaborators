import React from 'react';
import type { AdaptivePersonData } from './types';
import {
  PersonIdentity,
  PersonStatus,
  PersonMetadata,
  PersonSkills,
  PersonActions,
} from './PersonSubcomponents';

interface AdaptivePersonItemProps {
  person: AdaptivePersonData;
  isSelected?: boolean;
  onSelect?: (id: string, selected: boolean) => void;
}

export const AdaptivePersonItem: React.FC<AdaptivePersonItemProps> = ({
  person,
  isSelected = false,
  onSelect,
}) => {
  return (
    <div
      className={`group w-full rounded-2xl border transition-all duration-200 bg-white/80 hover:bg-white hover:border-[#234d39]/40 shadow-2xs hover:shadow-xs ${
        isSelected ? 'border-[#234d39] bg-[#dbe3dc]/20 ring-1 ring-[#234d39]' : 'border-slate-200/90'
      }`}
    >
      {/* ============================================================== */}
      {/* DESKTOP LAYOUT (Hidden on mobile/small screens)                */}
      {/* Structured compact horizontal row with consistent alignment     */}
      {/* ============================================================== */}
      <div className="hidden lg:flex items-center justify-between gap-4 px-5 py-3.5">
        {/* Left: Checkbox + Identity */}
        <div className="flex items-center gap-3.5 min-w-[280px] max-w-[320px]">
          {onSelect && (
            <input
              type="checkbox"
              checked={isSelected}
              onChange={(e) => onSelect(person.id, e.target.checked)}
              className="h-4 w-4 rounded border-slate-300 text-[#234d39] focus:ring-[#234d39]/30 cursor-pointer"
            />
          )}
          <PersonIdentity
            name={person.name}
            email={person.email}
            avatarUrl={person.avatarUrl}
          />
        </div>

        {/* Center-Left: Role/Applied Badge & Status */}
        <div className="w-[190px] shrink-0">
          <PersonStatus
            primaryBadge={person.primaryBadge}
            statusBadge={person.statusBadge}
          />
        </div>

        {/* Center-Right: Structured Metadata */}
        <div className="flex-1 min-w-0">
          <PersonMetadata items={person.metadata} />
          {person.skills && person.skills.length > 0 && (
            <div className="mt-1.5">
              <PersonSkills skills={person.skills} maxVisible={2} />
            </div>
          )}
        </div>

        {/* Right: Actions */}
        <div className="shrink-0 flex items-center justify-end">
          <PersonActions actions={person.actions} />
        </div>
      </div>

      {/* ============================================================== */}
      {/* TABLET & MOBILE LAYOUT (Stacked Adaptive Card)                 */}
      {/* Touch-friendly, vertically structured, zero horizontal overflow*/}
      {/* ============================================================== */}
      <div className="flex lg:hidden flex-col p-4 space-y-3">
        {/* Top Header Row: Identity & Actions */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            {onSelect && (
              <input
                type="checkbox"
                checked={isSelected}
                onChange={(e) => onSelect(person.id, e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 text-[#234d39] focus:ring-[#234d39]/30 cursor-pointer mt-1"
              />
            )}
            <PersonIdentity
              name={person.name}
              email={person.email}
              avatarUrl={person.avatarUrl}
            />
          </div>

          <div className="shrink-0">
            <PersonActions actions={person.actions} />
          </div>
        </div>

        {/* Badges Row */}
        <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-2 flex-wrap">
          <PersonStatus
            primaryBadge={person.primaryBadge}
            statusBadge={person.statusBadge}
          />
        </div>

        {/* Metadata Details Grid */}
        <div className="pt-1">
          <PersonMetadata items={person.metadata} />
        </div>

        {/* Skills Tag Cloud */}
        {person.skills && person.skills.length > 0 && (
          <div className="pt-1 border-t border-slate-100">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">
              Skills & Proficiencies
            </span>
            <PersonSkills skills={person.skills} maxVisible={4} />
          </div>
        )}
      </div>
    </div>
  );
};
