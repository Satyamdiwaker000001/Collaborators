export const RateLimitConfig = {
  generalApi: { limit: 120, windowSeconds: 60 },
  authLogin: { limit: 10, windowSeconds: 60 },
  candidateSession: { limit: 10, windowSeconds: 60 },
  codeExecution: { limit: 15, windowSeconds: 60 },
  assessmentSubmission: { limit: 5, windowSeconds: 60 },
  invigilationEvents: { limit: 300, windowSeconds: 60 },
  fileUpload: { limit: 20, windowSeconds: 60 },
  adminSensitive: { limit: 30, windowSeconds: 60 },
} as const;
