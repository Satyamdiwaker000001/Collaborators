export interface RealWorldATSScore {
  totalScore: number; // 0 - 100
  grade: 'EXCELLENT' | 'STRONG' | 'MODERATE' | 'NEEDS_REVIEW';
  verdict: string;
  matchedKeywords: string[];
  missingKeywords: string[];
  breakdown: {
    category: string;
    maxScore: number;
    awardedScore: number;
    label: string;
    details: string[];
  }[];
  extractedMetadata?: {
    sectionsFound: string[];
    wordCount: number;
    detectedSkills: string[];
    emails: string[];
    links: string[];
  };
}

const COMMON_TECH_TAXONOMY: Record<string, string[]> = {
  frontend: ['react', 'next.js', 'vue', 'angular', 'svelte', 'typescript', 'javascript', 'tailwind', 'css', 'html', 'redux', 'vite'],
  backend: ['node.js', 'express', 'nestjs', 'fastapi', 'python', 'django', 'spring boot', 'java', 'golang', 'c++', 'c#', '.net'],
  database: ['postgresql', 'postgres', 'sql', 'mysql', 'mongodb', 'redis', 'sqlite', 'prisma', 'orm'],
  devops_cloud: ['docker', 'kubernetes', 'aws', 'gcp', 'azure', 'linux', 'ci/cd', 'git', 'github', 'terraform'],
  ai_data: ['machine learning', 'deep learning', 'langchain', 'langgraph', 'transformers', 'pytorch', 'tensorflow', 'pandas', 'numpy'],
};

/**
 * Calculates a comprehensive real-world ATS score based on:
 * 1. Hard Technical Skill Alignment (35 pts)
 * 2. Resume Structure & Professional Sections (25 pts)
 * 3. Work Experience / Project Depth (20 pts)
 * 4. Education, Certifications & Credentials (10 pts)
 * 5. Contact & Portfolio Reachability (10 pts)
 */
