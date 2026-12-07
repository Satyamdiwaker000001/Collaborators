import React, { useState, useMemo } from 'react';
import { useAuthStore } from '@/features/auth/authStore';
import { Roles } from '@/types';
import {
  useRecruitmentDrives,
  useRecruitmentApplications,
} from './hooks/useRecruitment';

import {
  RecruitmentSidebar,
  type RecruitmentSection,
} from './components/RecruitmentSidebar';
import { OverviewSection } from './components/sections/OverviewSection';
import { DrivesSection } from './components/sections/DrivesSection';
import { ApplicationsSection } from './components/sections/ApplicationsSection';
import { ScreeningSection } from './components/sections/ScreeningSection';
import { AssessmentSection } from './components/sections/AssessmentSection';
import { EvaluationSection } from './components/sections/EvaluationSection';
import { MeritListSection } from './components/sections/MeritListSection';
import { FinalSelectedSection } from './components/sections/FinalSelectedSection';
import { OnboardingSection } from './components/sections/OnboardingSection';
import { HistorySection } from './components/sections/HistorySection';
import type { RecruitmentDrive, ApplicationItem } from './types';

export const RecruitmentPage: React.FC = () => {
  const { user } = useAuthStore();
  const isAdmin = user?.role === Roles.ADMIN;

  // Active section tab in the drive-centric workspace
  const [activeSection, setActiveSection] = useState<RecruitmentSection>('applications');

  // Shared active drive context preserved across all sections
  const [selectedDriveId, setSelectedDriveId] = useState<string>('');

  const { data: rawDrives = [], isLoading: drivesLoading } = useRecruitmentDrives();
  const drives: RecruitmentDrive[] = Array.isArray(rawDrives)
    ? rawDrives
    : Array.isArray((rawDrives as any)?.data)
    ? (rawDrives as any).data
    : [];

  const { data: rawApplications = [], isLoading: appsLoading } = useRecruitmentApplications();
  const applications: ApplicationItem[] = Array.isArray(rawApplications)
    ? rawApplications
    : Array.isArray((rawApplications as any)?.data)
    ? (rawApplications as any).data
    : [];

  // Partition drives: active pipeline vs expired/closed history
  const { activePipelineDrives, historicalDrives } = useMemo(() => {
    const now = Date.now();
    const active: RecruitmentDrive[] = [];
    const history: RecruitmentDrive[] = [];

    for (const d of drives) {
      const isExpired = Boolean(d.closes_at && new Date(d.closes_at).getTime() <= now);
      if (d.status === 'CLOSED' || d.status === 'ARCHIVED' || isExpired) {
        history.push(d);
      } else {
        active.push(d);
      }
    }

    return { activePipelineDrives: active, historicalDrives: history };
  }, [drives]);

  // Ensure selectedDriveId defaults to first active pipeline drive if unset or expired
  React.useEffect(() => {
    const isStillActive = activePipelineDrives.some((d) => d.id === selectedDriveId);
    if ((!selectedDriveId || !isStillActive) && activePipelineDrives.length > 0) {
      setSelectedDriveId(activePipelineDrives[0].id);
    } else if (activePipelineDrives.length === 0 && selectedDriveId) {
      setSelectedDriveId('');
    }
  }, [activePipelineDrives, selectedDriveId]);

  // Section badge counts
  const counts = useMemo(() => {
    const activeDriveApps = selectedDriveId
      ? applications.filter((a) => a.drive_id === selectedDriveId)
      : applications;

    const screeningCandidates = activeDriveApps.filter(
      (a) => a.status === 'SUBMITTED' || a.status === 'UNDER_REVIEW'
    ).length;

    const assessmentCandidates = activeDriveApps.filter(
      (a) =>
        a.status === 'SHORTLISTED' ||
        a.status === 'ASSESSMENT_PENDING' ||
        a.status === 'ASSESSMENT_COMPLETED' ||
        a.status === 'SELECTED'
    ).length;

    const evaluationCandidates = activeDriveApps.filter(
      (a) =>
        a.status === 'ASSESSMENT_COMPLETED' ||
        a.status === 'SELECTED' ||
        a.assessment_assignments?.some((asm) => asm.assessment_attempts?.length > 0)
    ).length;

    const selectedCandidates = activeDriveApps.filter((a) => a.status === 'SELECTED').length;

    const intakeCandidates = activeDriveApps.filter(
      (a) => a.status === 'SUBMITTED' || a.status === 'UNDER_REVIEW'
    ).length;

    return {
      overview: activePipelineDrives.length,
      drives: activePipelineDrives.length,
      applications: intakeCandidates,
      screening: screeningCandidates,
      assessment: assessmentCandidates,
      evaluation: evaluationCandidates,
      merit: evaluationCandidates,
      selection: selectedCandidates,
      onboarding: selectedCandidates,
      history: historicalDrives.length,
    };
  }, [activePipelineDrives, historicalDrives, applications, selectedDriveId]);

  return (
    <div className="flex flex-col lg:flex-row gap-6 items-start">
      {/* 1. Left Inner Sidebar (Recruitment Management WORKSPACE) */}
      <RecruitmentSidebar
        activeSection={activeSection}
        onSelectSection={setActiveSection}
        counts={counts}
      />

      {/* 2. Right Main Workspace Area */}
      <main className="flex-1 min-w-0 w-full">
        {activeSection === 'overview' && (
          <OverviewSection
            drives={drives}
            applications={applications}
            onNavigate={(sec: any, driveId?: string) => {
              if (driveId) setSelectedDriveId(driveId);
              setActiveSection(sec);
            }}
            isAdmin={isAdmin}
          />
        )}

        {activeSection === 'drives' && (
          <DrivesSection
            drives={activePipelineDrives}
            isLoading={drivesLoading}
            onSelectDrive={setSelectedDriveId}
            onNavigateToApplications={(driveId) => {
              setSelectedDriveId(driveId);
              setActiveSection('applications');
            }}
            isAdmin={isAdmin}
          />
        )}

        {activeSection === 'applications' && (
          <ApplicationsSection
            drives={activePipelineDrives}
            selectedDriveId={selectedDriveId}
            onSelectDrive={setSelectedDriveId}
            applications={applications}
            isLoading={appsLoading}
            onNavigateToAssessments={(driveId) => {
              setSelectedDriveId(driveId);
              setActiveSection('assessment');
            }}
            isAdmin={isAdmin}
            title="Applications"
            description="Manage candidates and applications"
          />
        )}

        {activeSection === 'screening' && (
          <ScreeningSection
            drives={activePipelineDrives}
            selectedDriveId={selectedDriveId}
            onSelectDrive={setSelectedDriveId}
            applications={applications}
            isLoading={appsLoading}
            onNavigateToAssessments={(driveId) => {
              setSelectedDriveId(driveId);
              setActiveSection('assessment');
            }}
            isAdmin={isAdmin}
          />
        )}

        {activeSection === 'assessment' && (
          <AssessmentSection
            drives={activePipelineDrives}
            selectedDriveId={selectedDriveId}
            onSelectDrive={setSelectedDriveId}
            applications={applications}
            isAdmin={isAdmin}
            onNavigateToEvaluation={(driveId) => {
              setSelectedDriveId(driveId);
              setActiveSection('evaluation');
            }}
          />
        )}

        {activeSection === 'evaluation' && (
          <EvaluationSection
            drives={activePipelineDrives}
            selectedDriveId={selectedDriveId}
            onSelectDrive={setSelectedDriveId}
            applications={applications}
            isLoading={appsLoading}
            onNavigateToMerit={(driveId) => {
              setSelectedDriveId(driveId);
              setActiveSection('merit');
            }}
            isAdmin={isAdmin}
          />
        )}

        {activeSection === 'merit' && (
          <MeritListSection
            drives={activePipelineDrives}
            selectedDriveId={selectedDriveId}
            onSelectDrive={setSelectedDriveId}
            applications={applications}
            isLoading={appsLoading}
            onNavigateToSelection={(driveId) => {
              setSelectedDriveId(driveId);
              setActiveSection('selection');
            }}
            isAdmin={isAdmin}
          />
        )}

        {activeSection === 'selection' && (
          <FinalSelectedSection
            drives={activePipelineDrives}
            selectedDriveId={selectedDriveId}
            onSelectDrive={setSelectedDriveId}
            applications={applications}
            isLoading={appsLoading}
            isAdmin={isAdmin}
          />
        )}

        {activeSection === 'onboarding' && (
          <OnboardingSection
            drives={activePipelineDrives}
            selectedDriveId={selectedDriveId}
            applications={applications}
            isAdmin={isAdmin}
          />
        )}

        {activeSection === 'history' && (
          <HistorySection
            drives={historicalDrives}
            applications={applications}
            isLoading={drivesLoading}
            onSelectDrive={setSelectedDriveId}
            onNavigateToApplications={(driveId) => {
              setSelectedDriveId(driveId);
              setActiveSection('applications');
            }}
          />
        )}
      </main>
    </div>
  );
};
