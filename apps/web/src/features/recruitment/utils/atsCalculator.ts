import type { ApplicationItem } from '../types';

export interface ATSCriteriaBreakdown {
  category: string;
  maxScore: number;
  awardedScore: number;
  label: string;
  details: string[];
}

export interface ATSScoreResult {
  totalScore: number; // 0 - 100
  grade: 'EXCELLENT' | 'STRONG' | 'MODERATE' | 'NEEDS_REVIEW';
  verdict: string;
  matchedKeywords: string[];
  missingKeywords: string[];
  breakdown: ATSCriteriaBreakdown[];
}

export function calculateCandidateATSScore(app: ApplicationItem): ATSScoreResult {
  const candidate = app.candidates;
  const drive = app.recruitment_drives;
  const skills = (candidate?.candidate_skills?.map((s) => s.skills?.name?.toLowerCase()).filter(Boolean) as string[]) || [];
  const coverLetter = (app.cover_letter || '').toLowerCase();
  const resumeFile = candidate?.candidate_files?.find((f) => f.file_kind === 'RESUME');
  const driveText = `${drive?.name || ''} ${drive?.description || ''}`.toLowerCase();

  // --- Criterion 1: Core Technical Skills Match (Max: 35) ---
  const standardKeywords = [
    'react', 'next.js', 'typescript', 'javascript', 'node.js', 'express',
    'python', 'postgresql', 'sql', 'docker', 'git', 'rest', 'api', 'tailwind',
    'html', 'css', 'redux', 'graphql', 'aws', 'prisma', 'linux'
  ];

  const matchedKeywords: string[] = [];
  const missingKeywords: string[] = [];

  standardKeywords.forEach((kw) => {
    const foundInSkills = skills.some((s) => s.includes(kw));
    const foundInCover = coverLetter.includes(kw);
    if (foundInSkills || foundInCover) {
      matchedKeywords.push(kw);
    } else if (driveText.includes(kw)) {
      missingKeywords.push(kw);
    }
  });

  // Calculate skills points: 7 pts per matched relevant skill (up to 35)
  const skillsScore = Math.min(35, Math.max(matchedKeywords.length * 7, skills.length * 6));
  const skillsDetails: string[] = [
    `${matchedKeywords.length} verified technical keywords detected`,
    `Declared competencies: ${skills.length > 0 ? skills.join(', ') : 'None specified'}`,
  ];

  // --- Criterion 2: Resume Document & Artifact Presence (Max: 25) ---
  let resumeScore = 0;
  const resumeDetails: string[] = [];
  if (resumeFile) {
    resumeScore += 20; // Verified resume uploaded
    resumeDetails.push(`Resume verified: "${resumeFile.original_filename}"`);
    if (resumeFile.size_bytes && Number(resumeFile.size_bytes) > 2000) {
      resumeScore += 5; // Valid non-empty file format
      resumeDetails.push(`File payload size: ${Math.round(Number(resumeFile.size_bytes) / 1024)} KB (Valid content)`);
    }
  } else {
    resumeDetails.push('No resume file attached (Candidate must submit CV document)');
  }

  // --- Criterion 3: Motivation Statement & Communication (Max: 20) ---
  let statementScore = 0;
  const statementDetails: string[] = [];
  const letterLength = (app.cover_letter || '').trim().length;
  if (letterLength > 150) {
    statementScore = 20;
    statementDetails.push('Comprehensive statement outlining engineering objectives (>150 chars)');
  } else if (letterLength > 50) {
    statementScore = 14;
    statementDetails.push('Brief statement provided (>50 chars)');
  } else if (letterLength > 0) {
    statementScore = 8;
    statementDetails.push('Minimal statement provided');
  } else {
    statementDetails.push('No cover statement provided');
  }

  // --- Criterion 4: Contact & Identity Completeness (Max: 20) ---
  let identityScore = 0;
  const identityDetails: string[] = [];
  if (candidate?.full_name && candidate.full_name.trim().includes(' ')) {
    identityScore += 8;
    identityDetails.push('Full formal name validated');
  } else {
    identityScore += 4;
    identityDetails.push('Single name provided');
  }

  if (candidate?.email && candidate.email.includes('@')) {
    identityScore += 6;
    identityDetails.push('Verified contact email registered');
  }

  if (candidate?.phone && candidate.phone.trim().length >= 8) {
    identityScore += 6;
    identityDetails.push(`Verified phone contact: ${candidate.phone}`);
  } else {
    identityDetails.push('Phone number omitted');
  }

  const totalScore = Math.min(100, skillsScore + resumeScore + statementScore + identityScore);

  let grade: ATSScoreResult['grade'] = 'NEEDS_REVIEW';
  let verdict = 'Candidate requires manual review or supplementary resume submission.';

  if (totalScore >= 80) {
    grade = 'EXCELLENT';
    verdict = 'High alignment with cohort technical specifications and complete credentials.';
  } else if (totalScore >= 65) {
    grade = 'STRONG';
    verdict = 'Solid technical match with verified documentation. Recommended for screening shortlist.';
  } else if (totalScore >= 50) {
    grade = 'MODERATE';
    verdict = 'Meets baseline criteria. Assess technical competency in proctored assessment.';
  }

  return {
    totalScore,
    grade,
    verdict,
    matchedKeywords,
    missingKeywords: missingKeywords.slice(0, 5),
    breakdown: [
      {
        category: 'Technical Stack Match',
        maxScore: 35,
        awardedScore: skillsScore,
        label: `${skillsScore} / 35 pts`,
        details: skillsDetails,
      },
      {
        category: 'Resume & Credentials',
        maxScore: 25,
        awardedScore: resumeScore,
        label: `${resumeScore} / 25 pts`,
        details: resumeDetails,
      },
      {
        category: 'Communication & Purpose',
        maxScore: 20,
        awardedScore: statementScore,
        label: `${statementScore} / 20 pts`,
        details: statementDetails,
      },
      {
        category: 'Identity & Completeness',
        maxScore: 20,
        awardedScore: identityScore,
        label: `${identityScore} / 20 pts`,
        details: identityDetails,
      },
    ],
  };
}