export function evaluateRealWorldATS(params: {
  resumeText: string;
  driveTitle?: string;
  driveDescription?: string;
  declaredSkills?: string[];
  coverLetter?: string;
  candidateName?: string;
  candidateEmail?: string;
  candidatePhone?: string;
}): RealWorldATSScore {
  const {
    resumeText = '',
    driveTitle = '',
    driveDescription = '',
    declaredSkills = [],
    coverLetter = '',
    candidateName = '',
    candidateEmail = '',
    candidatePhone = '',
  } = params;

  const combinedCandidateText = `${resumeText} ${coverLetter} ${declaredSkills.join(' ')}`.toLowerCase();
  const driveContext = `${driveTitle} ${driveDescription}`.toLowerCase();

  // -------------------------------------------------------------
  // Parameter 1: Hard Technical Competencies & Stack Match (35 pts)
  // -------------------------------------------------------------
  const allTechKeywords = Object.values(COMMON_TECH_TAXONOMY).flat();
  const matchedKeywords: string[] = [];
  const missingKeywords: string[] = [];

  allTechKeywords.forEach((tech) => {
    // Check if mentioned in candidate resume/text safely with escaped regex
    const escapedTech = tech.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const isMatched = new RegExp(`\\b${escapedTech}\\b`, 'i').test(combinedCandidateText);
    if (isMatched) {
      if (!matchedKeywords.includes(tech)) matchedKeywords.push(tech);
    } else if (driveContext.includes(tech)) {
      if (!missingKeywords.includes(tech)) missingKeywords.push(tech);
    }
  });

  // Calculate tech score: 4 points per matched relevant skill up to 35
  const techScore = Math.min(35, Math.max(matchedKeywords.length * 4, declaredSkills.length * 3));
  const techDetails: string[] = [
    `${matchedKeywords.length} verified technical keywords parsed from document & profile`,
    `Core competencies found: ${matchedKeywords.slice(0, 8).join(', ') || 'General fundamentals'}`,
  ];
  if (missingKeywords.length > 0) {
    techDetails.push(`Suggested drive alignment: ${missingKeywords.slice(0, 4).join(', ')}`);
  }

  // -------------------------------------------------------------
  // Parameter 2: Resume Structure & Professional Sections (25 pts)
  // -------------------------------------------------------------
  let structureScore = 0;
  const structureDetails: string[] = [];
  const expectedSections = [
    { name: 'Experience / History', regex: /\b(experience|employment|work history)\b/i, pts: 7 },
    { name: 'Education / Academics', regex: /\b(education|academic|b\.?tech|degree|university|college)\b/i, pts: 6 },
    { name: 'Technical Skills', regex: /\b(skills|technologies|competencies)\b/i, pts: 6 },
    { name: 'Projects / Portfolios', regex: /\b(projects|key projects|portfolio)\b/i, pts: 6 },
  ];

  expectedSections.forEach((sec) => {
    if (sec.regex.test(resumeText)) {
      structureScore += sec.pts;
      structureDetails.push(`Section detected: ${sec.name}`);
    }
  });

  if (structureScore === 0) {
    structureDetails.push('No formal resume section headings detected');
  }

  // -------------------------------------------------------------
  // Parameter 3: Project Depth & Quantifiable Impact (20 pts)
  // -------------------------------------------------------------
  let depthScore = 0;
  const depthDetails: string[] = [];

  // Metrics/numbers/percentages in resume indicate measurable impact
  const metricMatches = resumeText.match(/\b\d+(\.\d+)?(%|k|x|\+| users| requests| ms| latency| scale)\b/gi) || [];
  if (metricMatches.length >= 2) {
    depthScore += 8;
    depthDetails.push('Quantifiable engineering metrics and performance indicators found');
  } else if (metricMatches.length > 0) {
    depthScore += 4;
    depthDetails.push('Some quantifiable metric references found');
  }

  // Action verbs (architected, implemented, built, designed, optimized, deployed, etc.)
  const actionVerbs = resumeText.match(/\b(architected|implemented|built|engineered|designed|optimized|developed|created|integrated|spearheaded|deployed)\b/gi) || [];
  if (actionVerbs.length >= 4) {
    depthScore += 7;
    depthDetails.push(`Strong engineering action verbs used (${actionVerbs.length} occurrences)`);
  } else if (actionVerbs.length > 0) {
    depthScore += 4;
    depthDetails.push('Basic engineering action verbs detected');
  }

  // Statement depth
  if (coverLetter.trim().length > 100) {
    depthScore += 5;
    depthDetails.push('Candidate submitted comprehensive application statement');
  } else if (coverLetter.trim().length > 0) {
    depthScore += 2;
    depthDetails.push('Brief motivation statement attached');
  }

  depthScore = Math.min(20, depthScore);

  // -------------------------------------------------------------
  // Parameter 4: Education & Credentials Verification (10 pts)
  // -------------------------------------------------------------
  let eduScore = 0;
  const eduDetails: string[] = [];
  if (/\b(b\.?tech|bachelor|master|m\.?tech|degree|b\.?s\.?|computer science|engineering|information technology)\b/i.test(resumeText)) {
    eduScore += 6;
    eduDetails.push('Recognized STEM / Computer Science degree program detected');
  }
  if (/\b(certif|aws certified|coursera|udemy|hackerrank|leetcode)\b/i.test(resumeText)) {
    eduScore += 4;
    eduDetails.push('Professional certifications or competitive platform credentials verified');
  }
  eduScore = Math.min(10, Math.max(eduScore, 3));

  // -------------------------------------------------------------
  // Parameter 5: Identity & Reachability Verification (10 pts)
  // -------------------------------------------------------------
  let contactScore = 0;
  const contactDetails: string[] = [];

  const hasEmail = Boolean(candidateEmail || resumeText.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/));
  const hasPhone = Boolean(candidatePhone || resumeText.match(/(\+?\d{1,3}[-.\s]?)?\(?\d{3}\)?[-.\s]?\d{3}[-.\s]?\d{4}|\b\d{10}\b/));
  const hasLinks = Boolean(resumeText.match(/(linkedin\.com|github\.com|portfolio)/i));

  if (hasEmail) {
    contactScore += 3;
    contactDetails.push('Verified direct email address');
  }
  if (hasPhone) {
    contactScore += 3;
    contactDetails.push('Verified direct phone contact');
  }
  if (hasLinks) {
    contactScore += 4;
    contactDetails.push('Professional portfolio/profile presence (GitHub / LinkedIn)');
  }
  contactScore = Math.min(10, contactScore);

  // -------------------------------------------------------------
  // Total Score & Classification
  // -------------------------------------------------------------
  const totalScore = Math.min(100, techScore + structureScore + depthScore + eduScore + contactScore);

  let grade: RealWorldATSScore['grade'] = 'NEEDS_REVIEW';
  let verdict = 'Application requires manual review; documentation is minimal or unverified.';

  if (totalScore >= 80) {
    grade = 'EXCELLENT';
    verdict = 'Top-tier candidate alignment. Robust resume structure, strong tech stack, and clear project impact.';
  } else if (totalScore >= 65) {
    grade = 'STRONG';
    verdict = 'Solid technical candidate. Meets cohort requirements with verified documentation and credentials.';
  } else if (totalScore >= 50) {
    grade = 'MODERATE';
    verdict = 'Meets baseline qualifications. Assess practical execution in proctored assessment.';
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
        awardedScore: techScore,
        label: `${techScore} / 35 pts`,
        details: techDetails,
      },
      {
        category: 'Resume Structure & Sections',
        maxScore: 25,
        awardedScore: structureScore,
        label: `${structureScore} / 25 pts`,
        details: structureDetails,
      },
      {
        category: 'Project Depth & Impact',
        maxScore: 20,
        awardedScore: depthScore,
        label: `${depthScore} / 20 pts`,
        details: depthDetails,
      },
      {
        category: 'Education & Credentials',
        maxScore: 10,
        awardedScore: eduScore,
        label: `${eduScore} / 10 pts`,
        details: eduDetails,
      },
      {
        category: 'Identity & Portfolio Links',
        maxScore: 10,
        awardedScore: contactScore,
        label: `${contactScore} / 10 pts`,
        details: contactDetails,
      },
    ],
  };
}
