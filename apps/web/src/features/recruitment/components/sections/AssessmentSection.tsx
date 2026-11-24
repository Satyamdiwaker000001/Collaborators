import React from 'react';
import type { RecruitmentDrive, ApplicationItem } from '../../types';
import { DriveAssessmentManagement } from '../DriveAssessmentManagement';

interface AssessmentSectionProps {
  drives: RecruitmentDrive[];
  selectedDriveId: string;
  onSelectDrive: (driveId: string) => void;
  applications: ApplicationItem[];
  isAdmin: boolean;
  onNavigateToEvaluation: (driveId: string) => void;
}

export const AssessmentSection: React.FC<AssessmentSectionProps> = ({
  drives,
  selectedDriveId,
  applications,
  onNavigateToEvaluation,
}) => {
  return (
    <div className="space-y-5">
      <DriveAssessmentManagement
        drives={drives}
        allApplications={applications}
        onBackToOverview={() => onNavigateToEvaluation(selectedDriveId)}
      />
    </div>
  );
};
