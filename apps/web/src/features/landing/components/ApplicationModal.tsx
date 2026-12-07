import React, { useState, useRef } from 'react';
import {
  X,
  Send,
  Sparkles,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Building2,
  GraduationCap,
  Mail,
  User,
  Phone,
  BookOpen,
  UploadCloud,
  FileText,
  Trash2,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { useSubmitCandidateApplication } from '../hooks/usePublicRecruitment';
import type { PublicRecruitmentDrive, SubmitApplicationResponse } from '@/services/api/publicRecruitmentService';

interface ApplicationModalProps {
  drive: PublicRecruitmentDrive | null;
  isOpen: boolean;
  onClose: () => void;
}

export const ApplicationModal: React.FC<ApplicationModalProps> = ({
  drive,
  isOpen,
  onClose,
}) => {
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [institution, setInstitution] = useState('');
  const [qualification, setQualification] = useState('');
  const [fieldOfStudy, setFieldOfStudy] = useState('');
  const [gradYear, setGradYear] = useState('');
  const [skillsInput, setSkillsInput] = useState('');
  const [coverLetter, setCoverLetter] = useState('');
  const [resumeFile, setResumeFile] = useState<{
    filename: string;
    mimeType: string;
    base64Data: string;
    sizeKb: number;
  } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [submittedData, setSubmittedData] = useState<SubmitApplicationResponse | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const { mutate: submitApp, isPending } = useSubmitCandidateApplication();

  if (!isOpen || !drive) return null;

  const handleReset = () => {
    setFullName('');
    setEmail('');
    setPhone('');
    setInstitution('');
    setQualification('');
    setFieldOfStudy('');
    setGradYear('');
    setSkillsInput('');
    setCoverLetter('');
    setResumeFile(null);
    setSubmittedData(null);
    setErrorMessage(null);
    onClose();
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      setErrorMessage('Resume file size must be less than 5 MB.');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const base64Data = reader.result as string;
      setResumeFile({
        filename: file.name,
        mimeType: file.type || 'application/pdf',
        base64Data,
        sizeKb: Math.round(file.size / 1024),
      });
      setErrorMessage(null);
    };
    reader.onerror = () => {
      setErrorMessage('Failed to read resume file.');
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    if (!fullName.trim() || !email.trim()) {
      setErrorMessage('Full name and email are mandatory.');
      return;
    }

    const skills = skillsInput
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    submitApp(
      {
        driveId: drive.id,
        payload: {
          fullName: fullName.trim(),
          email: email.trim().toLowerCase(),
          phone: phone.trim() || null,
          coverLetter: coverLetter.trim() || null,
          education: institution.trim()
            ? {
                institution: institution.trim(),
                qualification: qualification.trim() || null,
                fieldOfStudy: fieldOfStudy.trim() || null,
                endYear: gradYear ? parseInt(gradYear, 10) : null,
              }
            : null,
          skills,
          resume: resumeFile
            ? {
                filename: resumeFile.filename,
                mimeType: resumeFile.mimeType,
                base64Data: resumeFile.base64Data,
              }
            : null,
        },
      },
      {
        onSuccess: (data) => {
          setSubmittedData(data);
        },
        onError: (err: any) => {
          const msg =
            err.response?.data?.error?.message ||
            err.message ||
            'Failed to submit application. Please check your inputs and try again.';
          setErrorMessage(msg);
        },
      }
    );
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs overflow-y-auto">
      <div className="relative w-full max-w-2xl rounded-2xl border border-sky-100 bg-white p-6 sm:p-8 shadow-2xl transition-all my-8 max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="flex items-start justify-between pb-4 border-b border-slate-100">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-sky-50 text-[#234d39] border border-sky-200">
                Live Recruitment Drive
              </span>
            </div>
            <h2 className="text-xl font-black text-slate-900 mt-1">{drive.name}</h2>
            <p className="text-xs text-slate-500 font-medium mt-0.5">
              Submit your candidate application directly to the Collaborators engineering and mentorship panel.
            </p>
          </div>
          <button
            onClick={handleReset}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition-colors"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="flex-1 overflow-y-auto py-4 pr-1">
          {submittedData ? (
            <div className="p-8 text-center space-y-4 rounded-2xl bg-emerald-50/70 border border-emerald-200">
              <div className="inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-700 shadow-xs">
                <CheckCircle2 className="h-8 w-8" />
              </div>
              <h3 className="text-xl font-black text-slate-900">Application Received!</h3>
              <p className="text-xs text-slate-600 max-w-md mx-auto leading-relaxed">
                Thank you, <strong className="text-slate-800">{submittedData.candidateName}</strong>! Your application for{' '}
                <strong className="text-slate-800">{submittedData.driveName}</strong> has been registered successfully.
              </p>
              <div className="p-3.5 rounded-xl bg-white border border-emerald-200/80 text-xs text-left max-w-md mx-auto space-y-1.5">
                <div className="flex justify-between text-slate-600">
                  <span className="font-bold">Application ID:</span>
                  <code className="text-slate-800 font-mono font-bold">{submittedData.applicationId}</code>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span className="font-bold">Status:</span>
                  <span className="font-bold text-emerald-700 uppercase tracking-wider text-[10px]">
                    {submittedData.status}
                  </span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span className="font-bold">Registered Email:</span>
                  <span className="text-slate-800">{submittedData.email}</span>
                </div>
              </div>
              <p className="text-[11px] text-slate-500 font-medium">
                Our mentorship and engineering board reviews submissions continuously. If shortlisted, you will receive an invitation to the restricted Candidate Exam Portal.
              </p>
              <div className="pt-2">
                <Button onClick={handleReset} className="bg-[#234d39] hover:bg-[#1a3b2c] text-white font-bold">
                  Done
                </Button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              {errorMessage && (
                <div className="flex items-center gap-2.5 p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-xs font-medium text-rose-700">
                  <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
                  <span>{errorMessage}</span>
                </div>
              )}

              {/* Personal Details */}
              <div className="space-y-3">
                <h4 className="text-xs font-black uppercase tracking-wider text-slate-400">
                  1. Candidate Identity
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-bold text-slate-700">Full Name *</label>
                    <Input
                      required
                      placeholder="e.g. Alex Morgan"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      leftIcon={<User className="w-4 h-4 text-slate-400" />}
                      className="mt-1"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-bold text-slate-700">Email Address *</label>
                    <Input
                      required
                      type="email"
                      placeholder="alex.morgan@example.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      leftIcon={<Mail className="w-4 h-4 text-slate-400" />}
                      className="mt-1"
                    />
                  </div>
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-700">Phone Number</label>
                  <Input
                    placeholder="+1 (555) 000-0000"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    leftIcon={<Phone className="w-4 h-4 text-slate-400" />}
                    className="mt-1"
                  />
                </div>
              </div>

              {/* Academic Background */}
              <div className="space-y-3 pt-2 border-t border-slate-100">
                <h4 className="text-xs font-black uppercase tracking-wider text-slate-400">
                  2. Academic & University Background
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-bold text-slate-700">Institution / University</label>
                    <Input
                      placeholder="e.g. State University"
                      value={institution}
                      onChange={(e) => setInstitution(e.target.value)}
                      leftIcon={<Building2 className="w-4 h-4 text-slate-400" />}
                      className="mt-1"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-bold text-slate-700">Degree / Qualification</label>
                    <Input
                      placeholder="e.g. B.S. in Computer Science"
                      value={qualification}
                      onChange={(e) => setQualification(e.target.value)}
                      leftIcon={<GraduationCap className="w-4 h-4 text-slate-400" />}
                      className="mt-1"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-bold text-slate-700">Field of Study</label>
                    <Input
                      placeholder="Software Engineering, AI, Systems"
                      value={fieldOfStudy}
                      onChange={(e) => setFieldOfStudy(e.target.value)}
                      leftIcon={<BookOpen className="w-4 h-4 text-slate-400" />}
                      className="mt-1"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-bold text-slate-700">Graduation Year</label>
                    <Input
                      type="number"
                      placeholder="2026"
                      value={gradYear}
                      onChange={(e) => setGradYear(e.target.value)}
                      className="mt-1"
                    />
                  </div>
                </div>
              </div>

              {/* Skills & Statement */}
              <div className="space-y-3 pt-2 border-t border-slate-100">
                <h4 className="text-xs font-black uppercase tracking-wider text-slate-400">
                  3. Technical Competencies & Statement
                </h4>
                <div>
                  <label className="text-xs font-bold text-slate-700">
                    Core Technical Skills (comma separated)
                  </label>
                  <Input
                    placeholder="React, TypeScript, Node.js, PostgreSQL, Docker"
                    value={skillsInput}
                    onChange={(e) => setSkillsInput(e.target.value)}
                    leftIcon={<Sparkles className="w-4 h-4 text-amber-500" />}
                    className="mt-1"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-700">
                    Why are you interested in joining Collaborators?
                  </label>
                  <textarea
                    rows={3}
                    placeholder="Briefly describe your programming experience, project interests, and what you aim to achieve..."
                    value={coverLetter}
                    onChange={(e) => setCoverLetter(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-200 p-3 text-xs font-medium text-slate-800 placeholder-slate-400 focus:border-[#234d39] focus:outline-hidden"
                  />
                </div>
              </div>

              {/* 4. Resume & Curriculum Vitae Upload */}
              <div className="space-y-3 pt-2 border-t border-slate-100">
                <h4 className="text-xs font-black uppercase tracking-wider text-slate-400">
                  4. Candidate Resume Document (.PDF Only)
                </h4>

                <input
                  type="file"
                  ref={fileInputRef}
                  accept=".pdf,application/pdf"
                  onChange={handleFileChange}
                  className="hidden"
                />

                {resumeFile ? (
                  <div className="flex items-center justify-between p-3.5 rounded-xl border border-sky-200 bg-sky-50/70">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="p-2 rounded-lg bg-sky-100 text-[#234d39] shrink-0">
                        <FileText className="w-5 h-5" />
                      </div>
                      <div className="min-w-0">
                        <span className="text-xs font-bold text-slate-900 block truncate">
                          {resumeFile.filename}
                        </span>
                        <span className="text-[11px] text-slate-500 font-medium">
                          {resumeFile.sizeKb} KB • PDF Document Ready for ATS Screening
                        </span>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => setResumeFile(null)}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                      title="Remove file"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ) : (
                  <div
                    onClick={() => fileInputRef.current?.click()}
                    className="flex flex-col items-center justify-center p-5 rounded-2xl border-2 border-dashed border-slate-200 bg-slate-50/80 hover:bg-slate-50 hover:border-[#234d39] transition-all cursor-pointer group"
                  >
                    <div className="p-2.5 rounded-xl bg-white border border-slate-200 text-slate-500 group-hover:text-[#234d39] group-hover:border-[#b7c9bd] transition-colors shadow-xs mb-2">
                      <UploadCloud className="w-6 h-6" />
                    </div>
                    <span className="text-xs font-bold text-slate-800">
                      Upload Resume Document (.PDF)
                    </span>
                    <span className="text-[11px] text-slate-400 font-medium mt-0.5">
                      Only .pdf files with genuine resume content • Max 5MB
                    </span>
                  </div>
                )}
              </div>

              {/* Notice Banner */}
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80 text-[11px] text-slate-500 leading-relaxed">
                By submitting this application, your profile will be evaluated by authorized Administrators and Mentors. Candidate accounts are isolated from the internal dashboard until formal selection and provisioning.
              </div>

              {/* Footer CTA */}
              <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100">
                <Button type="button" variant="outline" size="sm" onClick={handleReset} disabled={isPending}>
                  Cancel
                </Button>
                <Button
                  type="submit"
                  size="sm"
                  disabled={isPending || !fullName.trim() || !email.trim()}
                  className="bg-[#234d39] hover:bg-[#1a3b2c] text-white font-bold gap-2"
                >
                  {isPending ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Submitting Application...
                    </>
                  ) : (
                    <>
                      <Send className="w-4 h-4" />
                      Submit Application
                    </>
                  )}
                </Button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
