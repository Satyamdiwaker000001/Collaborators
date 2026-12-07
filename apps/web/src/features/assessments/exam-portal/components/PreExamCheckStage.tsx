import React, { useState } from 'react';
import { Calendar, LogOut } from 'lucide-react';
import type { CandidateExamViewData } from '@/types';
import type { SystemCheckStatus } from '../types';
import { SystemCompatibilityModal } from './SystemCompatibilityModal';

interface PreExamCheckStageProps {
  examData: CandidateExamViewData;
  videoRef: React.RefObject<HTMLVideoElement | null>;
  systemCheck: SystemCheckStatus;
  onRequestDevices: () => void;
  onStartExam: () => void;
  onLogout?: () => void;
}

type RightTab = 'instructions' | 'sections' | 'proctoring' | 'confirmation';

export const PreExamCheckStage: React.FC<PreExamCheckStageProps> = ({
  examData,
  videoRef,
  systemCheck,
  onRequestDevices,
  onStartExam,
  onLogout,
}) => {
  const [activeTab, setActiveTab] = useState<RightTab>('instructions');
  const [showCompatModal, setShowCompatModal] = useState(false);

  const canStart = systemCheck.camera === 'GRANTED' && systemCheck.networkOnline;
  const startDate = (examData as any).startedAt ? new Date((examData as any).startedAt) : new Date();
  const formattedSchedule = startDate.toLocaleString('en-US', {
    weekday: 'short',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });

  return (
    <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 relative">
      {/* LEFT PANEL (#eef1eb): Title, Date Pill, Divider Stats, Start Test, Compatibility, Logout */}
      <section className="relative lg:col-span-5 bg-[#eef1eb] border-b lg:border-b-0 lg:border-r border-slate-200/80 px-8 py-10 sm:px-12 lg:px-14 flex flex-col justify-between overflow-hidden">
        {/* Subtle decorative curve at bottom-left */}
        <div className="pointer-events-none absolute -bottom-24 -left-24 w-72 h-72 rounded-full bg-[#e5dffe]/60 blur-2xl" />

        <div className="relative z-10 my-auto w-full max-w-[380px] mx-auto space-y-6">
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center px-2.5 py-0.5 rounded bg-white/90 border border-slate-200 text-[11px] font-semibold text-slate-600">
                {(examData as any).driveName || 'Recruitment Drive'}
              </span>
              <span className="inline-flex items-center px-2.5 py-0.5 rounded bg-[#eef1eb] text-[11px] font-semibold text-[#234d39]">
                {(examData as any).targetRole || 'Developer'}
              </span>
            </div>

            <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight leading-snug">
              {examData.title}
            </h1>

            <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-white border border-slate-200/90 text-xs font-medium text-slate-700 shadow-2xs">
              <Calendar className="w-3.5 h-3.5 text-[#234d39]" />
              <span>{formattedSchedule}</span>
            </div>
          </div>

          {/* 3-Column Clean Divider Stats (Matches Screenshot) */}
          <div className="grid grid-cols-3 pt-2 pb-1 text-center">
            <div className="pr-2 border-r border-slate-300/80">
              <div className="text-xl sm:text-2xl font-bold text-slate-900">{examData.durationMinutes}m</div>
              <div className="text-xs text-slate-500 mt-0.5">Duration</div>
            </div>
            <div className="px-2 border-r border-slate-300/80">
              <div className="text-xl sm:text-2xl font-bold text-slate-900">{examData.totalMarks}</div>
              <div className="text-xs text-slate-500 mt-0.5">Max Marks</div>
            </div>
            <div className="pl-2">
              <div className="text-xl sm:text-2xl font-bold text-slate-900">{examData.questions.length}</div>
              <div className="text-xs text-slate-500 mt-0.5">Questions</div>
            </div>
          </div>

          {/* Solid Bright Purple Start Test CTA + Centered Link */}
          <div className="space-y-3 pt-1">
            <button
              type="button"
              onClick={onStartExam}
              className="w-full py-3.5 px-6 rounded-xl bg-[#234d39] hover:bg-[#1a3b2c] text-white text-sm font-semibold shadow-md shadow-[#234d39]/25 transition-colors cursor-pointer"
            >
              Start Test
            </button>

            <div className="text-center">
              <button
                type="button"
                onClick={() => {
                  setShowCompatModal(true);
                  if (systemCheck.camera !== 'GRANTED') onRequestDevices();
                }}
                className="text-xs sm:text-sm font-medium text-[#234d39] hover:text-[#4c1d95] transition-colors cursor-pointer"
              >
                Check System Compatibility
              </button>
            </div>
          </div>
        </div>

        {/* Bottom-Left Logout */}
        <div className="relative z-10 pt-8">
          {onLogout && (
            <button
              type="button"
              onClick={onLogout}
              className="inline-flex items-center gap-2 text-xs sm:text-sm font-medium text-slate-600 hover:text-slate-900 transition-colors cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              <span>Logout</span>
            </button>
          )}
        </div>
      </section>

      {/* RIGHT PANEL (#ffffff): Lavender Callout + Underlined Headings + Purple Bullets + Clean Tabs */}
      <section className="lg:col-span-7 bg-white px-8 py-10 sm:px-12 lg:px-16 flex flex-col justify-between">
        <div className="max-w-3xl space-y-6 text-slate-700 my-auto">
          {activeTab === 'instructions' && (
            <>
              {/* Soft Lavender-Bordered Callout Box */}
              <div className="rounded-xl bg-[#f6f7f4] border border-[#dbe3dc] p-4 sm:p-5 text-xs sm:text-sm leading-relaxed text-slate-700">
                This test uses a Safe Exam Browser (SEB) / Fullscreen Proctored environment to conduct the test. It is
                designed to ensure the integrity and security of an online test so authentic test takers get a fair and
                secure testing environment.
              </div>

              {/* Section 1 */}
              <div>
                <h2 className="text-lg sm:text-xl font-bold text-slate-900">
                  Instructions for taking test in the Safe Exam Browser
                </h2>
                <div className="w-10 h-[3px] bg-[#234d39] rounded-full mt-1.5 mb-3.5" />
                <ul className="space-y-2 text-xs sm:text-sm text-slate-700">
                  <li className="flex items-start gap-2.5">
                    <span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-[#234d39] shrink-0" />
                    <span>The SEB window will not have a URL or search field and shall not allow backward/forward navigation.</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-[#234d39] shrink-0" />
                    <span>Safe Exam Browser cannot be closed once the test starts until the test has been submitted.</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-[#234d39] shrink-0" />
                    <span>Switching to other applications is disabled by default during the exam.</span>
                  </li>
                </ul>
              </div>

              {/* Section 2 */}
              <div>
                <h2 className="text-lg sm:text-xl font-bold text-slate-900">
                  Test Instructions
                </h2>
                <div className="w-10 h-[3px] bg-[#234d39] rounded-full mt-1.5 mb-3.5" />
                <ul className="space-y-2 text-xs sm:text-sm text-slate-700">
                  <li className="flex items-start gap-2.5">
                    <span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-[#234d39] shrink-0" />
                    <span>
                      Use the same email address (<strong>{examData.candidateEmail}</strong>) on which you received the invite.
                    </span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-[#234d39] shrink-0" />
                    <span>
                      Test contains <strong>MCQ</strong> and subjective (coding) questions. There are{' '}
                      <strong className="underline">{examData.questions.length} questions</strong> in total.
                    </span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-[#234d39] shrink-0" />
                    <span>
                      Total duration of the test is <strong className="underline">{examData.durationMinutes} minutes</strong>.
                      Test will stop automatically once the time is over.
                    </span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-[#234d39] shrink-0" />
                    <span>
                      Test will have to be taken in <strong className="underline">full-screen mode</strong>. Also note that{' '}
                      <strong className="underline">switching tabs is not allowed</strong>.
                    </span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-[#234d39] shrink-0" />
                    <span>
                      <strong className="underline">Webcam permission</strong> is mandatory to take the test.
                    </span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-[#234d39] shrink-0" />
                    <span>
                      <strong className="underline">Auto-video proctoring</strong> will be enabled during the test.
                    </span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-[#234d39] shrink-0" />
                    <span>
                      Violations such as switching tabs, exiting full-screen, or stopping webcam are logged depending on the{' '}
                      <strong className="underline">number / severity of the violation</strong>.
                    </span>
                  </li>
                  {examData.instructions && (
                    <li className="flex items-start gap-2.5">
                      <span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-[#234d39] shrink-0" />
                      <span>{examData.instructions}</span>
                    </li>
                  )}
                </ul>
              </div>
            </>
          )}

          {activeTab === 'sections' && (
            <div className="space-y-4">
              <div>
                <h2 className="text-lg sm:text-xl font-bold text-slate-900">Section Wise Detail</h2>
                <div className="w-10 h-[3px] bg-[#234d39] rounded-full mt-1.5 mb-3.5" />
              </div>
              <div className="border border-slate-200 rounded-xl overflow-hidden">
                <table className="w-full text-left text-sm">
                  <thead className="bg-[#f6f7f4] border-b border-slate-200 text-slate-700 text-xs uppercase tracking-wider">
                    <tr>
                      <th className="py-3 px-4 font-semibold">Assessment</th>
                      <th className="py-3 px-4 font-semibold">Questions</th>
                      <th className="py-3 px-4 font-semibold">Duration</th>
                      <th className="py-3 px-4 font-semibold">Max Marks</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-slate-700 text-xs sm:text-sm">
                    <tr>
                      <td className="py-3.5 px-4 font-semibold text-slate-900">{examData.title}</td>
                      <td className="py-3.5 px-4 font-mono">{examData.questions.length}</td>
                      <td className="py-3.5 px-4 font-mono">{examData.durationMinutes} mins</td>
                      <td className="py-3.5 px-4 font-mono">{examData.totalMarks}</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {activeTab === 'proctoring' && (
            <div className="space-y-4">
              <div>
                <h2 className="text-lg sm:text-xl font-bold text-slate-900">Proctoring Details</h2>
                <div className="w-10 h-[3px] bg-[#234d39] rounded-full mt-1.5 mb-3.5" />
              </div>
              <ul className="space-y-2.5 text-xs sm:text-sm text-slate-700">
                <li className="flex items-start gap-2.5">
                  <span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-[#234d39] shrink-0" />
                  <span>Live webcam video streams via WebRTC to the examiner&apos;s surveillance console.</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-[#234d39] shrink-0" />
                  <span>Fullscreen lock and webcam availability are enforced automatically.</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-[#234d39] shrink-0" />
                  <span>Tab switches, focus loss, and clipboard shortcuts are logged for examiner review.</span>
                </li>
              </ul>
            </div>
          )}

          {activeTab === 'confirmation' && (
            <div className="space-y-4">
              <div>
                <h2 className="text-lg sm:text-xl font-bold text-slate-900">Candidate Confirmation</h2>
                <div className="w-10 h-[3px] bg-[#234d39] rounded-full mt-1.5 mb-3.5" />
              </div>
              <div className="p-5 rounded-xl bg-[#f6f7f4] border border-[#dbe3dc] space-y-2 text-xs sm:text-sm text-slate-700">
                <p><span className="text-slate-500">Candidate:</span> <strong>{examData.candidateName}</strong></p>
                <p><span className="text-slate-500">Email:</span> <strong>{examData.candidateEmail}</strong></p>
                <p><span className="text-slate-500">Camera Status:</span> <strong className={canStart ? 'text-emerald-600' : 'text-amber-600'}>{systemCheck.camera}</strong></p>
                <p><span className="text-slate-500">Network:</span> <strong>{systemCheck.networkOnline ? 'Online' : 'Offline'}</strong></p>
              </div>
              <p className="text-xs text-slate-500">
                Click <strong>Start Test</strong> on the left panel to run the 4-step system check and start your exam.
              </p>
            </div>
          )}
        </div>

        {/* Clean Bottom Horizontal Tabs (Matches Screenshot) */}
        <div className="pt-6 mt-8 border-t border-slate-200 flex flex-wrap items-center gap-8 text-xs sm:text-sm font-medium max-w-3xl">
          {(
            [
              { id: 'instructions', label: 'Instructions' },
              { id: 'sections', label: 'Section Wise Detail' },
              { id: 'proctoring', label: 'Proctoring Details' },
              { id: 'confirmation', label: 'Confirmation' },
            ] as const
          ).map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`pb-2.5 -mb-[1px] border-b-2 transition-colors cursor-pointer ${
                  active
                    ? 'border-[#234d39] text-[#234d39] font-semibold'
                    : 'border-transparent text-slate-500 hover:text-slate-800'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </section>

      <SystemCompatibilityModal
        open={showCompatModal}
        videoRef={videoRef}
        systemCheck={systemCheck}
        onRequestDevices={onRequestDevices}
        onClose={() => setShowCompatModal(false)}
      />
    </div>
  );
};
