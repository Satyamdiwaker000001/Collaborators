import React, { useState, useEffect, useRef } from 'react';
import {
  ShieldAlert,
  Camera,
  CameraOff,
  Clock,
  CheckCircle,
  AlertTriangle,
  Send,
  Lock,
  ChevronRight,
  UserCheck,
  FileCheck2,
} from 'lucide-react';
import { assessmentService } from '@/services/api/assessmentService';
import type { CandidateExamViewData, CandidateResultViewData } from '@/types';

export const CandidatePortalPage: React.FC = () => {
  // Step: 'LOGIN' | 'INSPECTION' | 'EXAM' | 'COMPLETED'
  const [stage, setStage] = useState<'LOGIN' | 'INSPECTION' | 'EXAM' | 'COMPLETED'>('LOGIN');

  // Login credentials
  const [email, setEmail] = useState('');
  const [passcode, setPasscode] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [isLoggingIn, setIsLoggingIn] = useState(false);

  // Exam Data
  const [examData, setExamData] = useState<CandidateExamViewData | null>(null);
  const [answers, setAnswers] = useState<Record<string, string[]>>({});
  const [timeRemainingSeconds, setTimeRemainingSeconds] = useState<number>(0);

  // Surveillance & Camera
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [cameraStream, setCameraStream] = useState<MediaStream | null>(null);
  const [cameraState, setCameraState] = useState<'IDLE' | 'GRANTED' | 'DENIED'>('IDLE');
  const [heartbeatCount, setHeartbeatCount] = useState(0);

  // Submission & Result
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [result, setResult] = useState<CandidateResultViewData | null>(null);

  // Cleanup camera stream on unmount
  useEffect(() => {
    return () => {
      if (cameraStream) {
        cameraStream.getTracks().forEach((track) => track.stop());
      }
    };
  }, [cameraStream]);

  // Request Camera Permission
  const requestCamera = async () => {
    try {
      if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { width: { ideal: 640 }, height: { ideal: 480 } },
          audio: false,
        });
        setCameraStream(stream);
        setCameraState('GRANTED');
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
      } else {
        setCameraState('DENIED');
      }
    } catch {
      setCameraState('DENIED');
    }
  };

  // Attach stream when video element renders
  useEffect(() => {
    if (cameraStream && videoRef.current) {
      videoRef.current.srcObject = cameraStream;
    }
  }, [cameraStream, stage]);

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
        setTimeRemainingSeconds(response.data.durationMinutes * 60);
        setStage('INSPECTION');
      } else {
        setAuthError('Access verification failed. Check email and passcode.');
      }
    } catch (err: any) {
      setAuthError(err.response?.data?.error?.message || 'Unable to connect to exam assessment server.');
    } finally {
      setIsLoggingIn(false);
    }
  };

  // Start Exam
  const handleStartExam = () => {
    if (cameraState !== 'GRANTED') {
      alert('Camera access is mandatory for proctored candidate examinations.');
      return;
    }
    setStage('EXAM');
  };

  // Exam Timer Countdown
  useEffect(() => {
    if (stage !== 'EXAM') return;

    const timer = setInterval(() => {
      setTimeRemainingSeconds((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          handleAutoSubmit();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [stage]);

  // WebRTC PeerConnection State
  const peerConnectionRef = useRef<RTCPeerConnection | null>(null);
  const [webrtcState, setWebrtcState] = useState<'DISCONNECTED' | 'CONNECTING' | 'LIVE_STREAMING'>('DISCONNECTED');
  const candidatePeerId = useRef(`cand_${Math.random().toString(36).slice(2, 9)}`);

  // WebRTC Signaling and Stream Attachment (Starts during EXAM)
  useEffect(() => {
    if (stage !== 'EXAM' || !examData?.assignmentId || !cameraStream) return;

    let isSubscribed = true;
    let pollInterval: NodeJS.Timeout | null = null;
    let lastPollTimestamp = Date.now();

    const setupWebRtc = async () => {
      try {
        // 1. Fetch ICE configuration from backend
        const iceRes = await assessmentService.getIceConfig();
        const iceServers = iceRes.data?.iceServers || [{ urls: ['stun:stun.l.google.com:19302'] }];

        // 2. Initialize RTCPeerConnection
        const pc = new RTCPeerConnection({ iceServers });
        peerConnectionRef.current = pc;

        // 3. Attach actual camera tracks to PeerConnection
        cameraStream.getTracks().forEach((track) => {
          pc.addTrack(track, cameraStream);
        });

        // 4. Handle ICE Candidates generated by browser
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

        // 5. Track connection state
        pc.onconnectionstatechange = () => {
          if (!isSubscribed) return;
          if (pc.connectionState === 'connected') {
            setWebrtcState('LIVE_STREAMING');
          } else if (pc.connectionState === 'connecting') {
            setWebrtcState('CONNECTING');
          } else {
            setWebrtcState('DISCONNECTED');
          }
        };

        // 6. Join invigilation room
        await assessmentService.joinSignaling(examData.assignmentId, {
          peerType: 'CANDIDATE',
          peerId: candidatePeerId.current,
          candidateEmail: examData.candidateEmail,
        });

        // 7. Create and send OFFER to examiner
        const offer = await pc.createOffer();
        await pc.setLocalDescription(offer);

        await assessmentService.postSignalingMessage(examData.assignmentId, {
          senderType: 'CANDIDATE',
          senderId: candidatePeerId.current,
          type: 'OFFER',
          payload: offer,
        });

        // 8. Poll for examiner ANSWER or ICE candidates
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
                // If examiner reconnected, re-send fresh offer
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
            // Keep exam proceeding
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
  }, [stage, examData?.assignmentId, cameraStream]);

  useEffect(() => {
    if (stage !== 'EXAM' || !examData?.assignmentId) return;

    const interval = setInterval(async () => {
      try {
        const isTrackLive = cameraStream?.getVideoTracks().some((t) => t.readyState === 'live' && t.enabled);
        const currentCameraStatus = isTrackLive ? 'GRANTED' : 'DISCONNECTED';

        await assessmentService.sendHeartbeat(examData.assignmentId, {
          cameraStatus: currentCameraStatus,
        });
        setHeartbeatCount((c) => c + 1);
      } catch {
        // Continue exam, failure noted on server
      }
    }, 10000);

    return () => clearInterval(interval);
  }, [stage, examData?.assignmentId, cameraStream]);

  // Handle Option Selection
  const toggleOption = (questionId: string, optionId: string, isMulti: boolean) => {
    setAnswers((prev) => {
      const current = prev[questionId] || [];
      if (isMulti) {
        const exists = current.includes(optionId);
        const updated = exists ? current.filter((id) => id !== optionId) : [...current, optionId];
        return { ...prev, [questionId]: updated };
      }
      return { ...prev, [questionId]: [optionId] };
    });
  };

  // Auto-submit on time expiry
  const handleAutoSubmit = () => {
    submitExamForm();
  };

  // Final Submit
  const submitExamForm = async () => {
    if (!examData?.assignmentId) return;
    setIsSubmitting(true);

    try {
      const payloadAnswers = Object.entries(answers).map(([qId, optIds]) => ({
        questionId: qId,
        selectedOptionIds: optIds,
      }));

      const res = await assessmentService.submitExam(examData.assignmentId, {
        answers: payloadAnswers,
      });

      if (res.success && res.data) {
        setResult(res.data);
        setStage('COMPLETED');
        localStorage.removeItem('candidate_session_token');
        if (cameraStream) {
          cameraStream.getTracks().forEach((t) => t.stop());
        }
      }
    } catch (err: any) {
      alert(err.response?.data?.error?.message || 'Error occurred while submitting assessment.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const formatTime = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans">
      {/* Top Banner */}
      <header className="border-b border-slate-800 bg-slate-900/80 backdrop-blur px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="h-9 w-9 rounded-lg bg-indigo-600 flex items-center justify-center font-bold text-white shadow-md">
            C
          </div>
          <div>
            <h1 className="text-sm font-semibold tracking-wide text-white">COLLABORATORS CANDIDATE PORTAL</h1>
            <p className="text-xs text-slate-400">Proctored Examination & Surveillance Environment</p>
          </div>
        </div>

        {stage === 'EXAM' && (
          <div className="flex items-center gap-6">
            <div className="flex items-center gap-2 bg-slate-800/80 border border-slate-700 px-3 py-1.5 rounded-lg">
              <Clock className="w-4 h-4 text-amber-400 animate-pulse" />
              <span className="text-xs text-slate-400">Time Left:</span>
              <span className="text-sm font-mono font-bold text-amber-300">{formatTime(timeRemainingSeconds)}</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="relative flex h-2.5 w-2.5">
                <span className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${
                  webrtcState === 'LIVE_STREAMING' ? 'bg-emerald-400' : 'bg-amber-400'
                }`}></span>
                <span className={`relative inline-flex rounded-full h-2.5 w-2.5 ${
                  webrtcState === 'LIVE_STREAMING' ? 'bg-emerald-500' : 'bg-amber-500'
                }`}></span>
              </span>
              <span className={`text-xs font-medium ${
                webrtcState === 'LIVE_STREAMING' ? 'text-emerald-400' : 'text-amber-300'
              }`}>
                {webrtcState === 'LIVE_STREAMING' ? 'WebRTC Live Surveillance Active' : 'Camera Active (Awaiting Examiner)'}
              </span>
            </div>
          </div>
        )}
      </header>

      {/* Main Content Area */}
      <main className="flex-1 flex flex-col items-center justify-center p-6">
        {/* STAGE 1: LOGIN */}
        {stage === 'LOGIN' && (
          <div className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-xl p-8 shadow-2xl">
            <div className="text-center mb-6">
              <div className="inline-flex items-center justify-center p-3 bg-indigo-500/10 border border-indigo-500/20 rounded-full text-indigo-400 mb-3">
                <Lock className="w-6 h-6" />
              </div>
              <h2 className="text-xl font-bold text-white">Candidate Assessment Access</h2>
              <p className="text-xs text-slate-400 mt-1">
                Enter your registered recruitment email and secure access passcode received in your invitation.
              </p>
            </div>

            {authError && (
              <div className="mb-4 p-3 bg-rose-500/10 border border-rose-500/30 rounded-lg flex items-center gap-2 text-rose-300 text-xs">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>{authError}</span>
              </div>
            )}

            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Registered Email Address</label>
                <input
                  type="email"
                  required
                  placeholder="candidate@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-sm text-white focus:outline-none focus:border-indigo-500 transition-colors"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Access Passcode</label>
                <input
                  type="text"
                  required
                  placeholder="8-character passcode (e.g. A9B2X7K1)"
                  value={passcode}
                  onChange={(e) => setPasscode(e.target.value.toUpperCase())}
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-sm font-mono tracking-wider text-white focus:outline-none focus:border-indigo-500 transition-colors uppercase"
                />
              </div>

              <button
                type="submit"
                disabled={isLoggingIn}
                className="w-full py-2.5 px-4 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white rounded-lg text-sm font-semibold flex items-center justify-center gap-2 shadow-lg shadow-indigo-600/20 transition-all cursor-pointer"
              >
                {isLoggingIn ? 'Verifying Access...' : 'Verify Access & Enter'}
                <ChevronRight className="w-4 h-4" />
              </button>
            </form>
          </div>
        )}

        {/* STAGE 2: PRE-EXAM SURVEILLANCE & SYSTEM CHECK */}
        {stage === 'INSPECTION' && examData && (
          <div className="w-full max-w-2xl bg-slate-900 border border-slate-800 rounded-xl p-8 shadow-2xl">
            <div className="border-b border-slate-800 pb-4 mb-6">
              <span className="text-xs uppercase tracking-wider font-semibold text-indigo-400">Pre-Exam Checkpoint</span>
              <h2 className="text-xl font-bold text-white mt-1">{examData.title}</h2>
              <p className="text-xs text-slate-400 mt-1">Candidate: <span className="text-slate-200 font-medium">{examData.candidateName}</span> ({examData.candidateEmail})</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
              {/* Exam Info */}
              <div className="space-y-3 bg-slate-950/50 p-4 rounded-lg border border-slate-800">
                <h3 className="text-xs font-semibold text-slate-300 uppercase tracking-wider">Assessment Rules</h3>
                <ul className="text-xs text-slate-400 space-y-2">
                  <li className="flex items-center gap-2">
                    <CheckCircle className="w-3.5 h-3.5 text-indigo-400" />
                    <span>Duration: <strong className="text-white">{examData.durationMinutes} Minutes</strong></span>
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle className="w-3.5 h-3.5 text-indigo-400" />
                    <span>Questions: <strong className="text-white">{examData.questions.length} Items</strong></span>
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle className="w-3.5 h-3.5 text-indigo-400" />
                    <span>Total Marks: <strong className="text-white">{examData.totalMarks} Marks</strong></span>
                  </li>
                  <li className="flex items-center gap-2">
                    <ShieldAlert className="w-3.5 h-3.5 text-amber-400" />
                    <span>Live webcam surveillance is enforced throughout.</span>
                  </li>
                </ul>
              </div>

              {/* Live Webcam Preview */}
              <div className="flex flex-col items-center justify-center bg-slate-950 p-4 rounded-lg border border-slate-800 text-center">
                <div className="w-48 h-36 bg-slate-900 rounded-lg overflow-hidden border border-slate-800 relative flex items-center justify-center mb-3">
                  <video
                    ref={videoRef}
                    autoPlay
                    playsInline
                    muted
                    className={`w-full h-full object-cover ${cameraState === 'GRANTED' ? 'block' : 'hidden'}`}
                  />
                  {cameraState !== 'GRANTED' && (
                    <div className="flex flex-col items-center text-slate-500">
                      <CameraOff className="w-8 h-8 mb-1" />
                      <span className="text-[10px]">Camera not enabled</span>
                    </div>
                  )}
                </div>

                {cameraState !== 'GRANTED' ? (
                  <button
                    onClick={requestCamera}
                    type="button"
                    className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-indigo-300 border border-slate-700 rounded-lg text-xs font-medium flex items-center gap-1.5 cursor-pointer"
                  >
                    <Camera className="w-3.5 h-3.5" />
                    Enable Web Camera
                  </button>
                ) : (
                  <div className="flex items-center gap-1.5 text-emerald-400 text-xs font-medium">
                    <UserCheck className="w-4 h-4" />
                    Camera Verified & Active
                  </div>
                )}
              </div>
            </div>

            <button
              onClick={handleStartExam}
              disabled={cameraState !== 'GRANTED'}
              className="w-full py-3 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 disabled:cursor-not-allowed text-white rounded-lg text-sm font-semibold flex items-center justify-center gap-2 shadow-lg shadow-emerald-600/20 transition-all cursor-pointer"
            >
              Start Examination Now
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* STAGE 3: ACTIVE PROCTORED EXAM */}
        {stage === 'EXAM' && examData && (
          <div className="w-full max-w-4xl grid grid-cols-1 lg:grid-cols-4 gap-6">
            {/* Question Panel */}
            <div className="lg:col-span-3 space-y-6">
              <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 shadow-xl">
                <div className="flex items-center justify-between border-b border-slate-800 pb-3 mb-6">
                  <div>
                    <h2 className="text-base font-bold text-white">{examData.title}</h2>
                    <p className="text-xs text-slate-400">{examData.instructions || 'Answer all questions carefully.'}</p>
                  </div>
                  <span className="text-xs font-mono bg-slate-800 px-2.5 py-1 rounded text-slate-300">
                    {Object.keys(answers).length} / {examData.questions.length} Answered
                  </span>
                </div>

                <div className="space-y-8">
                  {examData.questions.map((q, idx) => {
                    const isMulti = q.questionType === 'MULTIPLE_CHOICE';
                    const selected = answers[q.id] || [];

                    return (
                      <div key={q.id} className="p-4 rounded-xl bg-slate-950/60 border border-slate-800/80">
                        <div className="flex items-start justify-between gap-4 mb-3">
                          <span className="text-xs font-bold text-indigo-400 uppercase tracking-wide">
                            Question {idx + 1}
                          </span>
                          <span className="text-xs bg-slate-800 text-slate-300 px-2 py-0.5 rounded font-mono">
                            {q.weightage} marks
                          </span>
                        </div>

                        <p className="text-sm font-medium text-slate-100 mb-4 whitespace-pre-wrap">{q.questionText}</p>

                        <div className="space-y-2">
                          {q.options.map((opt) => {
                            const isSelected = selected.includes(opt.id);
                            return (
                              <button
                                key={opt.id}
                                type="button"
                                onClick={() => toggleOption(q.id, opt.id, isMulti)}
                                className={`w-full text-left px-3.5 py-2.5 rounded-lg border text-xs flex items-center gap-3 transition-colors cursor-pointer ${
                                  isSelected
                                    ? 'bg-indigo-600/20 border-indigo-500 text-white font-medium'
                                    : 'bg-slate-900 border-slate-800 text-slate-300 hover:bg-slate-800/60'
                                }`}
                              >
                                <span
                                  className={`w-4 h-4 rounded-full flex items-center justify-center text-[10px] border ${
                                    isSelected
                                      ? 'bg-indigo-600 border-indigo-400 text-white'
                                      : 'border-slate-600 text-slate-400'
                                  }`}
                                >
                                  {opt.id}
                                </span>
                                <span>{opt.text}</span>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                </div>

                <div className="mt-8 pt-6 border-t border-slate-800 flex justify-end">
                  <button
                    onClick={submitExamForm}
                    disabled={isSubmitting}
                    className="px-6 py-2.5 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white rounded-lg text-sm font-semibold flex items-center gap-2 shadow-lg shadow-indigo-600/20 cursor-pointer"
                  >
                    <Send className="w-4 h-4" />
                    {isSubmitting ? 'Submitting Answers...' : 'Submit Assessment'}
                  </button>
                </div>
              </div>
            </div>

            {/* Sidebar: Invigilator Camera Feed & Progress */}
            <div className="space-y-4">
              <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 shadow-xl text-center">
                <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider block mb-2">
                  Proctor Camera Feed
                </span>
                <div className="w-full h-36 bg-black rounded-lg overflow-hidden border border-slate-800 relative mb-3">
                  <video ref={videoRef} autoPlay playsInline muted className="w-full h-full object-cover" />
                  <div className="absolute top-2 right-2 px-1.5 py-0.5 bg-rose-500/80 rounded text-[9px] font-bold text-white uppercase tracking-wider">
                    REC
                  </div>
                </div>
                <div className="text-[11px] text-slate-400">
                  Heartbeat checks: <span className="font-mono text-emerald-400 font-bold">{heartbeatCount}</span>
                </div>
              </div>

              <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 shadow-xl">
                <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider block mb-2">
                  Overview
                </span>
                <div className="grid grid-cols-4 gap-1.5">
                  {examData.questions.map((q, idx) => (
                    <div
                      key={q.id}
                      className={`h-7 flex items-center justify-center text-xs font-mono font-medium rounded ${
                        answers[q.id]?.length
                          ? 'bg-indigo-600 text-white font-bold'
                          : 'bg-slate-800 text-slate-400 border border-slate-700'
                      }`}
                    >
                      {idx + 1}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* STAGE 4: COMPLETED / SUBMITTED RESULT VIEW */}
        {stage === 'COMPLETED' && result && (
          <div className="w-full max-w-lg bg-slate-900 border border-slate-800 rounded-xl p-8 shadow-2xl text-center">
            <div className="inline-flex items-center justify-center p-3 bg-emerald-500/10 border border-emerald-500/20 rounded-full text-emerald-400 mb-4">
              <FileCheck2 className="w-8 h-8" />
            </div>
            <h2 className="text-xl font-bold text-white">Assessment Submitted Successfully</h2>
            <p className="text-xs text-slate-400 mt-1 mb-6">
              Your assessment responses have been recorded and objectively evaluated.
            </p>

            <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 mb-6 text-left space-y-3">
              <div className="flex justify-between text-xs">
                <span className="text-slate-400">Candidate:</span>
                <span className="text-white font-medium">{result.candidateName}</span>
              </div>
              <div className="flex justify-between text-xs">
                <span className="text-slate-400">Total Marks:</span>
                <span className="text-white font-mono">{result.totalMarks}</span>
              </div>
              <div className="flex justify-between text-xs">
                <span className="text-slate-400">Obtained Score:</span>
                <span className="text-white font-mono font-bold">{result.obtainedMarks}</span>
              </div>
              <div className="flex justify-between text-xs">
                <span className="text-slate-400">Percentage:</span>
                <span className="text-white font-mono">{result.percentage.toFixed(2)}%</span>
              </div>
              <div className="flex justify-between text-xs pt-2 border-t border-slate-800">
                <span className="text-slate-400">Evaluation Result:</span>
                <span
                  className={`font-bold px-2 py-0.5 rounded text-xs ${
                    result.passed ? 'bg-emerald-500/20 text-emerald-400' : 'bg-rose-500/20 text-rose-400'
                  }`}
                >
                  {result.passed ? 'PASS' : 'FAIL'}
                </span>
              </div>
            </div>

            <p className="text-[11px] text-slate-500">
              The recruitment committee will review your submission and contact you regarding merit ranking and subsequent steps.
            </p>
          </div>
        )}
      </main>
    </div>
  );
};
export default CandidatePortalPage;
