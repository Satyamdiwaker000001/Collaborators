import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeft,
  ChevronRight,
  Clock,
  FileCheck2,
  ShieldAlert,
  User,
  X,
} from 'lucide-react';
import { assessmentService } from '@/services/api/assessmentService';
import { usePublicPortalStatus } from '@/features/landing/hooks/usePublicRecruitment';
import type { CandidateExamViewData, CandidateResultViewData } from '@/types';
import {
  useExamProctoring,
  detectSafeExamBrowser,
} from './exam-portal/hooks/useExamProctoring';
import { ExamTopBar } from './exam-portal/components/ExamTopBar';
import { PreExamCheckStage } from './exam-portal/components/PreExamCheckStage';
import { QuestionWorkspace } from './exam-portal/components/QuestionWorkspace';
import { QuestionPaletteSidebar } from './exam-portal/components/QuestionPaletteSidebar';
import { ConfirmSubmitModal } from './exam-portal/components/ConfirmSubmitModal';
import { SystemCheckStage } from './exam-portal/components/SystemCheckStage';
import { CollaboratorsLogo } from './exam-portal/components/CollaboratorsLogo';
import type {
  ExamQuestion,
  ExamStage,
  QuestionVisitStatus,
  SystemCheckStatus,
} from './exam-portal/types';

function formatExamTiming(dateInput?: string | Date | null): string {
  const d = dateInput ? new Date(dateInput) : new Date();
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  let hours = d.getHours();
  const minutes = String(d.getMinutes()).padStart(2, '0');
  const ampm = hours >= 12 ? 'PM' : 'AM';
  hours = hours % 12 || 12;
  const hh = String(hours).padStart(2, '0');
  return `${yyyy}-${mm}-${dd} ${hh}:${minutes} ${ampm}`;
}

