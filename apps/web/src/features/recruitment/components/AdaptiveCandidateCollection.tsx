import React, { useMemo } from 'react';
import type { ApplicationItem, RecruitmentDrive } from '../types';
import {
  AdaptivePersonCollection,
  type AdaptivePersonData,
  type FilterOption,
} from '@/components/person';
import { Eye, Calendar, Briefcase, Award } from 'lucide-react';

interface AdaptiveCandidateCollectionProps {
  applications: ApplicationItem[];
  drives: RecruitmentDrive[];
  isLoading?: boolean;
  search: string;
  onSearchChange: (val: string) => void;
  driveFilter: string;
  onDriveFilterChange: (val: string) => void;
  statusFilter: string;
  onStatusFilterChange: (val: string) => void;
  onSelectApplication: (app: ApplicationItem) => void;
  onResetFilters: () => void;
}

export const AdaptiveCandidateCollection: React.FC<AdaptiveCandidateCollectionProps> = ({
  applications,
  drives,
  isLoading = false,
  search,
  onSearchChange,
  driveFilter,
  onDriveFilterChange,
  statusFilter,
  onStatusFilterChange,
  onSelectApplication,
  onResetFilters,
}) => {
  // Convert ApplicationItem to AdaptivePersonData
  const adaptiveCandidates: AdaptivePersonData[] = useMemo(() => {
    return applications.map((app) => {
      const getStatusBadgeVariant = (status: string) => {
        switch (status) {
          case 'SELECTED':
            return 'success' as const;
          case 'SHORTLISTED':
          case 'ASSESSMENT_COMPLETED':
            return 'primary' as const;
          case 'UNDER_REVIEW':
          case 'ASSESSMENT_PENDING':
            return 'warning' as const;
          case 'REJECTED':
          case 'NOT_SELECTED':
            return 'danger' as const;
          default:
            return 'default' as const;
        }
      };

      const score = app.assessment_assignments?.[0]?.assessment_attempts?.[0]?.score;

      return {
        id: app.id,
        variant: 'candidate',
        name: app.candidates?.full_name || 'Candidate Applicant',
        email: app.candidates?.email || '—',
        avatarUrl: null,
        primaryBadge: {
          label: app.recruitment_drives?.name || 'Recruitment Drive',
          variant: 'outline' as const,
        },
        statusBadge: {
          label: app.status.replace(/_/g, ' '),
          variant: getStatusBadgeVariant(app.status),
        },
        metadata: [
          {
            label: 'Applied',
            value: app.submitted_at
              ? new Date(app.submitted_at).toLocaleDateString('en-US', {
                  month: 'short',
                  day: 'numeric',
                  year: 'numeric',
                })
              : '—',
            icon: <Calendar className="w-3.5 h-3.5" />,
          },
          {
            label: 'Drive',
            value: app.recruitment_drives?.name || 'General',
            icon: <Briefcase className="w-3.5 h-3.5" />,
          },
          ...(score !== undefined && score !== null
            ? [
                {
                  label: 'Score',
                  value: `${score} pts`,
                  icon: <Award className="w-3.5 h-3.5 text-[#234d39]" />,
                },
              ]
            : []),
        ],
        skills: (app.candidates?.candidate_skills || []).map((cs) => ({
          name: cs.skills?.name || 'Skill',
          proficiency: cs.proficiency,
        })),
        actions: [
          {
            id: 'inspect',
            label: 'Inspect Application',
            icon: <Eye className="w-3.5 h-3.5" />,
            onClick: () => onSelectApplication(app),
            variant: 'primary',
          },
        ],
      };
    });
  }, [applications, onSelectApplication]);

  const filters: FilterOption[] = [
    {
      id: 'drive',
      label: 'Drive',
      value: driveFilter === 'ALL' ? '' : driveFilter,
      onChange: (val) => onDriveFilterChange(val || 'ALL'),
      options: drives.map((d) => ({ label: d.name, value: d.id })),
    },
    {
      id: 'status',
      label: 'Status',
      value: statusFilter === 'ALL' ? '' : statusFilter,
      onChange: (val) => onStatusFilterChange(val || 'ALL'),
      options: [
        { label: 'Submitted', value: 'SUBMITTED' },
        { label: 'Under Review', value: 'UNDER_REVIEW' },
        { label: 'Shortlisted', value: 'SHORTLISTED' },
        { label: 'Assessment Pending', value: 'ASSESSMENT_PENDING' },
        { label: 'Assessment Done', value: 'ASSESSMENT_COMPLETED' },
        { label: 'Selected', value: 'SELECTED' },
        { label: 'Rejected', value: 'REJECTED' },
      ],
    },
  ];

  const isFiltered = Boolean(search || driveFilter !== 'ALL' || statusFilter !== 'ALL');

  return (
    <div className="space-y-4">
      <AdaptivePersonCollection
        title="Candidate Applications Registry"
        description="Searchable repository of all candidate submissions with adaptive responsive presentation"
        items={adaptiveCandidates}
        isLoading={isLoading}
        search={search}
        onSearchChange={onSearchChange}
        searchPlaceholder="Candidate name, email..."
        filters={filters}
        onResetFilters={onResetFilters}
        isFiltered={isFiltered}
        emptyTitle="No candidate applications match"
        emptyDescription={
          isFiltered
            ? 'No candidate applications match your current filters. Try resetting search or status filters.'
            : 'Applications received from public drive application portals appear here.'
        }
        emptyActionLabel={isFiltered ? 'Reset Filters' : undefined}
        onEmptyAction={isFiltered ? onResetFilters : undefined}
      />
    </div>
  );
};
