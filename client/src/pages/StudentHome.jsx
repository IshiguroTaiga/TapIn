import React, { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import LiveGeofenceMap from '../components/LiveGeofenceMap';
import { QRCodeSVG } from 'qrcode.react';
import { createSocket } from '../services/socket';
import {
  MapPin,
  Clock,
  ShieldCheck,
  ShieldAlert,
  CheckCircle,
  XCircle,
  AlertTriangle,
  UserCheck,
  Compass,
  Zap,
  RefreshCw,
  Activity,
  Bell,
  Smartphone,
  Key,
  QrCode,
  Download,
  Camera,
  CheckSquare,
  Award,
  UploadCloud,
  FileCheck,
  Eye,
  Fingerprint,
  Mail,
  Copy,
  Check,
  FileCode,
  Lock,
  X,
  AlertCircle,
  Navigation,
  LogIn,
  LogOut
} from 'lucide-react';
import { DEMO_MODE } from '../config/brand';

const LAST_ID_KEY = 'tapin_last_student_id';
function readLastStudentId() {
  try {
    return localStorage.getItem(LAST_ID_KEY) || '';
  } catch (e) {
    return '';
  }
}

function normalizePolygon(poly) {
  if (!poly) return [];
  let raw = poly;
  while (typeof raw === 'string') {
    try {
      raw = JSON.parse(raw);
    } catch (e) {
      break;
    }
  }

  // Handle GeoJSON format { type: 'Polygon', coordinates: [[[lng, lat], ...]] }
  if (raw && raw.type === 'Polygon' && Array.isArray(raw.coordinates) && raw.coordinates[0]) {
    return raw.coordinates[0].map(c => [parseFloat(c[1]), parseFloat(c[0])]).filter(c => !isNaN(c[0]) && !isNaN(c[1]));
  }

  if (!Array.isArray(raw)) return [];

  return raw.map(p => {
    if (Array.isArray(p) && p.length >= 2) return [parseFloat(p[0]), parseFloat(p[1])];
    if (typeof p === 'object' && p !== null) {
      const lat = parseFloat(p.lat !== undefined ? p.lat : p.latitude);
      const lng = parseFloat(p.lng !== undefined ? p.lng : p.lon !== undefined ? p.lon : p.longitude);
      if (!isNaN(lat) && !isNaN(lng)) return [lat, lng];
    }
    return null;
  }).filter(Boolean);
}

export default function StudentHome({ onOpenPwaNotice }) {
  const [studentId, setStudentId] = useState(() => readLastStudentId() || (DEMO_MODE ? '23-140015' : ''));
  const [studentInfo, setStudentInfo] = useState(null);
  const [studentError, setStudentError] = useState(null);
  
  const [activeEvent, setActiveEvent] = useState(null);
  const [allActiveEvents, setAllActiveEvents] = useState([]);
  const [selectedEventId, setSelectedEventId] = useState(null);
  const [eventLoading, setEventLoading] = useState(true);

  // Live Location & Sensors State
  const [locationPermission, setLocationPermission] = useState('prompt');
  const [locationErrorCode, setLocationErrorCode] = useState(null);
  const [coords, setCoords] = useState(null);
  const [accuracy, setAccuracy] = useState(null);
  const [motionData, setMotionData] = useState(null);
  const [distanceMeters, setDistanceMeters] = useState(null);
  const [inRange, setInRange] = useState(false);

  // Grace Period Countdown
  const [graceSecondsLeft, setGraceSecondsLeft] = useState(null);
  const [isGraceActive, setIsGraceActive] = useState(false);
  const [graceExpired, setGraceExpired] = useState(false);

  // Submission State
  const [submitting, setSubmitting] = useState(false);
  const [submissionResult, setSubmissionResult] = useState(null);
  const [submissionError, setSubmissionError] = useState(null);

  // WebAuthn Biometrics State
  const [hasWebAuthn, setHasWebAuthn] = useState(false);
  const [isEnrollingWebAuthn, setIsEnrollingWebAuthn] = useState(false);
  const [webAuthnSuccess, setWebAuthnSuccess] = useState(null);
  const [webAuthnError, setWebAuthnError] = useState(null);
  const [isWebAuthnSupported, setIsWebAuthnSupported] = useState(true);

  // Email OTP Fallback State
  const [authMode, setAuthMode] = useState('webauthn'); // 'webauthn' | 'email_otp'
  const [maskedEmail, setMaskedEmail] = useState('');
  const [otpInput, setOtpInput] = useState('');
  const [otpSending, setOtpSending] = useState(false);
  const [otpSent, setOtpSent] = useState(false);
  const [otpCooldown, setOtpCooldown] = useState(0);
  const [otpError, setOtpError] = useState(null);
  const [otpDevCode, setOtpDevCode] = useState(null);
  const [verifiedOtpToken, setVerifiedOtpToken] = useState(null);

  // Cryptographic Credential State (Backwards-compatibility)
  const [credentialPass, setCredentialPass] = useState(null);
  const [isEnrollingKey, setIsEnrollingKey] = useState(false);
  const [showQrModal, setShowQrModal] = useState(false);
  const [keyEnrollSuccess, setKeyEnrollSuccess] = useState(null);

  // Checkpoints & Task Distribution State
  const [checkpointProximity, setCheckpointProximity] = useState(null);
  const [activeTaskAssignment, setActiveTaskAssignment] = useState(null);
  const [taskPhotoFile, setTaskPhotoFile] = useState(null);
  const [taskPhotoPreview, setTaskPhotoPreview] = useState(null);
  const [taskAnswerText, setTaskAnswerText] = useState('');
  const [submittingTask, setSubmittingTask] = useState(false);
  const [taskSubmissionResult, setTaskSubmissionResult] = useState(null);
  const [taskSubmitError, setTaskSubmitError] = useState(null);
  const [studentVisits, setStudentVisits] = useState([]);
  const [verifiedCheckpointIds, setVerifiedCheckpointIds] = useState([]);
  const [pendingCheckpointIds, setPendingCheckpointIds] = useState([]);
  const [rejectedCheckpointIds, setRejectedCheckpointIds] = useState([]);
  const [studentAssignments, setStudentAssignments] = useState([]);
  const [checkingProximity, setCheckingProximity] = useState(false);

  // Real-Time Student Attendance State & Action Selector
  const [attendanceStatus, setAttendanceStatus] = useState(null);
  const [forcedAction, setForcedAction] = useState('auto'); // 'auto' | 'time_in' | 'time_out'
  const [authStepLog, setAuthStepLog] = useState(null);

  const watchIdRef = useRef(null);
  const graceTimerRef = useRef(null);
  const otpCooldownTimerRef = useRef(null);

  // Check WebAuthn support and registered status
  useEffect(() => {
    if (typeof window !== 'undefined') {
      setIsWebAuthnSupported(Boolean(window.PublicKeyCredential));
    }
  }, []);

  useEffect(() => {
    if (!studentId || studentId.trim().length < 5) return;
    checkWebAuthnStatus(studentId.trim());
  }, [studentId]);

  const checkWebAuthnStatus = async (id) => {
    try {
      const res = await axios.get(`/api/auth/webauthn/status/${id}`);
      setHasWebAuthn(Boolean(res.data?.has_webauthn));
    } catch (err) {
      setHasWebAuthn(false);
    }
  };

  // OTP Cooldown Countdown Timer
  useEffect(() => {
    if (otpCooldown > 0) {
      otpCooldownTimerRef.current = setTimeout(() => {
        setOtpCooldown(otpCooldown - 1);
      }, 1000);
    }
    return () => clearTimeout(otpCooldownTimerRef.current);
  }, [otpCooldown]);

  // Load saved local private key / credential pass if available
  useEffect(() => {
    if (!studentId) return;
    const stored = localStorage.getItem(`tapin_credential_${studentId.trim()}`);
    if (stored) {
      try {
        setCredentialPass(JSON.parse(stored));
      } catch (e) {}
    } else {
      setCredentialPass(null);
    }
  }, [studentId]);

  // Fetch active events (filtered strictly for active status & student college eligibility)
  useEffect(() => {
    fetchActiveEvents();
  }, [studentInfo?.college]);

  const fetchActiveEvents = async (targetCollege = studentInfo?.college) => {
    setEventLoading(true);
    try {
      let eventsList = [];
      try {
        const res = await axios.get('/api/events/active/all', {
          params: {
            student_id: studentId.trim(),
            college: targetCollege || 'all'
          }
        });
        eventsList = Array.isArray(res.data) ? res.data : [];
      } catch (e1) {
        try {
          const res = await axios.get('/api/events/active', {
            params: {
              student_id: studentId.trim(),
              college: targetCollege || 'all'
            }
          });
          if (res.data) eventsList = [res.data];
        } catch (e2) {}
      }

      if (eventsList.length === 0) {
        try {
          const singleRes = await axios.get('/api/events/active');
          if (singleRes.data) eventsList = [singleRes.data];
        } catch (e3) {}
      }

      setAllActiveEvents(eventsList);
      
      if (eventsList.length > 0) {
        if (selectedEventId) {
          const matched = eventsList.find(e => e.id === parseInt(selectedEventId));
          setActiveEvent(matched || eventsList[0]);
        } else {
          setActiveEvent(eventsList[0]);
          setSelectedEventId(eventsList[0].id);
        }
      } else {
        setActiveEvent(null);
      }
    } catch (err) {
      setActiveEvent(null);
      setAllActiveEvents([]);
    } finally {
      setEventLoading(false);
    }
  };

  // Student ID Lookup
  useEffect(() => {
    if (!studentId || studentId.trim().length < 5) {
      setStudentInfo(null);
      setStudentError(null);
      return;
    }

    const timer = setTimeout(async () => {
      try {
        const res = await axios.get(`/api/students/lookup/${encodeURIComponent(studentId.trim())}`);
        setStudentInfo(res.data);
        setStudentError(null);
        try { localStorage.setItem(LAST_ID_KEY, studentId.trim()); } catch (e) { /* ignore */ }
        fetchActiveEvents(res.data?.college);
        if (activeEvent) {
          fetchStudentCheckpointStatus(activeEvent.id, res.data.student_id);
          fetchStudentAttendanceStatus(activeEvent.id, res.data.student_id);
        }
      } catch (err) {
        setStudentInfo(null);
        setStudentError('Student ID not found in university database');
        setAttendanceStatus(null);
      }
    }, 300);

    return () => clearTimeout(timer);
  }, [studentId]);

  // Fetch Student Attendance Record (Time In / Time Out)
  const fetchStudentAttendanceStatus = async (eventId, sId) => {
    if (!eventId || !sId) return;
    try {
      const res = await axios.get(`/api/attendance/student-status/${eventId}/${encodeURIComponent(sId)}`);
      setAttendanceStatus(res.data);
    } catch (err) {
      setAttendanceStatus(null);
    }
  };

  // Fetch Student Checkpoint Visits & Task History
  const fetchStudentCheckpointStatus = async (eventId, sId) => {
    if (!eventId || !sId) return;
    try {
      const res = await axios.get(`/api/checkpoints/student-status/${eventId}/${encodeURIComponent(sId)}`);
      setStudentVisits(res.data.visits || []);
      setVerifiedCheckpointIds(res.data.verifiedCheckpointIds || []);
      setPendingCheckpointIds(res.data.pendingCheckpointIds || []);
      setRejectedCheckpointIds(res.data.rejectedCheckpointIds || []);
      setStudentAssignments(res.data.assignments || []);
    } catch (err) {}
  };

  // Sync attendance and checkpoints when active event changes & listen for real-time admin approvals
  useEffect(() => {
    if (activeEvent && studentInfo) {
      fetchStudentAttendanceStatus(activeEvent.id, studentInfo.student_id);
      fetchStudentCheckpointStatus(activeEvent.id, studentInfo.student_id);
    }

    const socket = createSocket();
    socket.on('task_submission_approved', (data) => {
      if (activeEvent && studentInfo && data.studentId === studentInfo.student_id) {
        fetchStudentCheckpointStatus(activeEvent.id, studentInfo.student_id);
        fetchStudentAttendanceStatus(activeEvent.id, studentInfo.student_id);
      }
    });

    socket.on('task_submission_rejected', (data) => {
      if (activeEvent && studentInfo && data.studentId === studentInfo.student_id) {
        fetchStudentCheckpointStatus(activeEvent.id, studentInfo.student_id);
      }
    });

    socket.on('task_submissions_bulk_approved', () => {
      if (activeEvent && studentInfo) {
        fetchStudentCheckpointStatus(activeEvent.id, studentInfo.student_id);
        fetchStudentAttendanceStatus(activeEvent.id, studentInfo.student_id);
      }
    });

    return () => {
      socket.disconnect();
    };
  }, [activeEvent?.id, studentInfo?.student_id]);

  // Evaluate Checkpoint Proximity when student coordinates update
  useEffect(() => {
    if (!coords || !activeEvent || !studentInfo) return;

    const checkProximity = async () => {
      setCheckingProximity(true);
      try {
        const res = await axios.post('/api/checkpoints/proximity', {
          student_id: studentInfo.student_id,
          event_id: activeEvent.id,
          lat: coords.lat,
          lng: coords.lng,
          accuracy: accuracy || 5,
          signature: credentialPass?.signature
        });

        setCheckpointProximity(res.data.proximity);
        if (res.data.taskAssignment) {
          setActiveTaskAssignment(res.data.taskAssignment);
        }
        fetchStudentCheckpointStatus(activeEvent.id, studentInfo.student_id);
      } catch (err) {
        console.error('Error evaluating checkpoint proximity:', err);
      } finally {
        setCheckingProximity(false);
      }
    };

    checkProximity();
  }, [coords?.lat, coords?.lng, activeEvent?.id, studentInfo?.student_id]);

  // Pure Ray-Casting Point-in-Polygon check for live client-side telemetry
  const isPointInPolygon = (point, polygon) => {
    const poly = normalizePolygon(polygon);
    if (!point || !poly || poly.length < 3) return false;
    const [lat, lng] = Array.isArray(point) ? point : [point.lat, point.lng];
    let inside = false;
    const n = poly.length;
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      const [lat1, lng1] = poly[i];
      const [lat2, lng2] = poly[j];

      // On-segment boundary check
      const minLat = Math.min(lat1, lat2) - 1e-7;
      const maxLat = Math.max(lat1, lat2) + 1e-7;
      const minLng = Math.min(lng1, lng2) - 1e-7;
      const maxLng = Math.max(lng1, lng2) + 1e-7;
      if (lat >= minLat && lat <= maxLat && lng >= minLng && lng <= maxLng) {
        const cross = (lat - lat1) * (lng2 - lng1) - (lng - lng1) * (lat2 - lat1);
        if (Math.abs(cross) <= 1e-7) return true;
      }

      const intersects = ((lat1 > lat) !== (lat2 > lat)) &&
        (lng < (lng2 - lng1) * (lat - lat1) / (lat2 - lat1) + lng1);
      if (intersects) inside = !inside;
    }
    return inside;
  };

  // Re-evaluate Geofence containment whenever student coordinates OR activeEvent change
  useEffect(() => {
    if (!coords || !activeEvent) return;

    const { lat, lng } = coords;
    const dist = calculateHaversine(lat, lng, activeEvent.center_lat, activeEvent.center_lng);
    setDistanceMeters(dist);

    const poly = normalizePolygon(activeEvent.polygon_coordinates);
    let inside = false;
    if (poly.length >= 3) {
      inside = isPointInPolygon([lat, lng], poly);
    } else {
      inside = dist <= (activeEvent.radius_m || 100);
    }
    setInRange(inside);

    // Handle Grace Period Countdown
    if (!inside && !isGraceActive && !graceExpired) {
      startGraceCountdown(activeEvent.grace_minutes * 60);
    } else if (inside && isGraceActive) {
      resetGraceCountdown();
    }
  }, [coords, activeEvent]);

  // Request & Watch Geolocation
  const requestLocation = () => {
    if (!('geolocation' in navigator)) {
      setLocationErrorCode(2);
      setLocationPermission('denied');
      return;
    }

    setLocationPermission('requesting');
    setLocationErrorCode(null);
    if (watchIdRef.current) navigator.geolocation.clearWatch(watchIdRef.current);

    watchIdRef.current = navigator.geolocation.watchPosition(
      (pos) => {
        setLocationPermission('granted');
        setLocationErrorCode(null);
        const lat = pos.coords.latitude;
        const lng = pos.coords.longitude;
        const acc = pos.coords.accuracy;

        setCoords({ lat, lng });
        setAccuracy(acc);
      },
      (err) => {
        setLocationErrorCode(err.code);
        setLocationPermission(prev => (prev === 'granted' && err.code !== 1 ? prev : 'denied'));
        console.error('Geolocation error:', err);
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 0
      }
    );

    // Listen to Device Acceleration (Accelerometer sensor for spoof detection)
    if (window.DeviceMotionEvent) {
      window.addEventListener('devicemotion', (e) => {
        if (e.accelerationIncludingGravity) {
          setMotionData({
            accelX: e.accelerationIncludingGravity.x || 0,
            accelY: e.accelerationIncludingGravity.y || 0,
            accelZ: e.accelerationIncludingGravity.z || 9.81
          });
        }
      }, { once: true });
    }
  };

  // Returning visitors who already allowed location don't need to tap the button again
  useEffect(() => {
    if (!navigator.permissions?.query) return;
    navigator.permissions.query({ name: 'geolocation' })
      .then((p) => { if (p.state === 'granted') requestLocation(); })
      .catch(() => {});
  }, []);

  useEffect(() => {
    return () => {
      if (watchIdRef.current) navigator.geolocation.clearWatch(watchIdRef.current);
      if (graceTimerRef.current) clearInterval(graceTimerRef.current);
    };
  }, []);

  // Haversine helper for immediate client feedback
  const calculateHaversine = (lat1, lon1, lat2, lon2) => {
    const R = 6371000;
    const dLat = (lat2 - lat1) * (Math.PI / 180);
    const dLon = (lon2 - lon1) * (Math.PI / 180);
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(lat1 * (Math.PI / 180)) *
        Math.cos(lat2 * (Math.PI / 180)) *
        Math.sin(dLon / 2) *
        Math.sin(dLon / 2);
    return Math.round(R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)));
  };

  // Grace Period Countdown Logic
  const startGraceCountdown = (seconds) => {
    setIsGraceActive(true);
    setGraceSecondsLeft(seconds);

    if (graceTimerRef.current) clearInterval(graceTimerRef.current);

    graceTimerRef.current = setInterval(() => {
      setGraceSecondsLeft((prev) => {
        if (prev <= 1) {
          clearInterval(graceTimerRef.current);
          setIsGraceActive(false);
          setGraceExpired(true);
          sendGraceWarningNotification();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
  };

  const resetGraceCountdown = () => {
    if (graceTimerRef.current) clearInterval(graceTimerRef.current);
    setIsGraceActive(false);
    setGraceSecondsLeft(null);
    setGraceExpired(false);
  };

  const sendGraceWarningNotification = () => {
    if ('Notification' in window && Notification.permission === 'granted') {
      new Notification('TapIn Grace Period Expired!', {
        body: 'You have been outside the event geofence polygon for longer than allowed. Please re-enter or time out.',
        icon: '/pwa-192x192.png'
      });
    }
  };

  const requestNotificationPermission = () => {
    if ('Notification' in window) {
      Notification.requestPermission();
    }
  };

  // 1. Enroll WebAuthn Biometrics (Face ID / Touch ID / Windows Hello)
  const handleEnrollWebAuthn = async () => {
    if (!studentId || !studentInfo) {
      alert('Please enter a valid Student ID first.');
      return;
    }

    setIsEnrollingWebAuthn(true);
    setWebAuthnError(null);
    setWebAuthnSuccess(null);

    try {
      const { startRegistration } = await import('@simplewebauthn/browser');
      const res = await axios.post('/api/auth/webauthn/register-options', {
        student_id: studentId.trim()
      });

      const attResp = await startRegistration({ optionsJSON: res.data });

      const verifyRes = await axios.post('/api/auth/webauthn/register-verify', {
        student_id: studentId.trim(),
        response: attResp
      });

      if (verifyRes.data.success) {
        setHasWebAuthn(true);
        setWebAuthnSuccess('Device platform biometrics registered successfully! You can now check in with 1-tap Face ID / Touch ID.');
        setTimeout(() => setWebAuthnSuccess(null), 6000);
      }
    } catch (err) {
      setWebAuthnError(err.message || 'WebAuthn enrollment was cancelled or failed.');
    } finally {
      setIsEnrollingWebAuthn(false);
    }
  };

  // 2. Request Email OTP (Fallback Path)
  const handleRequestOtp = async () => {
    if (!studentId || !studentInfo) {
      alert('Please enter a valid Student ID first.');
      return;
    }

    setOtpSending(true);
    setOtpError(null);
    try {
      const res = await axios.post('/api/auth/otp/request', {
        student_id: studentId.trim()
      });
      setOtpSent(true);
      setMaskedEmail(res.data.maskedEmail);
      setOtpCooldown(60);
      if (res.data.devCode) {
        setOtpDevCode(res.data.devCode);
      }
    } catch (err) {
      setOtpError(err.response?.data?.error || err.message);
    } finally {
      setOtpSending(false);
    }
  };

  // 3. Verify Email OTP Code
  const handleVerifyOtp = async () => {
    if (!otpInput || otpInput.trim().length !== 6) {
      setOtpError('Please enter a 6-digit numeric OTP code.');
      return null;
    }

    setOtpError(null);
    try {
      const res = await axios.post('/api/auth/otp/verify', {
        student_id: studentId.trim(),
        code: otpInput.trim()
      });
      setVerifiedOtpToken(res.data.token);
      return res.data.token;
    } catch (err) {
      setOtpError(err.response?.data?.error || err.message);
      return null;
    }
  };

  // 4. Biometric Scan helper for attendance submission
  const performBiometricCheckin = async () => {
    const { startAuthentication } = await import('@simplewebauthn/browser');
    const res = await axios.post('/api/auth/webauthn/login-options', {
      student_id: studentId.trim()
    });

    const authResp = await startAuthentication({ optionsJSON: res.data });

    const verifyRes = await axios.post('/api/auth/webauthn/login-verify', {
      student_id: studentId.trim(),
      response: authResp
    });

    return verifyRes.data.token;
  };

  // 1-Click Issue & Enroll Ed25519 Student Keypair
  const handleEnrollKeypair = async () => {
    if (!studentId || !studentInfo) {
      alert('Please enter a valid Student ID first.');
      return;
    }

    setIsEnrollingKey(true);
    try {
      const res = await axios.post(`/api/students/generate-keypair/${encodeURIComponent(studentId.trim())}`);
      const passData = res.data.credentialPass;
      setCredentialPass(passData);
      localStorage.setItem(`tapin_credential_${studentId.trim()}`, JSON.stringify(passData));
      
      setStudentInfo(prev => ({ ...prev, hasKeyEnrolled: true }));
      setKeyEnrollSuccess('Ed25519 Signed Credential Pass enrolled successfully! You can now present this pass or check in with 1 tap.');
      setTimeout(() => setKeyEnrollSuccess(null), 5000);
    } catch (err) {
      alert('Failed to enroll keypair: ' + (err.response?.data?.error || err.message));
    } finally {
      setIsEnrollingKey(false);
    }
  };

  const [copiedToken, setCopiedToken] = useState(false);

  // Download Student Credential Pass JSON
  const handleDownloadPass = () => {
    if (!credentialPass) return;
    const blob = new Blob([JSON.stringify(credentialPass, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `tapin_pass_${studentId.trim()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // Download Student Credential Pass as QR PNG Image
  const handleDownloadQrImage = () => {
    const svg = document.getElementById('tapin-qr-svg');
    if (!svg) return;
    const svgData = new XMLSerializer().serializeToString(svg);
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    const img = new Image();
    img.onload = () => {
      canvas.width = 320;
      canvas.height = 360;
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, 320, 360);
      ctx.drawImage(img, 20, 20, 280, 280);
      ctx.fillStyle = '#0f172a';
      ctx.font = 'bold 12px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(`TAPIN PASS: ${studentId.trim()}`, 160, 325);
      ctx.fillStyle = '#64748b';
      ctx.font = '10px sans-serif';
      ctx.fillText(studentInfo?.name || 'MMSU Verified Student', 160, 345);

      const pngUrl = canvas.toDataURL('image/png');
      const a = document.createElement('a');
      a.href = pngUrl;
      a.download = `tapin_qr_badge_${studentId.trim()}.png`;
      a.click();
    };
    img.src = 'data:image/svg+xml;base64,' + btoa(unescape(encodeURIComponent(svgData)));
  };

  // Copy Raw Cryptographic Token
  const handleCopyToken = () => {
    if (!credentialPass) return;
    navigator.clipboard.writeText(JSON.stringify(credentialPass));
    setCopiedToken(true);
    setTimeout(() => setCopiedToken(false), 3000);
  };

  // Submit Time In / Time Out Attendance
  const [simulatedSpoofScenario, setSimulatedSpoofScenario] = useState('none');

  const handleSubmitAttendance = async () => {
    if (!studentId || !studentInfo) {
      setSubmissionError('Please enter a valid Student ID');
      return;
    }

    if (!coords && simulatedSpoofScenario === 'none') {
      setSubmissionError('Please grant location access before logging attendance.');
      return;
    }

    setSubmitting(true);
    setSubmissionError(null);
    setSubmissionResult(null);

    let submitLat = coords?.lat || (activeEvent ? activeEvent.center_lat : 18.1960);
    let submitLng = coords?.lng || (activeEvent ? activeEvent.center_lng : 120.5927);
    let submitAcc = accuracy || 5;
    let submitMotion = motionData;

    if (simulatedSpoofScenario === 'teleport' && activeEvent) {
      submitLat = activeEvent.center_lat + 0.3; // ~33km away teleport
      submitLng = activeEvent.center_lng + 0.3;
    } else if (simulatedSpoofScenario === 'static_accuracy') {
      submitAcc = 0.1; // unrealistically exact static accuracy
    } else if (simulatedSpoofScenario === 'sensor_mismatch') {
      submitLat = (activeEvent ? activeEvent.center_lat : 18.1960) + 0.05;
      submitMotion = { accelX: 0, accelY: 0, accelZ: 0 };
    }

    try {
      const res = await axios.post('/api/attendance/submit', {
        student_id: studentId.trim(),
        event_id: activeEvent?.id,
        lat: submitLat,
        lng: submitLng,
        accuracy: submitAcc,
        timestamp: new Date().toISOString(),
        motionData: submitMotion,
        auth_method: 'student_id',
        forceAction: forcedAction !== 'auto' ? forcedAction : undefined,
        signature: credentialPass?.signature
      });

      setSubmissionResult(res.data);
      if (activeEvent) {
        fetchStudentAttendanceStatus(activeEvent.id, studentId.trim());
        fetchStudentCheckpointStatus(activeEvent.id, studentId.trim());
      }
    } catch (err) {
      if (err.response?.data) {
        setSubmissionResult(err.response.data);
      } else {
        setSubmissionError(err.message || 'Failed to submit attendance');
      }
      if (activeEvent) {
        fetchStudentAttendanceStatus(activeEvent.id, studentId.trim());
      }
    } finally {
      setSubmitting(false);
    }
  };

  // Submit Checkpoint Task (Photo or Text)
  const handleTaskPhotoChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setTaskPhotoFile(file);
      setTaskSubmitError(null);
      const reader = new FileReader();
      reader.onload = () => setTaskPhotoPreview(reader.result);
      reader.readAsDataURL(file);
    }
  };

  const handleSubmitTask = async () => {
    setTaskSubmitError(null);

    if (!activeTaskAssignment?.assignment?.id) {
      setTaskSubmitError('No active task assignment found for this checkpoint. Please ensure you are inside the checkpoint station zone.');
      return;
    }
    const assignmentId = activeTaskAssignment.assignment.id;
    const taskType = activeTaskAssignment.task.task_type;

    if (taskType === 'photo' && !taskPhotoFile) {
      setTaskSubmitError('Please choose or take a verification photo first before submitting.');
      return;
    }

    if (taskType === 'text' && !taskAnswerText.trim()) {
      setTaskSubmitError('Please enter your response or station code.');
      return;
    }

    setSubmittingTask(true);
    setTaskSubmissionResult(null);

    const formData = new FormData();
    formData.append('student_id', studentId.trim());
    if (taskType === 'photo') {
      formData.append('photo', taskPhotoFile);
    } else {
      formData.append('answer_text', taskAnswerText);
    }
    if (credentialPass?.signature) {
      formData.append('signature', credentialPass.signature);
    }

    try {
      const res = await axios.post(`/api/checkpoints/tasks/${assignmentId}/submit`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      if (res.data && res.data.success) {
        setTaskSubmissionResult(res.data);
        setTaskSubmitError(null);
      } else {
        setTaskSubmissionResult(null);
        setTaskSubmitError(res.data?.error || 'Submission failed — check your connection and try again.');
      }
      if (activeEvent) {
        fetchStudentCheckpointStatus(activeEvent.id, studentId.trim());
        fetchStudentAttendanceStatus(activeEvent.id, studentId.trim());
      }
    } catch (err) {
      setTaskSubmissionResult(null);
      const serverErrMsg = err.response?.data?.error || err.response?.data?.message;
      setTaskSubmitError(serverErrMsg || 'Submission failed — check your connection and try again.');
      if (activeEvent) {
        fetchStudentCheckpointStatus(activeEvent.id, studentId.trim());
      }
    } finally {
      setSubmittingTask(false);
    }
  };

  const formatCountdown = (secs) => {
    if (secs === null || secs === undefined) return '00:00';
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  // Auto-format Student ID as xx-xxxxxx (e.g. 23-140015)
  const handleStudentIdChange = (e) => {
    let input = e.target.value.toUpperCase().replace(/[^0-9-]/g, '');
    
    if (/^\d{3,}/.test(input) && !input.includes('-')) {
      input = `${input.slice(0, 2)}-${input.slice(2, 8)}`;
    }

    if (input.length > 9) {
      input = input.slice(0, 9);
    }

    setStudentId(input);
  };

  const isIdFormatValid = /^\d{2}-\d{6}$/.test(studentId.trim());

  // ---------- Derived UI state ----------
  const totalStations = (activeEvent?.checkpoints || []).length;
  const completedStations = verifiedCheckpointIds.length;
  const hasTimedIn = Boolean(attendanceStatus?.hasTimedIn);
  const hasTimedOut = Boolean(attendanceStatus?.hasTimedOut);
  const isTimeOutAction = forcedAction === 'time_out' || (forcedAction === 'auto' && hasTimedIn && !hasTimedOut);
  const isTimeInAction = forcedAction === 'time_in' || (forcedAction === 'auto' && !hasTimedIn);
  const isTimeOutLocked = isTimeOutAction && totalStations > 0 && completedStations < totalStations;
  const isAllDone = hasTimedIn && hasTimedOut && forcedAction === 'auto';
  const locationReady = Boolean(coords) || (DEMO_MODE && simulatedSpoofScenario !== 'none');
  const canSubmit = !submitting && locationReady && studentInfo && activeEvent && !isTimeOutLocked;

  const accuracyLabel = accuracy == null ? null : accuracy <= 15 ? 'Good' : accuracy <= 40 ? 'Fair' : 'Weak';
  const accuracyTone = accuracy == null ? 'text-gray-600' : accuracy <= 15 ? 'text-emerald-700' : accuracy <= 40 ? 'text-amber-700' : 'text-rose-700';

  const missingSteps = [];
  if (!activeEvent) missingSteps.push('Wait for an event to open');
  if (!studentInfo) missingSteps.push('Enter your Student ID (step 1)');
  if (!locationReady) missingSteps.push('Share your location (step 2)');

  const formatTime = (ts) => new Date(ts).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });

  return (
    <div className="w-full max-w-3xl mx-auto px-3 sm:px-4 py-4 sm:py-6 space-y-4">

      {/* ---------------- Event card ---------------- */}
      {eventLoading ? (
        <section className="bg-white rounded-2xl border border-gray-200 p-5 animate-pulse">
          <div className="h-4 w-28 bg-gray-200 rounded mb-3" />
          <div className="h-6 w-2/3 bg-gray-200 rounded mb-2" />
          <div className="h-4 w-1/2 bg-gray-100 rounded" />
        </section>
      ) : activeEvent ? (
        <section className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
          <div className="p-4 sm:p-5 bg-gradient-to-br from-brand-50 to-white">
            <div className="flex items-start justify-between gap-3">
              <div className="space-y-1.5 min-w-0">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-brand-700 text-white">
                  <span className="w-2 h-2 rounded-full bg-gold-400 animate-pulse" />
                  Happening now
                </span>
                <h1 className="text-xl sm:text-2xl font-extrabold text-gray-900 tracking-tight break-words">{activeEvent.name}</h1>
                {activeEvent.description && <p className="text-sm text-gray-600">{activeEvent.description}</p>}
              </div>
              <button
                type="button"
                onClick={() => fetchActiveEvents(studentInfo?.college)}
                className="p-2.5 rounded-xl bg-white border border-gray-200 text-gray-600 hover:text-gray-900 hover:bg-gray-50 cursor-pointer min-w-[44px] min-h-[44px] flex items-center justify-center shrink-0"
                title="Refresh"
                aria-label="Refresh event"
              >
                <RefreshCw className="w-5 h-5" />
              </button>
            </div>

            {allActiveEvents.length > 1 && (
              <div className="mt-4">
                <label htmlFor="event-select" className="text-sm font-semibold text-gray-800 block mb-1">
                  Choose your event ({allActiveEvents.length} open now)
                </label>
                <select
                  id="event-select"
                  value={activeEvent.id}
                  onChange={(e) => {
                    const evId = parseInt(e.target.value);
                    setSelectedEventId(evId);
                    const selected = allActiveEvents.find(item => item.id === evId);
                    if (selected) setActiveEvent(selected);
                  }}
                  className="w-full px-3 py-3 rounded-xl bg-white border border-gray-300 text-base font-semibold text-gray-900 focus:outline-none focus:border-brand-600 focus:ring-2 focus:ring-brand-600/20 cursor-pointer"
                >
                  {allActiveEvents.map(e => (
                    <option key={e.id} value={e.id}>{e.name}</option>
                  ))}
                </select>
              </div>
            )}
          </div>

          <div className="px-4 sm:px-5 py-3 border-t border-gray-100 flex flex-wrap gap-x-5 gap-y-1.5 text-sm text-gray-700">
            <span className="inline-flex items-center gap-1.5">
              <Clock className="w-4 h-4 text-gold-700" />
              {activeEvent.grace_minutes} min allowance if you step out
            </span>
            {totalStations > 0 && (
              <span className="inline-flex items-center gap-1.5">
                <CheckSquare className="w-4 h-4 text-gold-700" />
                {totalStations} {totalStations === 1 ? 'station' : 'stations'} to visit
              </span>
            )}
          </div>
        </section>
      ) : (
        <section className="bg-white rounded-2xl border border-gray-200 p-6 text-center space-y-2">
          <div className="w-14 h-14 rounded-full bg-gold-100 text-gold-700 mx-auto flex items-center justify-center">
            <Clock className="w-7 h-7" />
          </div>
          <h1 className="text-lg font-bold text-gray-900">No event is open right now</h1>
          <p className="text-sm text-gray-600 max-w-sm mx-auto">
            Attendance opens when your organizer starts the event. Check again in a few minutes.
          </p>
          <button
            type="button"
            onClick={() => fetchActiveEvents(studentInfo?.college)}
            className="mt-2 inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-gray-300 bg-white text-sm font-semibold text-gray-800 hover:bg-gray-50 cursor-pointer"
          >
            <RefreshCw className="w-4 h-4" />
            Check again
          </button>
        </section>
      )}

      {/* ---------------- Step 1: Student ID ---------------- */}
      <StepCard number={1} title="Enter your Student ID" done={Boolean(studentInfo)}>
        <label htmlFor="student-id" className="sr-only">Student ID</label>
        <input
          id="student-id"
          type="text"
          inputMode="numeric"
          autoComplete="off"
          value={studentId}
          onChange={handleStudentIdChange}
          placeholder="e.g. 23-140015"
          maxLength={9}
          className={`w-full px-4 py-3.5 rounded-xl bg-white border-2 text-2xl font-mono font-semibold text-gray-900 placeholder-gray-300 focus:outline-none tracking-widest text-center transition-colors ${
            studentInfo
              ? 'border-emerald-500'
              : studentId && !isIdFormatValid
              ? 'border-amber-400 focus:border-amber-500'
              : 'border-gray-300 focus:border-brand-600'
          }`}
        />

        {studentInfo ? (
          <div className="flex items-start gap-3 p-3 rounded-xl bg-emerald-50 border border-emerald-200">
            <CheckCircle className="w-6 h-6 text-emerald-600 shrink-0" />
            <div className="min-w-0">
              <div className="font-bold text-gray-900">{studentInfo.name}</div>
              <div className="text-sm text-gray-600">
                {studentInfo.course} · Year {studentInfo.year}{studentInfo.section ? ` · Sec ${studentInfo.section}` : ''}
              </div>
              <div className="text-xs text-gray-500">{studentInfo.college}</div>
            </div>
            {credentialPass && (
              <button
                type="button"
                onClick={() => setShowQrModal(true)}
                className="ml-auto shrink-0 inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-brand-800 bg-white border border-brand-200 hover:bg-brand-50 cursor-pointer"
              >
                <QrCode className="w-4 h-4" />
                My pass
              </button>
            )}
          </div>
        ) : studentError && isIdFormatValid ? (
          <div className="flex items-start gap-2 p-3 rounded-xl bg-rose-50 border border-rose-200 text-sm text-rose-800">
            <AlertCircle className="w-5 h-5 shrink-0" />
            <span>We couldn't find this ID. Check the number on your MMSU ID and try again.</span>
          </div>
        ) : (
          <p className="text-sm text-gray-500">Type the 8 digits on your MMSU ID. The dash is added for you.</p>
        )}

        {DEMO_MODE && (
          <div className="flex flex-wrap items-center gap-1.5 pt-1">
            <span className="text-xs text-gray-500 font-medium">Demo IDs:</span>
            {[
              { id: '23-140015', name: 'Permison' },
              { id: '23-140016', name: 'Bagasani' },
              { id: '23-140017', name: 'Bonifacio' },
              { id: '23-140018', name: 'Udani' }
            ].map(author => (
              <button
                key={author.id}
                type="button"
                onClick={() => setStudentId(author.id)}
                className={`px-2 py-1 rounded-md text-xs font-mono cursor-pointer ${
                  studentId === author.id ? 'bg-brand-700 text-white' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
              >
                {author.name}
              </button>
            ))}
          </div>
        )}
      </StepCard>

      {/* ---------------- Step 2: Location ---------------- */}
      <StepCard number={2} title="Share your location" done={Boolean(coords) && inRange}>
        {!coords ? (
          <div className="space-y-3">
            {locationPermission === 'denied' ? (
              <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-sm text-rose-900 space-y-1.5">
                <div className="font-bold flex items-center gap-2">
                  <AlertCircle className="w-5 h-5 text-rose-600" />
                  {locationErrorCode === 1 ? 'Location is blocked' : "We couldn't get your location"}
                </div>
                {locationErrorCode === 1 ? (
                  <p>Tap the lock icon beside the web address → <strong>Location</strong> → <strong>Allow</strong>. Then tap the button below again.</p>
                ) : (
                  <p>Make sure Location / GPS is turned on in your phone settings, then try again. Going outside or near a window helps.</p>
                )}
              </div>
            ) : (
              <p className="text-sm text-gray-600">
                We use your location only to check that you are at the event.
              </p>
            )}
            <button
              type="button"
              onClick={requestLocation}
              disabled={locationPermission === 'requesting'}
              className="w-full min-h-[52px] py-3 px-4 rounded-xl font-bold text-base bg-brand-700 hover:bg-brand-800 text-white shadow-sm flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-60"
            >
              {locationPermission === 'requesting' ? (
                <>
                  <RefreshCw className="w-5 h-5 animate-spin" />
                  <span>Finding you…</span>
                </>
              ) : (
                <>
                  <MapPin className="w-5 h-5" />
                  <span>{locationPermission === 'denied' ? 'Try again' : 'Share my location'}</span>
                </>
              )}
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            {activeEvent && (
              inRange ? (
                <div className="flex items-center gap-3 p-3.5 rounded-xl bg-emerald-50 border border-emerald-200">
                  <CheckCircle className="w-7 h-7 text-emerald-600 shrink-0" />
                  <div>
                    <div className="font-bold text-emerald-900">You're inside the event area</div>
                    <div className="text-sm text-emerald-800">Great, you can record your attendance.</div>
                  </div>
                </div>
              ) : (
                <div className="flex items-center gap-3 p-3.5 rounded-xl bg-amber-50 border border-amber-200">
                  <Navigation className="w-7 h-7 text-amber-600 shrink-0" />
                  <div>
                    <div className="font-bold text-amber-900">You're outside the event area</div>
                    <div className="text-sm text-amber-800">
                      {distanceMeters !== null && distanceMeters > 15 ? <>About <strong>{distanceMeters} m</strong> from the venue center. </> : null}
                      Walk toward the highlighted area on the map.
                    </div>
                  </div>
                </div>
              )
            )}
            <div className="flex items-center justify-between text-xs text-gray-600 px-1">
              <span className="inline-flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                Location on
              </span>
              {accuracy != null && (
                <span>
                  GPS signal: <strong className={accuracyTone}>{accuracyLabel}</strong> (±{Math.round(accuracy)} m)
                </span>
              )}
            </div>
          </div>
        )}

        {activeEvent && (
          <div className="rounded-xl overflow-hidden border border-gray-200">
            <LiveGeofenceMap
              event={activeEvent}
              studentCoords={coords}
              studentAccuracy={accuracy}
              inRange={inRange}
              activeCheckpoint={checkpointProximity?.matchedCheckpoint}
              height="260px"
              showCorners={false}
            />
          </div>
        )}
        {activeEvent && (
          <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-gray-600 px-1">
            <span className="inline-flex items-center gap-1.5"><span className="w-3 h-3 rounded-sm bg-brand-500/30 border-2 border-gold-500" />Event area</span>
            <span className="inline-flex items-center gap-1.5"><span className="w-3 h-3 rounded-full bg-gold-500 border border-white shadow" />Venue center</span>
            <span className="inline-flex items-center gap-1.5"><span className={`w-3 h-3 rounded-full border border-white shadow ${coords && !inRange ? 'bg-amber-500' : 'bg-emerald-500'}`} />You</span>
            {totalStations > 0 && <span className="inline-flex items-center gap-1.5"><span className="w-3 h-3 rounded-full bg-cyan-500 border border-white shadow" />Stations</span>}
          </div>
        )}

        {isGraceActive && hasTimedIn && !hasTimedOut && (
          <div role="alert" className="p-4 rounded-xl bg-amber-50 border-2 border-amber-300 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <Clock className="w-7 h-7 text-amber-600 shrink-0" />
              <div>
                <div className="font-bold text-amber-900">You left the event area</div>
                <div className="text-sm text-amber-800">Come back before the timer ends.</div>
              </div>
            </div>
            <div className="text-2xl font-mono font-bold text-amber-900 bg-white px-3 py-1.5 rounded-lg border border-amber-300 shrink-0">
              {formatCountdown(graceSecondsLeft)}
            </div>
          </div>
        )}
        {graceExpired && !inRange && hasTimedIn && !hasTimedOut && (
          <div role="alert" className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-sm text-rose-900 flex items-start gap-2">
            <AlertTriangle className="w-5 h-5 text-rose-600 shrink-0" />
            <span>Your allowance time ran out. Go back to the event area and tell your organizer if you need help.</span>
          </div>
        )}
      </StepCard>

      {/* ---------------- Stations (only after Time In) ---------------- */}
      {activeEvent && totalStations > 0 && hasTimedIn && (
        <section className="bg-white rounded-2xl border border-gray-200 shadow-sm p-4 sm:p-5 space-y-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold text-gray-900">Visit the stations</h2>
              <p className="text-sm text-gray-600">Walk to each station on the map. A task appears when you arrive.</p>
            </div>
            <span className={`shrink-0 px-3 py-1.5 rounded-full text-sm font-bold ${
              completedStations >= totalStations ? 'bg-emerald-100 text-emerald-800' : 'bg-gold-100 text-gold-800'
            }`}>
              {completedStations}/{totalStations} done
            </span>
          </div>

          <div className="h-2 rounded-full bg-gray-100 overflow-hidden">
            <div
              className="h-full bg-brand-600 rounded-full transition-all"
              style={{ width: `${Math.min(100, (completedStations / totalStations) * 100)}%` }}
            />
          </div>

          <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {(activeEvent.checkpoints || []).map((cp, idx) => {
              const isVerified = verifiedCheckpointIds.includes(cp.id);
              const isPending = pendingCheckpointIds.includes(cp.id);
              const isRejected = rejectedCheckpointIds.includes(cp.id);
              const isMatched = checkpointProximity?.matchedCheckpoint?.id === cp.id;
              const tone = isVerified
                ? 'bg-emerald-50 border-emerald-200'
                : isPending
                ? 'bg-amber-50 border-amber-200'
                : isRejected
                ? 'bg-rose-50 border-rose-200'
                : isMatched
                ? 'bg-cyan-50 border-cyan-400 ring-2 ring-cyan-300'
                : 'bg-gray-50 border-gray-200';
              const statusText = isVerified
                ? 'Done'
                : isPending
                ? 'Waiting for approval'
                : isRejected
                ? 'Not accepted, please redo'
                : isMatched
                ? "You're here, do the task below"
                : 'Not visited yet';
              return (
                <li key={cp.id} className={`p-3.5 rounded-xl border flex items-center gap-3 ${tone}`}>
                  <span className={`w-9 h-9 rounded-full flex items-center justify-center font-bold text-sm shrink-0 ${
                    isVerified ? 'bg-emerald-600 text-white' : isMatched ? 'bg-cyan-600 text-white' : 'bg-white border border-gray-300 text-gray-700'
                  }`}>
                    {isVerified ? <Check className="w-5 h-5" /> : (cp.checkpoint_order || idx + 1)}
                  </span>
                  <div className="min-w-0">
                    <div className="font-semibold text-gray-900 truncate">{cp.name}</div>
                    <div className="text-xs text-gray-600 flex items-center gap-1">
                      {isPending && <Clock className="w-3.5 h-3.5 text-amber-600" />}
                      {isRejected && <XCircle className="w-3.5 h-3.5 text-rose-600" />}
                      {statusText}
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>

          {/* Active task when inside a station */}
          {activeTaskAssignment && activeTaskAssignment.task && (
            <div className="p-4 rounded-2xl bg-cyan-50 border-2 border-cyan-300 space-y-3">
              <div>
                <span className="text-xs font-bold uppercase tracking-wide text-cyan-800">Your task</span>
                <h3 className="text-lg font-bold text-gray-900">{activeTaskAssignment.task.title}</h3>
                {activeTaskAssignment.task.description && (
                  <p className="text-sm text-gray-700">{activeTaskAssignment.task.description}</p>
                )}
                {DEMO_MODE && (
                  <span className="inline-block mt-1 text-[10px] font-mono text-gray-500 bg-white px-2 py-0.5 rounded border border-gray-200">
                    {activeTaskAssignment.algorithmDetails?.mode || 'COLLISION-FREE'}
                  </span>
                )}
              </div>

              {activeTaskAssignment.task.instructions && (
                <div className="p-3 rounded-xl bg-white border border-cyan-200 text-sm text-gray-800">
                  <strong>How: </strong>{activeTaskAssignment.task.instructions}
                </div>
              )}

              {pendingCheckpointIds.includes(activeTaskAssignment.checkpoint?.id || activeTaskAssignment.assignment?.checkpoint_id) && (
                <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-sm text-amber-900 flex items-start gap-2">
                  <Clock className="w-5 h-5 text-amber-600 shrink-0" />
                  <span><strong>Sent!</strong> An organizer is checking your answer. This station will be marked done once approved.</span>
                </div>
              )}

              {rejectedCheckpointIds.includes(activeTaskAssignment.checkpoint?.id || activeTaskAssignment.assignment?.checkpoint_id) && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-sm text-rose-900 flex items-start gap-2">
                  <XCircle className="w-5 h-5 text-rose-600 shrink-0" />
                  <span><strong>Not accepted.</strong> Please take a clearer photo or check your answer, then send it again.</span>
                </div>
              )}

              {activeTaskAssignment.task.task_type === 'photo' ? (
                <div className="space-y-2">
                  <label className="w-full min-h-[52px] py-3 px-4 rounded-xl font-semibold text-base bg-white border-2 border-dashed border-cyan-400 text-cyan-900 hover:bg-cyan-50 flex items-center justify-center gap-2 cursor-pointer">
                    <Camera className="w-5 h-5" />
                    <span>{taskPhotoFile ? 'Change photo' : 'Take or choose a photo'}</span>
                    <input type="file" accept="image/*" onChange={handleTaskPhotoChange} className="sr-only" />
                  </label>
                  {taskPhotoPreview && (
                    <div className="rounded-xl overflow-hidden border border-cyan-200 bg-white flex items-center justify-center">
                      <img src={taskPhotoPreview} alt="Your photo" className="max-h-56 object-contain" />
                    </div>
                  )}
                </div>
              ) : (
                <div className="space-y-1">
                  <label htmlFor="task-answer" className="text-sm font-semibold text-gray-800">Your answer</label>
                  <input
                    id="task-answer"
                    type="text"
                    value={taskAnswerText}
                    onChange={(e) => setTaskAnswerText(e.target.value)}
                    placeholder="Type your answer"
                    className="w-full px-4 py-3 rounded-xl bg-white border border-gray-300 text-base text-gray-900 focus:outline-none focus:border-cyan-600 focus:ring-2 focus:ring-cyan-600/20"
                  />
                </div>
              )}

              {taskSubmitError && (
                <div role="alert" className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-sm text-rose-900 flex items-start gap-2">
                  <AlertCircle className="w-5 h-5 text-rose-600 shrink-0" />
                  <span>{taskSubmitError}</span>
                </div>
              )}

              <button
                type="button"
                onClick={handleSubmitTask}
                disabled={submittingTask || (activeTaskAssignment.task.task_type === 'photo' && !taskPhotoFile)}
                className="w-full min-h-[52px] py-3 px-4 rounded-xl font-bold text-base bg-cyan-700 hover:bg-cyan-800 text-white flex items-center justify-center gap-2 transition-colors disabled:opacity-50 cursor-pointer"
              >
                {submittingTask ? (
                  <>
                    <RefreshCw className="w-5 h-5 animate-spin" />
                    <span>Sending…</span>
                  </>
                ) : (
                  <>
                    <UploadCloud className="w-5 h-5" />
                    <span>Send task</span>
                  </>
                )}
              </button>

              {taskSubmissionResult && taskSubmissionResult.success && (
                <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-sm text-amber-900 space-y-1.5">
                  <div className="font-semibold flex items-center gap-2">
                    <Clock className="w-5 h-5 text-amber-600 shrink-0" />
                    <span>{taskSubmissionResult.message}</span>
                  </div>
                  {DEMO_MODE && taskSubmissionResult.photoAnalysis && (
                    <div className="pt-1.5 border-t border-amber-200 text-xs grid grid-cols-2 gap-1.5 text-gray-700">
                      <div>EXIF GPS: <strong>{taskSubmissionResult.photoAnalysis.metadata?.gpsExtracted ? 'Present' : 'Not found'}</strong></div>
                      <div>Duplicate: <strong className={taskSubmissionResult.photoAnalysis.duplicateDetection?.isDuplicate ? 'text-rose-700' : 'text-emerald-700'}>{taskSubmissionResult.photoAnalysis.duplicateDetection?.similarityPercentage || '0%'}</strong></div>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </section>
      )}

      {/* ---------------- Step 3: Time In / Time Out ---------------- */}
      <StepCard number={3} title={hasTimedIn && !hasTimedOut ? 'Time Out when you leave' : 'Record your attendance'} done={isAllDone}>
        {studentInfo && attendanceStatus && (
          <div className="grid grid-cols-2 gap-2.5">
            <div className={`p-3 rounded-xl border ${hasTimedIn ? 'bg-emerald-50 border-emerald-200' : 'bg-gray-50 border-gray-200'}`}>
              <div className="text-xs font-semibold text-gray-600 uppercase tracking-wide">Time In</div>
              <div className={`text-lg font-bold ${hasTimedIn ? 'text-emerald-800' : 'text-gray-400'}`}>
                {hasTimedIn && attendanceStatus.timeInRecord ? formatTime(attendanceStatus.timeInRecord.timestamp) : 'Not yet'}
              </div>
            </div>
            <div className={`p-3 rounded-xl border ${hasTimedOut ? 'bg-emerald-50 border-emerald-200' : 'bg-gray-50 border-gray-200'}`}>
              <div className="text-xs font-semibold text-gray-600 uppercase tracking-wide">Time Out</div>
              <div className={`text-lg font-bold ${hasTimedOut ? 'text-emerald-800' : 'text-gray-400'}`}>
                {hasTimedOut && attendanceStatus.timeOutRecord ? formatTime(attendanceStatus.timeOutRecord.timestamp) : 'Not yet'}
              </div>
            </div>
          </div>
        )}

        {isAllDone ? (
          <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-center space-y-1">
            <CheckCircle className="w-10 h-10 text-emerald-600 mx-auto" />
            <div className="text-lg font-bold text-emerald-900">You're all set!</div>
            <div className="text-sm text-emerald-800">Your attendance for this event is complete. You can close this page.</div>
          </div>
        ) : (
          <>
            {!hasTimedIn && totalStations > 0 && studentInfo && (
              <p className="text-sm text-gray-600 flex items-start gap-2">
                <CheckSquare className="w-5 h-5 text-gold-700 shrink-0" />
                <span>After you Time In, you'll visit {totalStations} {totalStations === 1 ? 'station' : 'stations'} before you can Time Out.</span>
              </p>
            )}

            {isTimeOutLocked && (
              <div className="p-3.5 rounded-xl bg-gold-50 border border-gold-200 text-sm text-gray-800 flex items-start gap-2.5">
                <Lock className="w-5 h-5 text-gold-700 shrink-0" />
                <span>
                  <strong className="text-gray-900">Finish the stations first.</strong> You've completed {completedStations} of {totalStations}.
                  Time Out unlocks when all are approved.
                </span>
              </div>
            )}

            {coords && activeEvent && !inRange && !isTimeOutLocked && studentInfo && (
              <p className="text-sm text-amber-800 flex items-start gap-2">
                <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0" />
                <span>You're outside the event area. Move closer first, or your attendance may be flagged.</span>
              </p>
            )}

            {missingSteps.length > 0 && (
              <ul className="text-sm text-gray-700 space-y-1">
                {missingSteps.map((m) => (
                  <li key={m} className="flex items-center gap-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-gray-400" />
                    {m}
                  </li>
                ))}
              </ul>
            )}

            <button
              type="button"
              onClick={handleSubmitAttendance}
              disabled={!canSubmit}
              className={`w-full min-h-[60px] py-4 px-6 rounded-2xl font-extrabold text-lg flex items-center justify-center gap-2.5 transition-colors cursor-pointer disabled:cursor-not-allowed ${
                !canSubmit
                  ? 'bg-gray-200 text-gray-500'
                  : isTimeOutAction
                  ? 'bg-gold-500 hover:bg-gold-400 text-gray-900 shadow-md'
                  : 'bg-brand-700 hover:bg-brand-800 text-white shadow-md'
              }`}
            >
              {submitting ? (
                <>
                  <RefreshCw className="w-6 h-6 animate-spin" />
                  <span>Recording…</span>
                </>
              ) : isTimeOutLocked ? (
                <>
                  <Lock className="w-6 h-6" />
                  <span>Time Out (locked)</span>
                </>
              ) : isTimeInAction ? (
                <>
                  <LogIn className="w-6 h-6" />
                  <span>Time In</span>
                </>
              ) : isTimeOutAction ? (
                <>
                  <LogOut className="w-6 h-6" />
                  <span>Time Out</span>
                </>
              ) : (
                <>
                  <RefreshCw className="w-6 h-6" />
                  <span>Update attendance</span>
                </>
              )}
            </button>
          </>
        )}

        {submissionError && (
          <div role="alert" className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-sm text-rose-900 flex items-start gap-2">
            <AlertCircle className="w-5 h-5 text-rose-600 shrink-0" />
            <span>{submissionError}</span>
          </div>
        )}

        {submissionResult && (
          <div role="status" className={`p-4 rounded-xl border text-sm space-y-2 ${
            submissionResult.success
              ? submissionResult.status === 'borderline'
                ? 'bg-amber-50 border-amber-200 text-amber-900'
                : 'bg-emerald-50 border-emerald-200 text-emerald-900'
              : 'bg-rose-50 border-rose-200 text-rose-900'
          }`}>
            <div className="flex items-start gap-2 font-semibold">
              {submissionResult.success ? (
                <CheckCircle className={`w-5 h-5 shrink-0 ${submissionResult.status === 'borderline' ? 'text-amber-600' : 'text-emerald-600'}`} />
              ) : (
                <ShieldAlert className="w-5 h-5 text-rose-600 shrink-0" />
              )}
              <span>{submissionResult.message || submissionResult.error}</span>
            </div>
            {!submissionResult.success && (
              <p className="text-xs">If you think this is a mistake, show this message to your event organizer.</p>
            )}

            {DEMO_MODE && submissionResult.authVerification && (
              <div className="pt-1.5 border-t border-black/10 text-xs text-gray-700">
                Identity auth: <strong>{submissionResult.authVerification.modeDescription}</strong>
              </div>
            )}
            {DEMO_MODE && submissionResult.spoofDetection && (
              <div className="pt-1 border-t border-black/10 text-xs grid grid-cols-2 gap-2 text-gray-700">
                <div>Trust score: <strong>{submissionResult.spoofDetection.trustScore}/100</strong></div>
                <div>Spoof flagged: <strong className={submissionResult.spoofDetection.isSpoofed ? 'text-rose-700' : 'text-emerald-700'}>{submissionResult.spoofDetection.isSpoofed ? 'YES' : 'NO'}</strong></div>
              </div>
            )}
          </div>
        )}
      </StepCard>

      {/* ---------------- Demo / research tools (hidden for real users) ---------------- */}
      {DEMO_MODE && (
        <details className="bg-white rounded-2xl border border-dashed border-gold-400 p-4 text-sm">
          <summary className="font-bold text-gray-900 cursor-pointer flex items-center gap-2">
            <Zap className="w-4 h-4 text-gold-700" />
            Research &amp; demo tools
            <span className="text-xs font-normal text-gray-500">(hidden in UAT / production)</span>
          </summary>
          <div className="mt-3 space-y-3">
            <div className="space-y-1">
              <label className="text-xs font-bold text-gray-600 uppercase tracking-wide block">Attendance action</label>
              <div className="grid grid-cols-3 gap-1.5 p-1 rounded-xl bg-gray-100 text-xs font-semibold">
                {[
                  { id: 'auto', label: 'Auto' },
                  { id: 'time_in', label: 'Force Time In' },
                  { id: 'time_out', label: 'Force Time Out' }
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setForcedAction(opt.id)}
                    className={`py-2 px-2 rounded-lg cursor-pointer ${forcedAction === opt.id ? 'bg-brand-700 text-white' : 'text-gray-700 hover:bg-white'}`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
            <div className="space-y-1">
              <label htmlFor="spoof-scenario" className="text-xs font-bold text-gray-600 uppercase tracking-wide block">GPS spoof simulator</label>
              <select
                id="spoof-scenario"
                value={simulatedSpoofScenario}
                onChange={(e) => setSimulatedSpoofScenario(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl bg-white border border-gray-300 text-gray-900 text-sm focus:outline-none focus:border-brand-600 cursor-pointer"
              >
                <option value="none">Normal (real device GPS)</option>
                <option value="teleport">Fake GPS teleport (33 km jump)</option>
                <option value="static_accuracy">Synthetic static accuracy (0.1 m)</option>
                <option value="sensor_mismatch">Sensor/motion mismatch</option>
              </select>
            </div>
          </div>
        </details>
      )}

      {/* ---------------- QR pass modal ---------------- */}
      {showQrModal && credentialPass && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-end sm:items-center justify-center sm:p-4" onClick={() => setShowQrModal(false)}>
          <div className="bg-white w-full sm:max-w-sm rounded-t-3xl sm:rounded-2xl p-6 space-y-4 text-center relative shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <button
              type="button"
              onClick={() => setShowQrModal(false)}
              className="absolute top-3 right-3 text-gray-500 hover:text-gray-900 p-2 rounded-lg hover:bg-gray-100 cursor-pointer"
              aria-label="Close"
            >
              <X className="w-5 h-5" />
            </button>

            <div>
              <h3 className="text-lg font-bold text-gray-900">My attendance pass</h3>
              <p className="text-sm text-gray-600">{studentInfo?.name} · {studentId}</p>
            </div>

            <div className="p-4 bg-white rounded-2xl mx-auto w-56 flex flex-col items-center border-2 border-brand-700">
              <QRCodeSVG
                id="tapin-qr-svg"
                value={JSON.stringify(credentialPass)}
                size={180}
                level="M"
                includeMargin={true}
              />
              <div className="mt-1 text-xs font-mono font-bold text-gray-900">{studentId}</div>
            </div>

            <p className="text-sm text-gray-600">Show this QR code to an organizer if they ask for it.</p>

            <button
              type="button"
              onClick={handleDownloadQrImage}
              className="w-full py-3 px-4 rounded-xl bg-brand-700 hover:bg-brand-800 text-white font-bold text-sm flex items-center justify-center gap-2 cursor-pointer"
            >
              <Download className="w-4 h-4" />
              <span>Save as image</span>
            </button>

            {DEMO_MODE && (
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={handleDownloadPass}
                  className="py-2 px-3 rounded-xl bg-white hover:bg-gray-50 text-gray-700 border border-gray-300 font-semibold text-xs flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <FileCode className="w-3.5 h-3.5" />
                  <span>Pass JSON</span>
                </button>
                <button
                  type="button"
                  onClick={handleCopyToken}
                  className="py-2 px-3 rounded-xl bg-white hover:bg-gray-50 text-gray-700 border border-gray-300 font-semibold text-xs flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  {copiedToken ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedToken ? 'Copied!' : 'Copy token'}</span>
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function StepCard({ number, title, done, children }) {
  return (
    <section className="bg-white rounded-2xl border border-gray-200 shadow-sm p-4 sm:p-5 space-y-3.5">
      <div className="flex items-center gap-3">
        <span
          className={`w-9 h-9 rounded-full flex items-center justify-center font-extrabold shrink-0 ${
            done ? 'bg-emerald-600 text-white' : 'bg-brand-700 text-white'
          }`}
          aria-hidden="true"
        >
          {done ? <Check className="w-5 h-5" /> : number}
        </span>
        <h2 className="text-lg font-bold text-gray-900">
          <span className="sr-only">Step {number}: </span>{title}
        </h2>
      </div>
      {children}
    </section>
  );
}
