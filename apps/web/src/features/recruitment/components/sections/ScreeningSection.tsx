import React from 'react';
import type { RecruitmentDrive, ApplicationItem } from '../../types';
import { ApplicationsSection } from './ApplicationsSection';

interface ScreeningSectionProps {
  drives: RecruitmentDrive[];
  selectedDriveId: string;
  onSelectDrive: (driveId: string) => void;
  applications: ApplicationItem[];
  isLoading: boolean;
  onNavigateToAssessments: (driveId: string) => void;
  isAdmin: boolean;
}

export const ScreeningSection: React.FC<ScreeningSectionProps> = (props) => {
  return (
    <ApplicationsSection
      {...props}
      title="Candidate Screening"
      description="Screen candidate profiles, inspect resumes, and decide shortlisting before exam assignment"
      initialFilter="ALL"
    />
  );
};