export const CandidatePortalPage: React.FC = () => {
  const [stage, setStage] = useState<ExamStage>('LOGIN');

  // Login credentials & right panel tab
  const [email, setEmail] = useState('');
  const [passcode, setPasscode] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [loginRightTab, setLoginRightTab] = useState<'instructions' | 'sections' | 'proctoring'>('instructions');
  const [showLoginCompat, setShowLoginCompat] = useState(false);
  const { data: portalStatus, isLoading: isLoadingPortalStatus } = usePublicPortalStatus();
  const isExamPortalOpen = isLoadingPortalStatus || Boolean(portalStatus?.hasScheduledExam);

  // Exam Data & Navigation State
  const [examData, setExamData] = useState<CandidateExamViewData | null>(null);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string[]>>({});
  const [textAnswers, setTextAnswers] = useState<Record<string, string>>({});
  const [markedIds, setMarkedIds] = useState<Record<string, boolean>>({});
  const [visitedIds, setVisitedIds] = useState<Record<string, boolean>>({});
  const [timeRemainingSeconds, setTimeRemainingSeconds] = useState<number>(0);

  // Surveillance & System Check
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [cameraStream, setCameraStream] = useState<MediaStream | null>(null);
  const [systemCheck, setSystemCheck] = useState<SystemCheckStatus>(() => ({
    camera: 'IDLE',
    microphone: 'IDLE',
    fullscreenSupported:
      typeof document !== 'undefined' && Boolean(document.documentElement.requestFullscreen),
    networkOnline: typeof navigator !== 'undefined' ? navigator.onLine : true,
    isSafeExamBrowser: detectSafeExamBrowser(),
  }));
  const [heartbeatCount, setHeartbeatCount] = useState(0);

  // Submission & Result
  const [showExamInstructions, setShowExamInstructions] = useState(false);
  const [isSubmitModalOpen, setIsSubmitModalOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [result, setResult] = useState<CandidateResultViewData | null>(null);

  // Proctoring Hook (active only during EXAM stage)
  const isCameraTrackLive = Boolean(
    cameraStream?.getVideoTracks().some((t) => t.readyState === 'live' && t.enabled)
  );
  const liveCameraStatus: 'GRANTED' | 'DENIED' | 'DISCONNECTED' =
    systemCheck.camera === 'DENIED'
      ? 'DENIED'
      : isCameraTrackLive
        ? 'GRANTED'
        : 'DISCONNECTED';

  const {
    violations,
    isFullscreen,
    isSafeExamBrowser,
    warningBanner,
    dismissWarning,
    enterFullscreen,
  } = useExamProctoring({
    active: stage === 'EXAM',
    assignmentId: examData?.assignmentId,
    attemptId: (examData as any)?.attemptId,
    cameraStatus: liveCameraStatus,
  });

  // Track online/offline status
  useEffect(() => {
    const onOnline = () => setSystemCheck((s) => ({ ...s, networkOnline: true }));
    const onOffline = () => setSystemCheck((s) => ({ ...s, networkOnline: false }));
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  // Cleanup camera stream on unmount
  useEffect(() => {
    return () => {
      if (cameraStream) {
        cameraStream.getTracks().forEach((track) => track.stop());
      }
    };
  }, [cameraStream]);

  // Attach stream whenever video element mounts
  useEffect(() => {
    if (cameraStream && videoRef.current) {
      videoRef.current.srcObject = cameraStream;
    }
  }, [cameraStream, stage, showLoginCompat]);

  // Automatic Camera + Hardware Check
  const requestDevices = useCallback(async () => {
    try {
      if (!navigator.mediaDevices?.getUserMedia) {
        setSystemCheck((s) => ({ ...s, camera: 'DENIED', microphone: 'UNSUPPORTED' }));
        return;
      }

      const stream = await navigator.mediaDevices.getUserMedia({
        video: { width: { ideal: 640 }, height: { ideal: 480 } },
        audio: false,
      });

      let micState: SystemCheckStatus['microphone'] = 'IDLE';
      try {
        const devices = await navigator.mediaDevices.enumerateDevices();
        const hasMic = devices.some((d) => d.kind === 'audioinput');
        micState = hasMic ? 'GRANTED' : 'UNSUPPORTED';
      } catch {
        micState = 'IDLE';
      }

      setCameraStream(stream);
      setSystemCheck((s) => ({ ...s, camera: 'GRANTED', microphone: micState }));
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
    } catch {
      setSystemCheck((s) => ({ ...s, camera: 'DENIED' }));
    }
  }, []);

  // Auto-init camera on INSPECTION
  useEffect(() => {
    if (stage === 'INSPECTION' && systemCheck.camera === 'IDLE') {
      requestDevices();
    }
  }, [stage, systemCheck.camera, requestDevices]);

  // Restore saved draft
  const restoreDraft = (assignmentId: string, firstQuestionId?: string) => {
    try {
      const raw = localStorage.getItem(`exam_draft_${assignmentId}`);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed.answers) setAnswers(parsed.answers);
        if (parsed.textAnswers) setTextAnswers(parsed.textAnswers);
        if (parsed.markedIds) setMarkedIds(parsed.markedIds);
        if (parsed.visitedIds) setVisitedIds(parsed.visitedIds);
        return;
      }
    } catch {
      // ignore
    }
    if (firstQuestionId) {
      setVisitedIds({ [firstQuestionId]: true });
    }
  };

  // Auto-save draft during EXAM
  useEffect(() => {
    if (stage !== 'EXAM' || !examData?.assignmentId) return;
    try {
      localStorage.setItem(
        `exam_draft_${examData.assignmentId}`,
        JSON.stringify({ answers, textAnswers, markedIds, visitedIds })
      );
    } catch {
      // ignore
    }
  }, [stage, examData?.assignmentId, answers, textAnswers, markedIds, visitedIds]);

  // Handle Candidate Login
  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setIsLoggingIn(true);

    try {
      const response = await assessmentService.candidateLogin({
        candidateEmail: email.trim().toLowerCase(),
        accessPasscode: passcode.trim(),
      });

      if (response.success && response.data) {
        setExamData(response.data);
        if (response.data.sessionToken) {
          localStorage.setItem('candidate_session_token', response.data.sessionToken);
        }
        const totalSecs = response.data.durationMinutes * 60;
        const startedAtMs = (response.data as any).startedAt
          ? new Date((response.data as any).startedAt).getTime()
          : Date.now();
        const elapsedSecs = Math.max(0, Math.floor((Date.now() - startedAtMs) / 1000));
        setTimeRemainingSeconds(Math.max(1, totalSecs - elapsedSecs));
        setCurrentIndex(0);
        restoreDraft(response.data.assignmentId, response.data.questions[0]?.id);
        setStage('INSPECTION');
      } else {
        setAuthError('Access verification failed. Check email and passcode.');
      }
    } catch (err: any) {
      const code = err.response?.data?.error?.code;
      if (code === 'CONCURRENT_SCREEN_BLOCKED') {
        setAuthError('Exam session blocked: this email is already active on another screen.');
      } else {
        setAuthError(err.response?.data?.error?.message || 'Unable to connect to exam assessment server.');
      }
    } finally {
      setIsLoggingIn(false);
    }
  };

  // Start Exam
  const handleStartExam = async () => {
    if (systemCheck.camera !== 'GRANTED') {
      alert('Camera access is mandatory for proctored candidate examinations.');
      return;
    }
    if (!isSafeExamBrowser) {
      await enterFullscreen();
    }
    if (examData?.questions[0]?.id) {
      setVisitedIds((prev) => ({ ...prev, [examData.questions[0].id]: true }));
    }
    setStage('EXAM');
  };

  // Final Submit
  const submitExamForm = useCallback(async () => {
    if (!examData?.assignmentId || isSubmitting) return;
    setIsSubmitting(true);

    try {
      const questionIds = new Set([...Object.keys(answers), ...Object.keys(textAnswers)]);
      const payloadAnswers = Array.from(questionIds).map((qId) => ({
        questionId: qId,
        selectedOptionIds: answers[qId] || [],
        ...(textAnswers[qId]?.trim() ? { textAnswer: textAnswers[qId] } : {}),
      }));

      const res = await assessmentService.submitExam(examData.assignmentId, {
        answers: payloadAnswers,
      });

      if (res.success && res.data) {
        setResult(res.data);
        setIsSubmitModalOpen(false);
        setStage('COMPLETED');
        localStorage.removeItem('candidate_session_token');
        localStorage.removeItem(`exam_draft_${examData.assignmentId}`);
        if (document.fullscreenElement) {
          document.exitFullscreen().catch(() => {});
        }
        if (cameraStream) {
          cameraStream.getTracks().forEach((t) => t.stop());
        }
      }
    } catch (err: any) {
      alert(err?.error?.message || err?.message || 'Error occurred while submitting assessment.');
    } finally {
      setIsSubmitting(false);
    }
  }, [examData?.assignmentId, isSubmitting, answers, textAnswers, cameraStream]);

  const submitExamFormRef = useRef(submitExamForm);
  useEffect(() => {
    submitExamFormRef.current = submitExamForm;
  }, [submitExamForm]);

  // Countdown Timer
  useEffect(() => {
    if (stage !== 'EXAM') return;
    const timer = setInterval(() => {
      setTimeRemainingSeconds((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          submitExamFormRef.current();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [stage]);

  // WebRTC Signaling
  const peerConnectionRef = useRef<RTCPeerConnection | null>(null);
  const [webrtcState, setWebrtcState] = useState<'DISCONNECTED' | 'CONNECTING' | 'LIVE_STREAMING'>('DISCONNECTED');
  const candidatePeerId = useRef(`cand_${Math.random().toString(36).slice(2, 9)}`);

  useEffect(() => {
    if (stage !== 'EXAM' || !examData?.assignmentId || !cameraStream) return;
    let isSubscribed = true;
    let pollInterval: NodeJS.Timeout | null = null;
    let lastPollTimestamp = Date.now();

    const setupWebRtc = async () => {
      try {
        const iceRes = await assessmentService.getIceConfig();
        const iceServers = iceRes.data?.iceServers || [{ urls: ['stun:stun.l.google.com:19302'] }];
        const pc = new RTCPeerConnection({ iceServers });
        peerConnectionRef.current = pc;

        cameraStream.getTracks().forEach((track) => pc.addTrack(track, cameraStream));

        pc.onicecandidate = (event) => {
          if (event.candidate && isSubscribed) {
            assessmentService.postSignalingMessage(examData.assignmentId, {
              senderType: 'CANDIDATE',
              senderId: candidatePeerId.current,
              type: 'ICE_CANDIDATE',
              payload: event.candidate,
            });
          }
        };

        pc.onconnectionstatechange = () => {
          if (!isSubscribed) return;
          if (pc.connectionState === 'connected') setWebrtcState('LIVE_STREAMING');
          else if (pc.connectionState === 'connecting') setWebrtcState('CONNECTING');
          else setWebrtcState('DISCONNECTED');
        };

        await assessmentService.joinSignaling(examData.assignmentId, {
          peerType: 'CANDIDATE',
          peerId: candidatePeerId.current,
          candidateEmail: examData.candidateEmail,
        });

        const offer = await pc.createOffer();
        await pc.setLocalDescription(offer);
        await assessmentService.postSignalingMessage(examData.assignmentId, {
          senderType: 'CANDIDATE',
          senderId: candidatePeerId.current,
          type: 'OFFER',
          payload: offer,
        });

        pollInterval = setInterval(async () => {
          if (!isSubscribed) return;
          try {
            const messagesRes = await assessmentService.pollSignalingMessages(examData.assignmentId, {
              recipientType: 'CANDIDATE',
              since: lastPollTimestamp,
            });
            const messages = messagesRes.data || [];
            for (const msg of messages) {
              lastPollTimestamp = Math.max(lastPollTimestamp, new Date(msg.createdAt).getTime());
              if (msg.type === 'ANSWER' && pc.signalingState === 'have-local-offer') {
                await pc.setRemoteDescription(new RTCSessionDescription(msg.payload));
              } else if (msg.type === 'ICE_CANDIDATE' && msg.payload) {
                await pc.addIceCandidate(new RTCIceCandidate(msg.payload));
              } else if (msg.type === 'EXAMINER_JOIN') {
                const freshOffer = await pc.createOffer();
                await pc.setLocalDescription(freshOffer);
                await assessmentService.postSignalingMessage(examData.assignmentId, {
                  senderType: 'CANDIDATE',
                  senderId: candidatePeerId.current,
                  type: 'OFFER',
                  payload: freshOffer,
                });
              }
            }
          } catch {
            // ignore
          }
        }, 2000);
      } catch (err) {
        console.error('WebRTC candidate initialization error:', err);
      }
    };

    setupWebRtc();
    return () => {
      isSubscribed = false;
      if (pollInterval) clearInterval(pollInterval);
      if (peerConnectionRef.current) {
        peerConnectionRef.current.close();
        peerConnectionRef.current = null;
      }
    };
  }, [stage, examData?.assignmentId, examData?.candidateEmail, cameraStream]);

  // Camera Heartbeat
  useEffect(() => {
    if (stage !== 'EXAM' || !examData?.assignmentId) return;
    const interval = setInterval(async () => {
      try {
        const isTrackLive = cameraStream?.getVideoTracks().some((t) => t.readyState === 'live' && t.enabled);
        const currentCameraStatus = isTrackLive ? 'GRANTED' : 'DISCONNECTED';
        await assessmentService.sendHeartbeat(examData.assignmentId, {
          cameraStatus: currentCameraStatus,
          ...(currentCameraStatus === 'DISCONNECTED'
            ? { violationNote: '[CAMERA_DISCONNECTED] Webcam feed became unavailable during exam.' }
            : {}),
        });
        setHeartbeatCount((c) => c + 1);
      } catch {
        // ignore
      }
    }, 10000);
    return () => clearInterval(interval);
  }, [stage, examData?.assignmentId, cameraStream]);

  // Question Helpers
  const selectQuestion = (index: number) => {
    if (!examData) return;
    const bounded = Math.max(0, Math.min(index, examData.questions.length - 1));
    setCurrentIndex(bounded);
    const targetQ = examData.questions[bounded];
    if (targetQ) setVisitedIds((prev) => ({ ...prev, [targetQ.id]: true }));
  };

  const toggleOption = (questionId: string, optionId: string, isMulti: boolean) => {
    setAnswers((prev) => {
      const current = prev[questionId] || [];
      if (isMulti) {
        const exists = current.includes(optionId);
        return { ...prev, [questionId]: exists ? current.filter((id) => id !== optionId) : [...current, optionId] };
      }
      return { ...prev, [questionId]: [optionId] };
    });
  };

  const changeTextAnswer = (questionId: string, value: string) => {
    setTextAnswers((prev) => ({ ...prev, [questionId]: value }));
  };

  const clearResponse = (questionId: string) => {
    setAnswers((prev) => {
      const next = { ...prev };
      delete next[questionId];
      return next;
    });
    setTextAnswers((prev) => {
      const next = { ...prev };
      delete next[questionId];
      return next;
    });
  };

  const getQuestionStatus = (q: ExamQuestion): QuestionVisitStatus => {
    const hasAns = Boolean((answers[q.id]?.length || 0) > 0 || textAnswers[q.id]?.trim());
    const isMarked = Boolean(markedIds[q.id]);
    const isVisited = Boolean(visitedIds[q.id]);
    if (hasAns && isMarked) return 'ANSWERED_AND_MARKED';
    if (hasAns) return 'ANSWERED';
    if (isMarked) return 'MARKED_FOR_REVIEW';
    if (isVisited) return 'NOT_ANSWERED';
    return 'UNVISITED';
  };

  const questions = (examData?.questions || []) as ExamQuestion[];
  const currentQuestion = questions[currentIndex];
  const answeredCount = questions.filter(
    (q) => (answers[q.id]?.length || 0) > 0 || Boolean(textAnswers[q.id]?.trim())
  ).length;
  const markedCount = questions.filter((q) => Boolean(markedIds[q.id])).length;

  const displayDateLabel = new Date().toLocaleDateString('en-US', {
    month: 'short',
    day: '2-digit',
    year: 'numeric',
  });
  const examTimingLabel = formatExamTiming((examData as any)?.startedAt);

  return (
    <div className="min-h-screen w-full flex flex-col font-sans text-slate-900 antialiased bg-[#faf9f6]">
      {/* TOP HEADER BAR: Collaborators | Assessment Portal */}
      {stage === 'EXAM' ? (
        <ExamTopBar
          candidateName={examData?.candidateName}
          examTitle={examData?.title}
          timeRemainingSeconds={timeRemainingSeconds}
          webrtcState={webrtcState}
          isFullscreen={isFullscreen}
          isSafeExamBrowser={isSafeExamBrowser}
          violationCount={violations.length}
          onEnterFullscreen={enterFullscreen}
          onOpenSubmitModal={() => setIsSubmitModalOpen(true)}
        />
      ) : (
        <header className="h-14 w-full bg-white px-6 sm:px-10 flex items-center justify-between border-b border-slate-200/80 shrink-0">
          <div className="flex items-center gap-3.5">
            <CollaboratorsLogo compact theme="light" />
            <span className="hidden sm:inline-block h-4 w-px bg-slate-200" />
            <span className="hidden sm:inline-block text-xs font-medium text-slate-500">
              Assessment Portal
            </span>
          </div>

          <div className="flex items-center gap-4">
            {stage !== 'LOGIN' && examData?.candidateName && (
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#f5f4f0] border border-[#0b2545]/20 text-xs font-semibold text-slate-800">
                <User className="w-3.5 h-3.5 text-[#0b2545]" />
                <span>{examData.candidateName}</span>
              </div>
            )}
          </div>
        </header>
      )}

      {/* Proctoring Violation Banner */}
      {stage === 'EXAM' && warningBanner && (
        <div className="bg-rose-50 border-b border-rose-200 px-6 py-2.5 flex items-center justify-between gap-3 text-xs text-rose-800 font-medium">
          <div className="flex items-center gap-2">
            <ShieldAlert className="w-4 h-4 text-rose-600 shrink-0" />
            <span>{warningBanner}</span>
          </div>
          <button type="button" onClick={dismissWarning} className="text-rose-500 hover:text-rose-800 cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* STAGE 0: EXAM PORTAL CLOSED (No scheduled/published assessment) */}
      {stage === 'LOGIN' && !isExamPortalOpen && (
        <div className="flex-1 flex items-center justify-center px-6 py-16 bg-[#faf9f6]">
          <div className="w-full max-w-lg border border-[#d6d3cc] bg-white p-10 text-center space-y-5">
            <div className="mx-auto flex h-12 w-12 items-center justify-center bg-[#0b2545] text-[#e2c28c]">
              <Clock className="h-6 w-6" />
            </div>
            <div className="space-y-2">
              <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#9a7b4f]">
                Examination Status · Closed
              </p>
              <h1 className="font-display text-3xl font-normal text-[#0b2545]">
                No examination is currently scheduled.
              </h1>
              <p className="text-sm text-[#5c5a55] leading-relaxed">
                The Exam Portal opens automatically once an administrator publishes a scheduled
                assessment for your recruitment drive.
              </p>
            </div>
            <div className="pt-2">
              <Link
                to="/"
                className="inline-flex h-10 items-center gap-2 bg-[#0b2545] px-5 text-xs font-semibold uppercase tracking-[0.06em] text-white hover:bg-[#133863] transition-colors"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Return to Portal
              </Link>
            </div>
          </div>
        </div>
      )}

      {/* STAGE 1: EDITORIAL SPLIT-SCREEN PORTAL (Campus One Inspired) */}
      {stage === 'LOGIN' && isExamPortalOpen && !showLoginCompat && (
        <div className="flex-1 grid grid-cols-1 lg:grid-cols-12">
          {/* LEFT PANEL (#f5f4f0): Editorial Serif Display + Calm Context */}
          <section className="lg:col-span-5 bg-[#f5f4f0] border-b lg:border-b-0 lg:border-r border-slate-200/70 px-8 py-12 sm:px-14 lg:px-16 flex flex-col justify-between">
            <div className="my-auto max-w-md space-y-6">
              <div className="text-[11px] font-medium uppercase tracking-[0.2em] text-slate-500">
                THE CONNECTED ASSESSMENT · {displayDateLabel}
              </div>

              <h1
                style={{ fontFamily: "'Newsreader', Georgia, serif" }}
                className="text-4xl sm:text-5xl font-normal text-[#08192e] tracking-[-0.02em] leading-[1.1]"
              >
                A fair, focused{' '}
                <span className="block italic text-[#133863]">
                  technical evaluation.
                </span>
              </h1>

              <p className="text-sm text-slate-600 leading-relaxed max-w-sm">
                Technical Assessment Drive — {new Date().getFullYear()}. Sign in with your invited email and passkey to begin.
              </p>

              <div className="inline-flex items-center gap-2 text-xs text-slate-500 pt-1">
                <Clock className="w-3.5 h-3.5 text-[#133863]" />
                <span>Exam Window:</span>
                <span className="font-mono text-slate-700">{examTimingLabel}</span>
              </div>
            </div>

            <div className="pt-8 text-[11px] tracking-wide text-slate-400">
              Collaborators · Proctored Examination
            </div>
          </section>

          {/* RIGHT PANEL (#faf9f6): Quiet, Uncluttered Sign-In & Concise Tabbed Rules */}
          <section className="lg:col-span-7 bg-[#faf9f6] px-8 py-12 sm:px-14 lg:px-20 flex flex-col justify-between">
            <div className="w-full max-w-[440px] mx-auto my-auto space-y-8">
              <div className="space-y-2">
                <div className="text-[11px] font-medium uppercase tracking-[0.2em] text-slate-500">
                  YOUR ASSESSMENT, SECURED
                </div>
                <h2
                  style={{ fontFamily: "'Newsreader', Georgia, serif" }}
                  className="text-3xl font-medium text-slate-900 tracking-tight"
                >
                  Welcome, candidate.
                </h2>
              </div>

              {authError && (
                <div className="p-3 bg-rose-50 border border-rose-200 rounded-lg flex items-start gap-2.5 text-rose-700 text-xs font-medium leading-relaxed">
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{authError}</span>
                </div>
              )}

              <form onSubmit={handleLogin} className="space-y-4">
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1.5">
                    Email address
                  </label>
                  <input
                    type="email"
                    required
                    placeholder="name@company.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-[#f0f3f7] border border-transparent focus:border-[#133863]/40 focus:bg-white rounded-lg text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none transition-all"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1.5">
                    Access passkey
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="8-character passkey"
                    value={passcode}
                    onChange={(e) => setPasscode(e.target.value.toUpperCase())}
                    className="w-full px-3.5 py-2.5 bg-[#f0f3f7] border border-transparent focus:border-[#133863]/40 focus:bg-white rounded-lg text-sm font-mono tracking-widest text-slate-900 placeholder:text-slate-400 placeholder:tracking-normal placeholder:font-sans focus:outline-none transition-all uppercase"
                  />
                </div>

                <button
                  type="submit"
                  disabled={isLoggingIn}
                  className="w-full py-2.5 px-5 bg-[#0b2545] hover:bg-[#133863] disabled:opacity-50 text-white rounded-lg text-sm font-medium flex items-center justify-center gap-2 transition-colors cursor-pointer mt-2"
                >
                  <span>{isLoggingIn ? 'Verifying...' : 'Sign in to Exam'}</span>
                  <ChevronRight className="w-4 h-4" />
                </button>
              </form>

              <div className="text-center space-y-2">
                <button
                  type="button"
                  onClick={() => setShowLoginCompat(true)}
                  className="text-xs font-medium text-slate-500 hover:text-[#133863] transition-colors cursor-pointer"
                >
                  Check System Compatibility
                </button>
                <p className="text-[11px] text-slate-400">
                  Single-screen lock · Mandatory webcam · Audited session
                </p>
              </div>

              {/* Understated 3-Tab Rules Strip */}
              <div className="pt-4 border-t border-slate-200/80 space-y-4">
                <div className="flex items-center gap-6 text-xs font-medium">
                  {(
                    [
                      { id: 'instructions', label: 'Instructions' },
                      { id: 'sections', label: 'Section Wise Detail' },
                      { id: 'proctoring', label: 'Proctoring Details' },
                    ] as const
                  ).map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setLoginRightTab(tab.id)}
                      className={`pb-2 border-b-2 transition-colors cursor-pointer ${
                        loginRightTab === tab.id
                          ? 'border-[#133863] text-[#133863] font-semibold'
                          : 'border-transparent text-slate-400 hover:text-slate-700'
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>

                {loginRightTab === 'instructions' && (
                  <ul className="space-y-1.5 text-xs text-slate-600 leading-relaxed">
                    <li>• Use your invited email &amp; 8-character passkey to enter.</li>
                    <li>• Includes MCQ &amp; Coding/Subjective questions with a live server timer.</li>
                    <li>• Fullscreen mode, live webcam &amp; single-screen lock are mandatory.</li>
                  </ul>
                )}

                {loginRightTab === 'sections' && (
                  <p className="text-xs text-slate-600 leading-relaxed">
                    Supports Single/Multi-select MCQ (automated scoring) and Coding/Subjective sections (examiner review). Exact section breakdown loads after sign in.
                  </p>
                )}

                {loginRightTab === 'proctoring' && (
                  <p className="text-xs text-slate-600 leading-relaxed">
                    Live webcam streams via WebRTC to the examiner console. Tab switches, focus loss, and fullscreen exits are logged for review.
                  </p>
                )}
              </div>
            </div>
          </section>
        </div>
      )}

      {/* STAGE 1B: 4-STEP SYSTEM COMPATIBILITY CHECK FROM FIRST PAGE */}
      {stage === 'LOGIN' && showLoginCompat && (
        <div className="flex-1 bg-[#faf9f6]/50 p-4 sm:p-8 flex items-center justify-center">
          <SystemCheckStage
            title="System Compatibility Check"
            videoRef={videoRef}
            systemCheck={systemCheck}
            onRequestDevices={requestDevices}
            primaryActionLabel="Back to Exam Login"
            onPrimaryAction={() => {
              setShowLoginCompat(false);
              if (cameraStream) {
                cameraStream.getTracks().forEach((t) => t.stop());
                setCameraStream(null);
                setSystemCheck((s) => ({ ...s, camera: 'IDLE' }));
              }
            }}
          />
        </div>
      )}

      {/* STAGE 2: AFTER-LOGIN PRE-EXAM INSTRUCTIONS (Matches Screenshot) */}
      {stage === 'INSPECTION' && examData && (
        <PreExamCheckStage
          examData={examData}
          videoRef={videoRef}
          systemCheck={systemCheck}
          onRequestDevices={requestDevices}
          onStartExam={() => setStage('SYSTEM_CHECK')}
          onLogout={() => {
            localStorage.removeItem('candidate_session_token');
            if (cameraStream) {
              cameraStream.getTracks().forEach((t) => t.stop());
              setCameraStream(null);
            }
            setSystemCheck((s) => ({ ...s, camera: 'IDLE' }));
            setExamData(null);
            setStage('LOGIN');
          }}
        />
      )}

      {/* STAGE 2B: AUTOMATIC 4-STEP PROCTORING & SYSTEM CHECK BEFORE EXAM STARTS */}
      {stage === 'SYSTEM_CHECK' && examData && (
        <div className="flex-1 bg-[#faf9f6] p-4 sm:p-8 flex items-center justify-center">
          <SystemCheckStage
            title={examData.title}
            subtitle={examData.candidateName}
            videoRef={videoRef}
            systemCheck={systemCheck}
            onRequestDevices={requestDevices}
            primaryActionLabel="Proceed to Exam"
            onPrimaryAction={handleStartExam}
            secondaryActionLabel="Back to Instructions"
            onSecondaryAction={() => setStage('INSPECTION')}
          />
        </div>
      )}

      {/* STAGE 3: ACTIVE PROCTORED EXAM (Left Palette + Right Question Workspace) */}
      {stage === 'EXAM' && examData && currentQuestion && (
        <main className="flex-1 flex flex-col lg:flex-row">
          <QuestionPaletteSidebar
            videoRef={videoRef}
            heartbeatCount={heartbeatCount}
            violationCount={violations.length}
            questions={questions}
            currentIndex={currentIndex}
            getStatus={getQuestionStatus}
            onSelectQuestion={selectQuestion}
            onOpenInstructions={() => setShowExamInstructions(true)}
          />

          <QuestionWorkspace
            question={currentQuestion}
            questionIndex={currentIndex}
            totalQuestions={questions.length}
            candidateWatermark={examData.candidateEmail}
            selectedOptionIds={answers[currentQuestion.id] || []}
            textAnswer={textAnswers[currentQuestion.id] || ''}
            isMarked={Boolean(markedIds[currentQuestion.id])}
            isSubmitting={isSubmitting}
            onToggleOption={toggleOption}
            onChangeTextAnswer={changeTextAnswer}
            onClearResponse={clearResponse}
            onToggleMarkAndNext={() => {
              setMarkedIds((prev) => ({
                ...prev,
                [currentQuestion.id]: !prev[currentQuestion.id],
              }));
              if (currentIndex < questions.length - 1) {
                selectQuestion(currentIndex + 1);
              }
            }}
            onPrev={() => selectQuestion(currentIndex - 1)}
            onNext={() => selectQuestion(currentIndex + 1)}
            onOpenSubmitModal={() => setIsSubmitModalOpen(true)}
          />
        </main>
      )}

      {/* Exam Instructions Quick Modal */}
      {showExamInstructions && examData && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4">
          <div className="w-full max-w-lg bg-white border border-slate-200 rounded-2xl p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-bold text-slate-900">Assessment Instructions</h3>
              <button
                type="button"
                onClick={() => setShowExamInstructions(false)}
                className="text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <ul className="space-y-2 text-xs sm:text-sm text-slate-600 list-disc pl-5">
              <li>Duration: <strong>{examData.durationMinutes} minutes</strong> · Total Questions: <strong>{questions.length}</strong></li>
              <li>Do not exit fullscreen or switch browser tabs during the examination.</li>
              <li>Live webcam proctoring remains active until submission.</li>
              {examData.instructions && <li>{examData.instructions}</li>}
            </ul>
            <div className="flex justify-end pt-2">
              <button
                type="button"
                onClick={() => setShowExamInstructions(false)}
                className="px-4 py-2 rounded-lg bg-[#0b2545] text-white text-xs font-semibold cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* STAGE 4: COMPLETED / SUBMITTED RESULT VIEW */}
      {stage === 'COMPLETED' && result && (
        <main className="flex-1 bg-slate-50 p-6 flex items-center justify-center">
          <div className="w-full max-w-lg bg-white border border-slate-200 rounded-2xl p-8 shadow-xl text-center">
            <div className="inline-flex items-center justify-center p-3.5 bg-emerald-50 border border-emerald-200 rounded-full text-emerald-600 mb-4">
              <FileCheck2 className="w-8 h-8" />
            </div>
            <h2 className="text-xl font-bold text-slate-900">Assessment Submitted Successfully</h2>
            <p className="text-xs text-slate-500 mt-1 mb-6">
              Your responses have been recorded and objectively evaluated.
            </p>

            <div className="bg-slate-50 p-5 rounded-xl border border-slate-200 mb-6 text-left space-y-3">
              <div className="flex justify-between text-xs">
                <span className="text-slate-500">Candidate</span>
                <span className="text-slate-900 font-semibold">{result.candidateName}</span>
              </div>
              <div className="flex justify-between text-xs">
                <span className="text-slate-500">Total Marks</span>
                <span className="text-slate-900 font-mono font-semibold">{result.totalMarks}</span>
              </div>
              <div className="flex justify-between text-xs">
                <span className="text-slate-500">Obtained Score</span>
                <span className="text-slate-900 font-mono font-bold">{result.obtainedMarks}</span>
              </div>
              <div className="flex justify-between text-xs">
                <span className="text-slate-500">Percentage</span>
                <span className="text-slate-900 font-mono font-semibold">{result.percentage.toFixed(2)}%</span>
              </div>
              <div className="flex justify-between items-center text-xs pt-2.5 border-t border-slate-200">
                <span className="text-slate-500">Evaluation Status</span>
                <span
                  className={`font-bold px-2.5 py-0.5 rounded-full text-xs ${
                    result.passed ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'
                  }`}
                >
                  {result.passed ? 'PASS' : 'FAIL'}
                </span>
              </div>
            </div>

            <p className="text-[11px] text-slate-500">
              The recruitment committee will review your submission and contact you regarding merit ranking and next steps.
            </p>
          </div>
        </main>
      )}

      <ConfirmSubmitModal
        open={isSubmitModalOpen}
        totalQuestions={questions.length}
        answeredCount={answeredCount}
        markedCount={markedCount}
        isSubmitting={isSubmitting}
        onClose={() => setIsSubmitModalOpen(false)}
        onConfirm={submitExamForm}
      />

      {/* Mandatory Proctoring Enforcement Overlay */}
      {stage === 'EXAM' && ((!isSafeExamBrowser && !isFullscreen) || liveCameraStatus !== 'GRANTED') && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/95 backdrop-blur-md p-6">
          <div className="w-full max-w-md rounded-2xl bg-slate-900 border border-rose-500/40 p-6 text-center shadow-2xl space-y-4">
            <div className="inline-flex items-center justify-center p-3 rounded-full bg-rose-500/15 text-rose-400">
              <ShieldAlert className="w-7 h-7" />
            </div>
            <h3 className="text-lg font-bold text-white">Proctoring Enforcement Required</h3>
            <p className="text-xs text-slate-300 leading-relaxed">
              {liveCameraStatus !== 'GRANTED'
                ? 'Your webcam feed was disconnected. Live camera surveillance is mandatory throughout the exam.'
                : 'Fullscreen mode is mandatory for this examination. Return to fullscreen to continue.'}
            </p>
            <div className="flex flex-col gap-2 pt-2">
              {liveCameraStatus !== 'GRANTED' && (
                <button
                  type="button"
                  onClick={requestDevices}
                  className="w-full py-2.5 px-4 rounded-xl bg-[#0b2545] hover:bg-[#f5f4f0]0 text-white text-xs font-semibold cursor-pointer"
                >
                  Reconnect Webcam
                </button>
              )}
              {!isSafeExamBrowser && !isFullscreen && (
                <button
                  type="button"
                  onClick={enterFullscreen}
                  className="w-full py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold cursor-pointer"
                >
                  Return to Fullscreen
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default CandidatePortalPage;
