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
import { BrandMark } from '@/components/shared/BrandMark';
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

  // Attach stream and explicitly play whenever video element mounts
  useEffect(() => {
    const videoEl = videoRef.current;
    if (cameraStream && videoEl) {
      videoEl.srcObject = cameraStream;
      void videoEl.play().catch(() => {});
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
        void videoRef.current.play().catch(() => {});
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

  // Real-time Face Presence Detection during EXAM using Google MediaPipe FaceDetector
  const [faceWarning, setFaceWarning] = useState<string | null>(null);
  const [faceStrikeCount, setFaceStrikeCount] = useState(0);
  const faceStrikeCountRef = useRef(0);
  const lastFaceMissingRef = useRef(false);
  const [fullscreenCountdown, setFullscreenCountdown] = useState<number | null>(null);

  const triggerAutoSubmitExam = useCallback(() => {
    setFaceWarning(null);
    setFullscreenCountdown(null);
    if (document.fullscreenElement) {
      void document.exitFullscreen().catch(() => {});
    }
    setStage('COMPLETED');
  }, []);

  useEffect(() => {
    if (stage !== 'EXAM') {
      setFaceWarning(null);
      setFaceStrikeCount(0);
      faceStrikeCountRef.current = 0;
      lastFaceMissingRef.current = false;
      setFullscreenCountdown(null);
      return;
    }

    let cancelled = false;
    let timerId: number | null = null;
    let faceDetector: {
      detectForVideo: (video: HTMLVideoElement, timestampMs: number) => { detections: unknown[] };
      close: () => void;
    } | null = null;

    const playAlertTone = () => {
      try {
        const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
        if (!AudioCtx) return;
        const audio = new AudioCtx();
        const osc = audio.createOscillator();
        const gain = audio.createGain();
        osc.type = 'sine';
        osc.frequency.value = 720;
        gain.gain.value = 0.03; // Soft low-volume beep
        osc.connect(gain);
        gain.connect(audio.destination);
        osc.start();
        osc.stop(audio.currentTime + 0.12);
      } catch {
        // Ignore audio autoplay restrictions
      }
    };

    const init = async () => {
      try {
        const vision = await import('@mediapipe/tasks-vision');
        const fileset = await vision.FilesetResolver.forVisionTasks(
          'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@latest/wasm',
        );
        if (cancelled) return;

        faceDetector = await vision.FaceDetector.createFromOptions(fileset, {
          baseOptions: {
            modelAssetPath:
              'https://storage.googleapis.com/mediapipe-models/face_detector/blaze_face_short_range/float16/1/blaze_face_short_range.tflite',
          },
          runningMode: 'VIDEO',
          minDetectionConfidence: 0.45,
        });

        if (cancelled) {
          faceDetector.close();
          return;
        }

        timerId = window.setInterval(() => {
          const video = videoRef.current;
          if (!video || !faceDetector || video.readyState < 2 || video.videoWidth === 0) {
            return;
          }
          try {
            const result = faceDetector.detectForVideo(video, performance.now());
            const count = result.detections.length;

            if (count === 0) {
              if (!lastFaceMissingRef.current) {
                lastFaceMissingRef.current = true;
                faceStrikeCountRef.current += 1;
                setFaceStrikeCount(faceStrikeCountRef.current);
                if (faceStrikeCountRef.current > 5) {
                  triggerAutoSubmitExam();
                  return;
                }
              }
              setFaceWarning(
                `Violation ${faceStrikeCountRef.current}/5: Face not visible in camera! Keep your face in front of the camera. Exam auto-submits after 5 violations.`,
              );
              playAlertTone();
            } else if (count > 1) {
              if (!lastFaceMissingRef.current) {
                lastFaceMissingRef.current = true;
                faceStrikeCountRef.current += 1;
                setFaceStrikeCount(faceStrikeCountRef.current);
                if (faceStrikeCountRef.current > 5) {
                  triggerAutoSubmitExam();
                  return;
                }
              }
              setFaceWarning(
                `Violation ${faceStrikeCountRef.current}/5: Multiple faces detected! Only the candidate should be visible.`,
              );
              playAlertTone();
            } else {
              lastFaceMissingRef.current = false;
              setFaceWarning(null);
            }
          } catch {
            // Skip single frame errors
          }
        }, 1000);
      } catch {
        // Model load failed (offline/firewall)
      }
    };

    void init();

    return () => {
      cancelled = true;
      if (timerId !== null) window.clearInterval(timerId);
      if (faceDetector) faceDetector.close();
    };
  }, [stage]);

  // Automatically exit fullscreen and redirect to landing page as soon as the exam is submitted
  useEffect(() => {
    if (stage !== 'COMPLETED') return;
    const goHome = () => {
      window.location.href = '/';
    };
    if (document.fullscreenElement && document.exitFullscreen) {
      void document.exitFullscreen().catch(() => {}).finally(goHome);
    } else {
      goHome();
    }
  }, [stage]);

  // Keep fullscreen locked across INSPECTION and EXAM; auto-submit EXAM if outside fullscreen > 5s
  useEffect(() => {
    if (stage !== 'INSPECTION' && stage !== 'EXAM') {
      setFullscreenCountdown(null);
      return;
    }

    let countdownTimer: number | null = null;
    const clearCountdown = () => {
      if (countdownTimer !== null) {
        window.clearInterval(countdownTimer);
        countdownTimer = null;
      }
      setFullscreenCountdown(null);
    };

    const ensureFullscreen = () => {
      if (!document.fullscreenElement && document.documentElement.requestFullscreen) {
        void document.documentElement.requestFullscreen().catch(() => {});
      }
    };

    const startExitCountdown = () => {
      if (stage !== 'EXAM' || countdownTimer !== null) return;
      let remaining = 5;
      setFullscreenCountdown(remaining);
      countdownTimer = window.setInterval(() => {
        remaining -= 1;
        if (document.fullscreenElement) {
          clearCountdown();
          return;
        }
        if (remaining <= 0) {
          clearCountdown();
          triggerAutoSubmitExam();
          return;
        }
        setFullscreenCountdown(remaining);
      }, 1000);
    };

    const onFullscreenChange = () => {
      if (document.fullscreenElement) {
        clearCountdown();
      } else {
        window.addEventListener('pointerdown', ensureFullscreen, { once: true });
        if (stage === 'EXAM') {
          startExitCountdown();
        }
      }
    };

    document.addEventListener('fullscreenchange', onFullscreenChange);
    return () => {
      document.removeEventListener('fullscreenchange', onFullscreenChange);
      window.removeEventListener('pointerdown', ensureFullscreen);
      clearCountdown();
    };
  }, [stage, triggerAutoSubmitExam]);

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

    // Enter fullscreen immediately from user click gesture so INSPECTION -> EXAM stays locked
    if (document.documentElement.requestFullscreen && !document.fullscreenElement) {
      void document.documentElement.requestFullscreen().catch(() => {});
    }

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

  const examTimingLabel = formatExamTiming((examData as any)?.startedAt);

  return (
    <div className="min-h-screen w-full flex flex-col font-sans text-slate-900 antialiased bg-[#f7f7f5]">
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
        <header className="h-14 w-full bg-white px-6 sm:px-10 lg:px-12 flex items-center justify-between border-b border-black/[0.06] shrink-0">
          <div className="flex items-center gap-3">
            <Link to="/" className="inline-flex">
              <BrandMark size="sm" subtitle="Exam Portal" />
            </Link>
          </div>

          <div className="flex items-center gap-3">
            {stage !== 'LOGIN' && examData?.candidateName && (
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#f2f2f0] border border-black/[0.06] text-xs font-medium text-[#111111]">
                <User className="w-3.5 h-3.5 text-[#111111]" />
                <span>{examData.candidateName}</span>
              </div>
            )}
            {stage === 'LOGIN' && (
              <Link
                to="/"
                className="inline-flex h-8 items-center gap-1.5 rounded-full border border-black/[0.08] bg-[#f7f7f5] px-3.5 text-xs font-medium text-[#111111] hover:bg-[#e8e8e4] transition-colors"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Home
              </Link>
            )}
          </div>
        </header>
      )}

      {/* Proctoring Violation Banner */}
      {stage === 'EXAM' && (fullscreenCountdown !== null || faceWarning || warningBanner) && (
        <div className="bg-rose-600 text-white px-6 py-2.5 flex items-center justify-between gap-3 text-xs font-semibold shadow-sm">
          <div className="flex items-center gap-2">
            <ShieldAlert className="w-4 h-4 text-white shrink-0" />
            <span>
              {fullscreenCountdown !== null
                ? `Fullscreen exited! Return to fullscreen within ${fullscreenCountdown}s or your exam will be auto-submitted.`
                : faceWarning || warningBanner}
            </span>
          </div>
          {fullscreenCountdown === null && !faceWarning && (
            <button type="button" onClick={dismissWarning} className="text-white/80 hover:text-white cursor-pointer">
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      )}

      {/* STAGE 0: EXAM PORTAL CLOSED (No scheduled/published assessment) */}
      {stage === 'LOGIN' && !isExamPortalOpen && (
        <div className="flex-1 flex items-center justify-center px-6 py-16 bg-[#f2f2f0]">
          <div className="w-full max-w-md rounded-[28px] border border-black/[0.06] bg-white p-9 text-center space-y-5 shadow-[0_14px_40px_-20px_rgba(17,17,17,0.12)]">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#f2f2f0] text-[#111111]">
              <Clock className="h-5 w-5" />
            </div>
            <div className="space-y-2">
              <span className="inline-flex items-center rounded-full bg-[#f2f2f0] px-3 py-0.5 text-[11px] font-medium text-[#6b6b66]">
                Exam status · Closed
              </span>
              <h1 className="text-2xl font-medium tracking-[-0.03em] text-[#111111]">
                No exam scheduled right now
              </h1>
              <p className="text-sm text-[#6b6b66] leading-relaxed">
                This portal opens automatically when an exam is scheduled for your drive.
              </p>
            </div>
            <div className="pt-1">
              <Link
                to="/"
                className="inline-flex h-11 items-center gap-2 rounded-full bg-[#111111] px-6 text-xs font-medium text-white hover:bg-[#27272a] transition-colors"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Back to Home
              </Link>
            </div>
          </div>
        </div>
      )}

      {/* STAGE 1: MODERN EDITORIAL EXAM LOGIN (Desktop-only, zero scroll) */}
      {stage === 'LOGIN' && isExamPortalOpen && !showLoginCompat && (
        <main className="flex-1 w-full px-4 sm:px-8 lg:px-12 py-4 flex items-center justify-center bg-[#fbfbf9] overflow-hidden">
          {/* Mobile / Small Screen Blocker */}
          <div className="lg:hidden w-full max-w-sm rounded-3xl border border-black/[0.08] bg-white p-7 text-center space-y-4 shadow-[0_14px_36px_-18px_rgba(17,17,17,0.16)]">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#111111] text-white">
              <ShieldAlert className="h-5 w-5" />
            </div>
            <div className="space-y-1.5">
              <h1 className="text-xl font-semibold tracking-[-0.025em] text-[#111111]">
                Desktop Required
              </h1>
              <p className="text-xs text-[#6b6b66] leading-relaxed">
                This proctored exam can only be opened on a laptop or desktop computer with a webcam. Please switch to a larger screen to continue.
              </p>
            </div>
            <Link
              to="/"
              className="inline-flex h-10 items-center gap-1.5 rounded-full bg-[#111111] px-5 text-xs font-medium text-white hover:bg-[#27272a] transition-colors"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to Home
            </Link>
          </div>

          {/* Desktop Exam Login Card (compact, zero vertical scroll) */}
          <div className="hidden lg:grid w-full max-w-4xl rounded-[28px] bg-[#111111] p-7 grid-cols-12 gap-8 items-center shadow-[0_24px_60px_-28px_rgba(17,17,17,0.35)]">
            {/* Left Obsidian Panel */}
            <div className="col-span-5 text-white space-y-4">
              <span className="inline-flex items-center rounded-full bg-white/10 px-3 py-0.5 text-[11px] font-medium text-white/90">
                SDC · Exam Portal
              </span>

              <div className="space-y-2">
                <h1 className="text-3xl font-semibold tracking-[-0.035em] leading-[1.08]">
                  Exam sign in
                </h1>
                <p className="text-xs text-white/70 leading-relaxed">
                  Enter your registered email and 8-character passkey to begin your proctored assessment.
                </p>
              </div>

              <div className="flex flex-col gap-1.5 pt-3 border-t border-white/10 text-[11px] text-white/75">
                <span>• Single-screen fullscreen lock</span>
                <span>• Mandatory webcam monitoring</span>
                <span>• Audited assessment session</span>
              </div>
            </div>

            {/* Right Crisp White Form Card */}
            <div className="col-span-7 w-full min-w-0 rounded-[22px] bg-white p-6 text-[#111111] space-y-3.5">
              <div className="space-y-0.5">
                <h2 className="text-xl font-semibold tracking-[-0.025em] text-[#111111]">
                  Candidate verification
                </h2>
                <p className="text-[11px] text-[#6b6b66]">
                  Use the credentials issued for your drive.
                </p>
              </div>

              {authError && (
                <div className="p-3.5 bg-[#ffe4e6]/75 border border-[#fecdd3] rounded-xl flex items-start gap-2.5 text-[#be123c] text-xs font-medium leading-relaxed">
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{authError}</span>
                </div>
              )}

              <form onSubmit={handleLogin} className="space-y-4">
                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-[#111111] pl-1">
                    Email
                  </label>
                  <input
                    type="email"
                    required
                    placeholder="you@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full min-w-0 h-11 sm:h-12 px-4 bg-[#f7f7f5] border border-black/[0.1] focus:border-[#111111] focus:bg-white focus:ring-2 focus:ring-[#111111]/10 rounded-xl text-sm text-[#111111] placeholder:text-[#9a9a94] focus:outline-none transition-all"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-[#111111] pl-1">
                    Exam passkey
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="8-character passkey"
                    value={passcode}
                    onChange={(e) => setPasscode(e.target.value.toUpperCase())}
                    className="w-full min-w-0 h-11 sm:h-12 px-4 bg-[#f7f7f5] border border-black/[0.1] focus:border-[#111111] focus:bg-white focus:ring-2 focus:ring-[#111111]/10 rounded-xl text-sm font-mono tracking-widest text-[#111111] placeholder:text-[#9a9a94] placeholder:tracking-normal placeholder:font-sans focus:outline-none transition-all uppercase"
                  />
                </div>

                <button
                  type="submit"
                  disabled={isLoggingIn}
                  className="w-full h-12 px-5 bg-[#111111] hover:bg-[#27272a] disabled:opacity-50 text-white rounded-full text-sm font-medium flex items-center justify-center gap-2 transition-all active:scale-[0.99] cursor-pointer mt-1 shadow-[0_8px_22px_-8px_rgba(17,17,17,0.45)]"
                >
                  <span>{isLoggingIn ? 'Checking…' : 'Start exam'}</span>
                  <ChevronRight className="w-4 h-4" />
                </button>
              </form>

              <div className="text-center space-y-2 pt-1">
                <button
                  type="button"
                  onClick={() => setShowLoginCompat(true)}
                  className="text-xs font-medium text-[#6b6b66] hover:text-[#111111] transition-colors cursor-pointer"
                >
                  Check System Compatibility
                </button>
                <p className="text-[11px] text-slate-400">
                  Single-screen lock · Mandatory webcam · Audited session
                </p>
              </div>

              {/* Simple 3-Tab Info Strip */}
              <div className="pt-4 border-t border-black/[0.06] space-y-3">
                <div className="flex items-center gap-1 rounded-full bg-[#f2f2f0] p-1 w-fit">
                  {(
                    [
                      { id: 'instructions', label: 'Instructions' },
                      { id: 'sections', label: 'Sections' },
                      { id: 'proctoring', label: 'Proctoring' },
                    ] as const
                  ).map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setLoginRightTab(tab.id)}
                      className={`px-3 py-1 rounded-full text-xs font-medium transition-colors cursor-pointer ${
                        loginRightTab === tab.id
                          ? 'bg-[#111111] text-white'
                          : 'text-[#6b6b66] hover:text-[#111111]'
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>

                {loginRightTab === 'instructions' && (
                  <ul className="space-y-1 text-xs text-[#6b6b66] leading-relaxed">
                    <li>Use your invited email and 8-character passkey.</li>
                    <li>Includes MCQ and coding/written questions with a timer.</li>
                    <li>Keep your camera on and stay in fullscreen.</li>
                  </ul>
                )}

                {loginRightTab === 'sections' && (
                  <p className="text-xs text-[#6b6b66] leading-relaxed">
                    Section breakdown loads automatically after you sign in.
                  </p>
                )}

                {loginRightTab === 'proctoring' && (
                  <p className="text-xs text-[#6b6b66] leading-relaxed">
                    Your webcam stays active during the test. Tab switches and fullscreen exits are logged.
                  </p>
                )}
              </div>
            </div>
          </div>
        </main>
      )}

      {/* STAGE 1B: 4-STEP SYSTEM COMPATIBILITY CHECK FROM FIRST PAGE */}
      {stage === 'LOGIN' && showLoginCompat && (
        <div className="flex-1 bg-[#f7f7f5]/50 p-4 sm:p-8 flex items-center justify-center">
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
        <div className="flex-1 bg-[#f7f7f5] p-4 sm:p-8 flex items-center justify-center">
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
                className="px-4 py-2 rounded-lg bg-[#111111] text-white text-xs font-semibold cursor-pointer"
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
                  className="w-full py-2.5 px-4 rounded-xl bg-[#111111] hover:bg-[#f2f2f0]0 text-white text-xs font-semibold cursor-pointer"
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
