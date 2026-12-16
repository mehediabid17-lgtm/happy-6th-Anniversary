import React, { useState, useEffect, useRef } from 'react';
import { 
  Heart, 
  Sparkles, 
  Music, 
  Volume2, 
  VolumeX, 
  Award, 
  PartyPopper,
  Download,
  Mail,
  Lock,
  Share2,
  X
} from 'lucide-react';

interface QuizQuestion {
  id: number;
  question: string;
  options: string[];
  correct: number;
  explanation: string;
}

interface LoveEnvelope {
  id: number;
  title: string;
  message: string;
  opened: boolean;
}

interface YTPlayerInstance {
  playVideo: () => void;
  pauseVideo: () => void;
  unMute: () => void;
  mute: () => void;
  setVolume: (volume: number) => void;
  seekTo: (seconds: number, allowSeekAhead?: boolean) => void;
  getCurrentTime?: () => number;
  getPlayerState?: () => number;
}

declare global {
  interface Window {
    YT?: {
      Player?: new (
        elementId: string | HTMLElement,
        options: {
          events?: {
            onReady?: (event: { target: YTPlayerInstance }) => void;
            onStateChange?: (event: { data: number; target: YTPlayerInstance }) => void;
          };
        }
      ) => YTPlayerInstance;
    };
    onYouTubeIframeAPIReady?: () => void;
  }
}

export default function App() {
  const [entryCountdown, setEntryCountdown] = useState<number>(10);
  const [isLoggedIn, setIsLoggedIn] = useState<boolean>(false);
  const [isPlayingMusic, setIsPlayingMusic] = useState<boolean>(false);
  const [showMiniPlayer, setShowMiniPlayer] = useState<boolean>(false);
  const musicIframeRef = useRef<HTMLIFrameElement>(null);
  const ytPlayerRef = useRef<YTPlayerInstance | null>(null);
  const playerReadyRef = useRef<boolean>(false);
  const hasStartedAt0101Ref = useRef<boolean>(false);
  const entryCountdownRef = useRef<number>(10);
  const musicActuallyPlayingRef = useRef<boolean>(false);
  const playerStateRef = useRef<number>(-1);
  const lastPlayAttemptRef = useRef<number>(0);
  const countdownMusicTriggeredRef = useRef<boolean>(false);
  const userPausedMusicRef = useRef<boolean>(false);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const candleTimerRef = useRef<number | null>(null);
  const [floatingHearts, setFloatingHearts] = useState<{ id: number; x: number; y: number; size: number }[]>([]);

  // Post-login celebratory animation overlay state (with candle blowing + 40-sec celebration)
  const [showAnniversaryPopup, setShowAnniversaryPopup] = useState<boolean>(false);
  const [isBlowingCandle, setIsBlowingCandle] = useState<boolean>(false);
  const [popupCandleBlown, setPopupCandleBlown] = useState<boolean>(false);
  const [celebrationSecondsLeft, setCelebrationSecondsLeft] = useState<number>(40);
  const [celebrationEmojis, setCelebrationEmojis] = useState<{ id: number; emoji: string; left: number; size: number }[]>([]);

  // Quiz states ("Claim Your Love Certificate")
  const [currentQuizIndex, setCurrentQuizIndex] = useState<number>(0);
  const [selectedQuizAnswer, setSelectedQuizAnswer] = useState<number | null>(null);
  const [quizScore, setQuizScore] = useState<number>(0);
  const [quizCompleted, setQuizCompleted] = useState<boolean>(false);
  const [showCongratsPopup, setShowCongratsPopup] = useState<boolean>(false);
  const [certificateUnlocked, setCertificateUnlocked] = useState<boolean>(false);

  // Secret Love Envelopes state
  const [envelopes, setEnvelopes] = useState<LoveEnvelope[]>([
    { id: 1, title: "Open When You Smile 😊", message: "Era, your smile lights up my entire dark world. Never stop smiling, my love!", opened: false },
    { id: 2, title: "Open When You Miss Me 💭", message: "Even when we are apart, my heart is right beside you, whispering how much I adore you.", opened: false },
    { id: 3, title: "Open On Our Anniversary 🥂", message: "Happy 6th Anniversary (18/12/2026)! You are my greatest blessing and my forever soulmate, Era.", opened: false },
  ]);
  const [activeEnvelope, setActiveEnvelope] = useState<LoveEnvelope | null>(null);

  // Certificate reference for image download & mobile preview/share modal
  const certificateRef = useRef<HTMLDivElement>(null);
  const [isDownloading, setIsDownloading] = useState<boolean>(false);
  const [certificatePreview, setCertificatePreview] = useState<{ url: string; file: File } | null>(null);

  const quizQuestions: QuizQuestion[] = [
    {
      id: 1,
      question: "What is our special anniversary date?",
      options: ["18/12/2026", "25/12/2026", "14/02/2026", "01/01/2026"],
      correct: 0,
      explanation: "Yes! December 18, 2026 (18/12/2026) marks our glorious 6th anniversary!"
    },
    {
      id: 2,
      question: "How many wonderful years are we celebrating together?",
      options: ["4 Years", "5 Years", "6 Years", "10 Years"],
      correct: 2,
      explanation: "6 incredible years of love, laughter, and unbreakable togetherness!"
    },
    {
      id: 3,
      question: "Who loves whom more in this relationship?",
      options: ["Abid loves Era", "Era loves Abid", "Equally infinite love", "The universe loves us both"],
      correct: 2,
      explanation: "Our love is infinite, mutual, and destined for eternity!"
    },
  ];

  const autoCelebrationMessages = [
    { emoji: "🕯️✨", text: "Your wish has been sent to the stars, my dearest Era..." },
    { emoji: "❤️🌹", text: "Six years ago, my life found its sweetest rhythm in you." },
    { emoji: "🥰💞", text: "Every single smile of yours is still my favorite view in the world." },
    { emoji: "🌙💫", text: "স্বপ্নে আমার তোমার ছবি চুপটি করে আসে..." },
    { emoji: "💐💖", text: "Thank you for standing beside me through every season of life." },
    { emoji: "🥂🎉", text: "Cheers to 6 unforgettable years of laughter, love, and dreams!" },
    { emoji: "💍❤️", text: "If I had to live my life all over again, I would still choose you every time." },
    { emoji: "🌸✨", text: "You are my peace, my strength, and my forever home, Era." },
    { emoji: "💞🎶", text: "Happy 6th Anniversary (18/12/2026) to the queen of my heart!" },
    { emoji: "👑💖", text: "Forever yours with infinite love — Abid ❤️" }
  ];

  const triggerHeartBurst = (e?: React.MouseEvent) => {
    const vw = typeof window !== 'undefined' ? window.innerWidth : 800;
    const vh = typeof window !== 'undefined' ? window.innerHeight : 600;
    const baseX = e ? e.clientX : vw / 2 + (Math.random() * 160 - 80);
    const baseY = e ? e.clientY : vh / 2 + (Math.random() * 160 - 80);
    const batchBase = Date.now() + Math.random();

    const newHearts = Array.from({ length: 8 }).map((_, i) => ({
      id: batchBase + i + Math.random(),
      x: Math.min(Math.max(baseX + (Math.random() * 120 - 60), 20), Math.max(20, vw - 48)),
      y: Math.min(Math.max(baseY + (Math.random() * 80 - 40), 20), Math.max(20, vh - 48)),
      size: Math.floor(Math.random() * 24) + 18,
    }));

    const batchIds = new Set(newHearts.map(h => h.id));
    setFloatingHearts(prev => [...prev.slice(-24), ...newHearts]);
    window.setTimeout(() => {
      setFloatingHearts(prev => prev.filter(h => !batchIds.has(h.id)));
    }, 2700);
  };

  const sendYouTubeCommand = (
    func: 'playVideo' | 'pauseVideo' | 'unMute' | 'mute' | 'setVolume' | 'seekTo',
    args: unknown[] = []
  ) => {
    if (musicIframeRef.current?.contentWindow) {
      musicIframeRef.current.contentWindow.postMessage(
        JSON.stringify({ event: 'command', func, args }),
        '*'
      );
    }
  };

  const registerYouTubeListener = () => {
    if (musicIframeRef.current?.contentWindow) {
      musicIframeRef.current.contentWindow.postMessage(
        JSON.stringify({ event: 'listening', id: 1, channel: 'widget' }),
        '*'
      );
    }
  };

  const startMusicFrom0101 = (forceSeek = false, bypassDebounce = false) => {
    userPausedMusicRef.current = false;

    // Never interrupt an active playing or buffering stream unless explicitly requested
    if (!bypassDebounce && (playerStateRef.current === 1 || playerStateRef.current === 3)) {
      return;
    }

    const now = Date.now();
    if (!bypassDebounce && now - lastPlayAttemptRef.current < 800) {
      return;
    }
    lastPlayAttemptRef.current = now;

    const player = ytPlayerRef.current;

    if (player && playerReadyRef.current) {
      try {
        player.unMute();
        player.setVolume(100);
        // Play first inside user gesture so mobile iOS/Android keeps gesture activation intact
        player.playVideo();
        if (forceSeek && playerStateRef.current === 1) {
          const currentTime = typeof player.getCurrentTime === 'function' ? player.getCurrentTime() : 61;
          if (!hasStartedAt0101Ref.current && currentTime < 59) {
            player.seekTo(61, true);
          }
        }
        setIsPlayingMusic(true);
        return;
      } catch {
        // Fallback to postMessage below
      }
    }

    sendYouTubeCommand('unMute');
    sendYouTubeCommand('setVolume', [100]);
    sendYouTubeCommand('playVideo');
    if (forceSeek) {
      sendYouTubeCommand('seekTo', [61, true]);
    }
    setIsPlayingMusic(true);
  };

  const toggleMusic = () => {
    const player = ytPlayerRef.current;
    if (isPlayingMusic && musicActuallyPlayingRef.current) {
      userPausedMusicRef.current = true;
      if (player && playerReadyRef.current) {
        try {
          player.pauseVideo();
        } catch {
          sendYouTubeCommand('pauseVideo');
        }
      } else {
        sendYouTubeCommand('pauseVideo');
      }
      setIsPlayingMusic(false);
    } else {
      userPausedMusicRef.current = false;
      lastPlayAttemptRef.current = 0;
      if (player && playerReadyRef.current) {
        try {
          player.unMute();
          player.setVolume(100);
          if (!hasStartedAt0101Ref.current) {
            const current = typeof player.getCurrentTime === 'function' ? player.getCurrentTime() : 61;
            if (current < 59) {
              player.seekTo(61, true);
            }
          }
          player.playVideo();
        } catch {
          sendYouTubeCommand('unMute');
          sendYouTubeCommand('setVolume', [100]);
          sendYouTubeCommand('playVideo');
        }
      } else {
        sendYouTubeCommand('unMute');
        sendYouTubeCommand('setVolume', [100]);
        sendYouTubeCommand('playVideo');
      }
      setIsPlayingMusic(true);
    }
  };

  // Initialize official YouTube IFrame API player bound to #yt-tumi-player
  useEffect(() => {
    const bindYTPlayer = () => {
      if (!window.YT?.Player || ytPlayerRef.current || !musicIframeRef.current) return;
      ytPlayerRef.current = new window.YT.Player('yt-tumi-player', {
        events: {
          onReady: (event) => {
            ytPlayerRef.current = event.target;
            playerReadyRef.current = true;
            if (entryCountdownRef.current === 0 && !userPausedMusicRef.current && !musicActuallyPlayingRef.current) {
              startMusicFrom0101(false, true);
            }
          },
          onStateChange: (event) => {
            playerStateRef.current = event.data;
            if (event.data === 1) {
              musicActuallyPlayingRef.current = true;
              setIsPlayingMusic(true);
              const current = typeof event.target.getCurrentTime === 'function' ? event.target.getCurrentTime() : 61;
              if (!hasStartedAt0101Ref.current && current < 59) {
                event.target.seekTo(61, true);
              }
              hasStartedAt0101Ref.current = true;
            } else if (event.data === 2 || event.data === 0) {
              musicActuallyPlayingRef.current = false;
              if (userPausedMusicRef.current) {
                setIsPlayingMusic(false);
              }
            }
          },
        },
      });
    };

    if (window.YT?.Player) {
      bindYTPlayer();
    } else {
      const prevReady = window.onYouTubeIframeAPIReady;
      window.onYouTubeIframeAPIReady = () => {
        if (typeof prevReady === 'function') prevReady();
        bindYTPlayer();
      };
      if (!document.querySelector('script[src="https://www.youtube.com/iframe_api"]')) {
        const tag = document.createElement('script');
        tag.src = 'https://www.youtube.com/iframe_api';
        tag.async = true;
        document.head.appendChild(tag);
      }
    }

    return () => {
      ytPlayerRef.current = null;
      playerReadyRef.current = false;
    };
  }, []);

  // Backup postMessage listener for YouTube player state events
  useEffect(() => {
    const handleYouTubeMessage = (event: MessageEvent) => {
      if (!event.origin.includes('youtube.com') && !event.origin.includes('youtube-nocookie.com')) {
        return;
      }
      try {
        const data = typeof event.data === 'string' ? JSON.parse(event.data) : event.data;
        if (data && typeof data === 'object' && data.info && typeof data.info.playerState === 'number') {
          const state = data.info.playerState;
          playerStateRef.current = state;
          if (state === 1) {
            musicActuallyPlayingRef.current = true;
            hasStartedAt0101Ref.current = true;
            setIsPlayingMusic(true);
          } else if (state === 2 || state === 0) {
            musicActuallyPlayingRef.current = false;
          }
        }
      } catch {
        // Ignore non-JSON messages
      }
    };

    window.addEventListener('message', handleYouTubeMessage);
    return () => window.removeEventListener('message', handleYouTubeMessage);
  }, []);

  // Unlock browser audio context on any tap/click/key and auto-start at 01:01 if not yet playing
  useEffect(() => {
    const handleGesture = () => {
      try {
        const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
        if (AudioCtx) {
          if (!audioCtxRef.current) {
            audioCtxRef.current = new AudioCtx();
          }
          if (audioCtxRef.current.state === 'suspended') {
            audioCtxRef.current.resume().catch(() => {});
          }
        }
      } catch {
        // Ignore audio context errors
      }

      if (
        entryCountdownRef.current === 0 &&
        !userPausedMusicRef.current &&
        !musicActuallyPlayingRef.current &&
        playerStateRef.current !== 3
      ) {
        startMusicFrom0101(false, true);
      }
    };

    window.addEventListener('click', handleGesture, { passive: true });
    window.addEventListener('keydown', handleGesture, { passive: true });
    return () => {
      window.removeEventListener('click', handleGesture);
      window.removeEventListener('keydown', handleGesture);
    };
  }, []);

  // 10-second entrance countdown tick (pure state decrement)
  useEffect(() => {
    entryCountdownRef.current = entryCountdown;
    if (entryCountdown <= 0) return;

    const entryTimer = window.setInterval(() => {
      setEntryCountdown(prev => (prev <= 1 ? 0 : prev - 1));
    }, 1000);

    return () => window.clearInterval(entryTimer);
  }, [entryCountdown > 0]);

  // Start song from 01:01 automatically when the 10-second countdown finishes
  useEffect(() => {
    entryCountdownRef.current = entryCountdown;
    if (entryCountdown !== 0 || countdownMusicTriggeredRef.current) return;

    countdownMusicTriggeredRef.current = true;
    registerYouTubeListener();
    startMusicFrom0101(false, true);

    const retry1 = window.setTimeout(() => {
      if (!userPausedMusicRef.current && !musicActuallyPlayingRef.current && playerStateRef.current !== 3) {
        startMusicFrom0101(false, true);
      }
    }, 900);

    const verifyTimer = window.setTimeout(() => {
      if (!musicActuallyPlayingRef.current && playerStateRef.current !== 3) {
        setIsPlayingMusic(false);
      }
    }, 2600);

    return () => {
      window.clearTimeout(retry1);
      window.clearTimeout(verifyTimer);
    };
  }, [entryCountdown]);

  const handleLoginSuccess = () => {
    setIsLoggedIn(true);
    setShowAnniversaryPopup(true);
    if (!userPausedMusicRef.current) {
      registerYouTubeListener();
      startMusicFrom0101(false, true);
    }
  };

  // 40-second celebration countdown after blowing the candle
  useEffect(() => {
    if (!showAnniversaryPopup || !popupCandleBlown) return;

    const countdownInterval = window.setInterval(() => {
      setCelebrationSecondsLeft(prev => (prev <= 1 ? 0 : prev - 1));
    }, 1000);

    return () => window.clearInterval(countdownInterval);
  }, [showAnniversaryPopup, popupCandleBlown]);

  // Close anniversary wish show once 40s completes
  useEffect(() => {
    if (showAnniversaryPopup && popupCandleBlown && celebrationSecondsLeft <= 0) {
      setShowAnniversaryPopup(false);
    }
  }, [showAnniversaryPopup, popupCandleBlown, celebrationSecondsLeft]);

  // Continuous background emoji throwing animation across all screens
  useEffect(() => {
    const emojiPool = ['❤️', '💖', '🌹', '✨', '🥰', '🥂', '💐', '💍', '💞', '🎉', '💝'];

    const initialWave = Array.from({ length: 8 }).map((_, idx) => ({
      id: Date.now() + idx + Math.random(),
      emoji: emojiPool[Math.floor(Math.random() * emojiPool.length)],
      left: Math.floor(Math.random() * 90) + 5,
      size: Math.floor(Math.random() * 18) + 22,
    }));
    setCelebrationEmojis(initialWave);

    const emojiInterval = window.setInterval(() => {
      setCelebrationEmojis(prev => [
        ...prev.slice(-28),
        {
          id: Date.now() + Math.random(),
          emoji: emojiPool[Math.floor(Math.random() * emojiPool.length)],
          left: Math.floor(Math.random() * 90) + 5,
          size: Math.floor(Math.random() * 18) + 22,
        }
      ]);
    }, 420);

    return () => window.clearInterval(emojiInterval);
  }, []);

  useEffect(() => {
    return () => {
      if (candleTimerRef.current !== null) {
        window.clearTimeout(candleTimerRef.current);
      }
    };
  }, []);

  const handleBlowPopupCandle = () => {
    if (popupCandleBlown || isBlowingCandle) return;
    if (!userPausedMusicRef.current && !musicActuallyPlayingRef.current && playerStateRef.current !== 3) {
      startMusicFrom0101(false, true);
    }
    setIsBlowingCandle(true);

    candleTimerRef.current = window.setTimeout(() => {
      const emojiPool = ['❤️', '💖', '🌹', '✨', '🥰', '🥂', '💐', '💍', '💞', '🎉', '💝'];
      const initialBurst = Array.from({ length: 10 }).map((_, idx) => ({
        id: Date.now() + idx + Math.random(),
        emoji: emojiPool[Math.floor(Math.random() * emojiPool.length)],
        left: Math.floor(Math.random() * 90) + 5,
        size: Math.floor(Math.random() * 20) + 22,
      }));
      setCelebrationEmojis(prev => [...prev.slice(-18), ...initialBurst]);
      setCelebrationSecondsLeft(40);
      setIsBlowingCandle(false);
      setPopupCandleBlown(true);
    }, 1550);
  };

  useEffect(() => {
    return () => {
      if (certificatePreview?.url) {
        URL.revokeObjectURL(certificatePreview.url);
      }
    };
  }, [certificatePreview]);

  const renderCertificateCanvasBlob = async (): Promise<Blob> => {
    if (document.fonts?.ready) {
      await Promise.race([
        document.fonts.ready,
        new Promise<void>(resolve => window.setTimeout(resolve, 400)),
      ]);
    }

    const canvas = document.createElement('canvas');
    const w = 1600;
    const h = 1120;
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas 2D context unavailable');

    // Rich dark rose background gradient
    const bgGrad = ctx.createLinearGradient(0, 0, 0, h);
    bgGrad.addColorStop(0, '#1c0810');
    bgGrad.addColorStop(0.5, '#140509');
    bgGrad.addColorStop(1, '#1c0810');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, w, h);

    // Subtle ambient rose glow
    const glow = ctx.createRadialGradient(w / 2, h / 2, 40, w / 2, h / 2, 680);
    glow.addColorStop(0, 'rgba(225, 29, 72, 0.16)');
    glow.addColorStop(1, 'rgba(225, 29, 72, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, w, h);

    // Outer rounded frame border
    const drawRoundedRect = (x: number, y: number, rw: number, rh: number, r: number) => {
      ctx.beginPath();
      ctx.moveTo(x + r, y);
      ctx.lineTo(x + rw - r, y);
      ctx.quadraticCurveTo(x + rw, y, x + rw, y + r);
      ctx.lineTo(x + rw, y + rh - r);
      ctx.quadraticCurveTo(x + rw, y + rh, x + rw - r, y + rh);
      ctx.lineTo(x + r, y + rh);
      ctx.quadraticCurveTo(x, y + rh, x, y + rh - r);
      ctx.lineTo(x, y + r);
      ctx.quadraticCurveTo(x, y, x + r, y);
      ctx.closePath();
    };

    ctx.strokeStyle = 'rgba(225, 29, 72, 0.5)';
    ctx.lineWidth = 4;
    drawRoundedRect(36, 36, w - 72, h - 72, 42);
    ctx.stroke();

    // Corner brackets
    ctx.strokeStyle = 'rgba(244, 63, 94, 0.55)';
    ctx.lineWidth = 4;
    const m = 84;
    const arm = 76;
    const corners: [number, number, number, number][] = [
      [m, m, 1, 1],
      [w - m, m, -1, 1],
      [m, h - m, 1, -1],
      [w - m, h - m, -1, -1],
    ];
    corners.forEach(([cx, cy, dx, dy]) => {
      ctx.beginPath();
      ctx.moveTo(cx + dx * arm, cy);
      ctx.lineTo(cx, cy);
      ctx.lineTo(cx, cy + dy * arm);
      ctx.stroke();
    });

    // Top Award Rosette Circle
    ctx.fillStyle = 'rgba(225, 29, 72, 0.22)';
    ctx.strokeStyle = 'rgba(244, 63, 94, 0.5)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(w / 2, 178, 56, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Award medal vector inside circle
    ctx.strokeStyle = '#fb7185';
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.arc(w / 2, 168, 22, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(w / 2 - 12, 188);
    ctx.lineTo(w / 2 - 17, 212);
    ctx.lineTo(w / 2, 203);
    ctx.lineTo(w / 2 + 17, 212);
    ctx.lineTo(w / 2 + 12, 188);
    ctx.stroke();

    // Title
    ctx.textAlign = 'center';
    ctx.fillStyle = '#fda4af';
    ctx.font = 'bold 58px "Playfair Display", Georgia, serif';
    ctx.fillText('Certificate of 6th Anniversary', w / 2, 298);

    // Subtitle
    ctx.fillStyle = '#fb7185';
    ctx.font = '600 21px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('ISSUED WITH INFINITE LOVE AND DEVOTION', w / 2, 346);

    // Top horizontal rule
    ctx.strokeStyle = 'rgba(136, 19, 55, 0.6)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(210, 405);
    ctx.lineTo(w - 210, 405);
    ctx.stroke();

    // Body line 1
    ctx.fillStyle = 'rgba(254, 205, 211, 0.85)';
    ctx.font = '400 28px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('This certifies that on this special day of 18/12/2026, we celebrate', w / 2, 476);

    // Couple Name Hero: Era & Abid
    ctx.font = '800 84px "Playfair Display", Georgia, serif';
    const eraWidth = ctx.measureText('Era ').width;
    const ampWidth = ctx.measureText('&').width;
    const abidWidth = ctx.measureText(' Abid').width;
    const totalCoupleW = eraWidth + ampWidth + abidWidth;
    const startX = w / 2 - totalCoupleW / 2;
    ctx.textAlign = 'left';
    ctx.fillStyle = '#ffffff';
    ctx.fillText('Era ', startX, 584);
    ctx.fillStyle = '#f43f5e';
    ctx.fillText('&', startX + eraWidth, 584);
    ctx.fillStyle = '#ffffff';
    ctx.fillText(' Abid', startX + eraWidth + ampWidth, 584);

    // Body lines 2 & 3
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(254, 205, 211, 0.88)';
    ctx.font = '400 28px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('Having successfully completed 6 glorious years of partnership,', w / 2, 666);
    ctx.fillText('laughter, shared dreams, and unconditional love.', w / 2, 710);

    // Bottom horizontal rule
    ctx.strokeStyle = 'rgba(136, 19, 55, 0.6)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(210, 778);
    ctx.lineTo(w - 210, 778);
    ctx.stroke();

    // Signature Row: Abid | Heart | Era
    ctx.fillStyle = '#fda4af';
    ctx.font = 'italic 42px "Playfair Display", Georgia, serif';
    ctx.fillText('Abid', 440, 892);
    ctx.fillText('Era', w - 440, 892);

    ctx.fillStyle = '#fb7185';
    ctx.font = '600 20px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('LOVING HUSBAND', 440, 938);
    ctx.fillText('BELOVED WIFE', w - 440, 938);

    // Center heart medallion
    ctx.fillStyle = 'rgba(225, 29, 72, 0.32)';
    ctx.strokeStyle = 'rgba(244, 63, 94, 0.5)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(w / 2, 896, 46, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Draw crisp heart in center
    ctx.fillStyle = '#f43f5e';
    ctx.beginPath();
    const hx = w / 2;
    const hy = 886;
    ctx.moveTo(hx, hy + 24);
    ctx.bezierCurveTo(hx - 28, hy + 6, hx - 26, hy - 18, hx - 11, hy - 18);
    ctx.bezierCurveTo(hx - 3, hy - 18, hx, hy - 10, hx, hy - 7);
    ctx.bezierCurveTo(hx, hy - 10, hx + 3, hy - 18, hx + 11, hy - 18);
    ctx.bezierCurveTo(hx + 26, hy - 18, hx + 28, hy + 6, hx, hy + 24);
    ctx.fill();

    return await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(
        blob => (blob ? resolve(blob) : reject(new Error('Failed to create PNG blob'))),
        'image/png',
        1.0
      );
    });
  };

  const handleDownloadCertificate = async () => {
    try {
      setIsDownloading(true);
      const blob = await renderCertificateCanvasBlob();
      const file =
        typeof File === 'function'
          ? new File([blob], 'Era_and_Abid_6th_Anniversary_Certificate.png', { type: 'image/png' })
          : (blob as unknown as File);
      const blobUrl = URL.createObjectURL(blob);

      if (certificatePreview?.url) {
        URL.revokeObjectURL(certificatePreview.url);
      }

      const isMobileOrTouch =
        typeof window !== 'undefined' &&
        (window.matchMedia?.('(pointer: coarse)').matches || /Mobi|Android|iPhone|iPad|iPod/i.test(navigator.userAgent));

      // Trigger direct browser download
      const link = document.createElement('a');
      link.href = blobUrl;
      link.download = 'Era_and_Abid_6th_Anniversary_Certificate.png';
      link.style.display = 'none';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      if (isMobileOrTouch) {
        setCertificatePreview({ url: blobUrl, file });
      } else {
        window.setTimeout(() => URL.revokeObjectURL(blobUrl), 10000);
      }
    } catch (err) {
      console.error('Failed to generate certificate image:', err);
    } finally {
      setIsDownloading(false);
    }
  };

  const handleShareCertificate = async () => {
    if (!certificatePreview) return;
    const nav = navigator as Navigator & {
      canShare?: (data: { files?: File[] }) => boolean;
      share?: (data: { files?: File[]; title?: string; text?: string }) => Promise<void>;
    };
    if (nav.share && (!nav.canShare || nav.canShare({ files: [certificatePreview.file] }))) {
      try {
        await nav.share({
          files: [certificatePreview.file],
          title: "Era & Abid's 6th Anniversary Certificate",
          text: "Our 6th Anniversary Certificate (18/12/2026) ❤️",
        });
      } catch {
        // User cancelled share sheet
      }
    }
  };

  const handleAnswerQuiz = (optionIdx: number) => {
    if (selectedQuizAnswer !== null) return;
    setSelectedQuizAnswer(optionIdx);
    if (optionIdx === quizQuestions[currentQuizIndex].correct) {
      setQuizScore(prev => prev + 1);
    }
  };

  // 5-second stay (+ smooth enter & exit animations) pure-black Congratulations screen after full-marks quiz
  useEffect(() => {
    if (!showCongratsPopup) return;

    const congratsTimer = window.setTimeout(() => {
      setShowCongratsPopup(false);
      setCertificateUnlocked(true);
      window.scrollTo(0, 0);
    }, 6200);

    return () => window.clearTimeout(congratsTimer);
  }, [showCongratsPopup]);

  const nextQuizQuestion = () => {
    setSelectedQuizAnswer(null);
    if (currentQuizIndex + 1 < quizQuestions.length) {
      setCurrentQuizIndex(prev => prev + 1);
    } else {
      setQuizCompleted(true);
      if (quizScore === quizQuestions.length) {
        setShowCongratsPopup(true);
      }
    }
  };

  const openEnvelope = (env: LoveEnvelope) => {
    setEnvelopes(prev => prev.map(e => e.id === env.id ? { ...e, opened: true } : e));
    setActiveEnvelope(env);
  };

  const renderMainStage = () => {
    if (entryCountdown > 0) {
      const entryProgressPct = ((10 - entryCountdown) / 10) * 100;

      return (
      <div className="min-h-dvh w-full bg-[#0d0407] text-[#fce7f3] flex flex-col items-center justify-center p-3 sm:p-6 relative overflow-x-hidden overflow-y-auto font-sans">
        {/* Continuous Emoji Throwing Background Animation */}
        <div className="fixed inset-0 overflow-hidden pointer-events-none z-[5]">
          {celebrationEmojis.map(item => (
            <div
              key={item.id}
              className="absolute bottom-0 pointer-events-none select-none animate-float-up-emoji"
              style={{ left: `${item.left}%`, fontSize: `${item.size}px` }}
            >
              {item.emoji}
            </div>
          ))}
        </div>

        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[min(95vw,750px)] h-[min(95vw,750px)] bg-gradient-to-tr from-rose-600/30 via-pink-600/20 to-transparent rounded-full blur-3xl pointer-events-none animate-pulse-glow" />

        <div className="relative z-10 max-w-md w-full mx-auto bg-gradient-to-tr from-rose-950/90 via-[#1a070f]/95 to-rose-950/90 border-2 border-rose-500/50 rounded-3xl p-5 sm:p-9 text-center shadow-[0_25px_70px_-15px_rgba(225,29,72,0.45)] backdrop-blur-md space-y-4 sm:space-y-6 animate-in fade-in zoom-in-95 duration-500">
          <div className="space-y-2">
            <span className="inline-block px-3.5 sm:px-4 py-1 rounded-full bg-rose-900/40 border border-rose-700/40 text-rose-300 text-[11px] sm:text-xs font-semibold uppercase tracking-wider">
              18 / 12 / 2026 · 6th Anniversary
            </span>
            <h1 className="text-2xl sm:text-3xl font-playfair font-extrabold text-white leading-tight">
              A Special Surprise For Era ✨
            </h1>
            <p className="text-xs sm:text-sm text-rose-200/80 italic">
              Opening your anniversary gift from Abid in...
            </p>
          </div>

          {/* Centered Countdown Circle */}
          <div className="py-1 sm:py-2 flex items-center justify-center">
            <div className="relative w-28 h-28 sm:w-36 sm:h-36 rounded-full bg-gradient-to-tr from-rose-700/40 via-rose-500/30 to-pink-500/30 border-4 border-rose-400/70 shadow-[0_0_45px_rgba(244,63,94,0.6)] flex flex-col items-center justify-center">
              <span className="absolute inset-0 rounded-full border-2 border-rose-300/50 animate-ping opacity-35 pointer-events-none" />
              <span className="text-4xl sm:text-5xl font-playfair font-extrabold text-white tabular-nums leading-none">
                {entryCountdown}
              </span>
              <span className="text-[10px] sm:text-[11px] uppercase tracking-widest text-rose-200/90 font-semibold mt-1">
                Seconds
              </span>
            </div>
          </div>

          <div className="space-y-2">
            <div className="w-full h-1.5 bg-rose-950 rounded-full overflow-hidden border border-rose-900/50">
              <div
                className="h-full bg-gradient-to-r from-rose-500 via-pink-400 to-rose-500 transition-all duration-1000 ease-linear"
                style={{ width: `${entryProgressPct}%` }}
              />
            </div>
            <p className="font-playfair text-xs sm:text-sm text-rose-300/85 italic">
              "6 magical years of Era & Abid ❤️"
            </p>
          </div>
        </div>
      </div>
      );
    }

    if (!isLoggedIn) {
      return (
      <div className="min-h-dvh w-full bg-[#0d0407] text-[#fce7f3] flex flex-col items-center justify-center p-3 sm:p-6 relative overflow-x-hidden overflow-y-auto font-sans">
        {/* Continuous Emoji Throwing Background Animation */}
        <div className="fixed inset-0 overflow-hidden pointer-events-none z-[5]">
          {celebrationEmojis.map(item => (
            <div
              key={item.id}
              className="absolute bottom-0 pointer-events-none select-none animate-float-up-emoji"
              style={{ left: `${item.left}%`, fontSize: `${item.size}px` }}
            >
              {item.emoji}
            </div>
          ))}
        </div>

        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[min(95vw,750px)] h-[min(95vw,750px)] bg-gradient-to-tr from-rose-600/30 via-pink-600/20 to-transparent rounded-full blur-3xl pointer-events-none animate-pulse-glow" />

        <div className="relative z-10 max-w-lg w-full mx-auto space-y-3 sm:space-y-6 animate-in fade-in zoom-in-95 duration-500">
          <div className="text-center space-y-1.5 sm:space-y-2 px-2">
            <span className="inline-block px-3.5 sm:px-4 py-1 rounded-full bg-rose-900/40 border border-rose-700/40 text-rose-300 text-[11px] sm:text-xs font-semibold uppercase tracking-wider">
              18 / 12 / 2026 · 6th Anniversary
            </span>
            <h1 className="text-2xl sm:text-3xl md:text-4xl font-playfair font-extrabold text-white leading-tight">
              A Love Letter For Era 💌
            </h1>
          </div>

          {/* Sealed Love Envelope */}
          <div className="relative w-full min-h-[250px] sm:min-h-[350px] rounded-3xl bg-gradient-to-br from-[#2a0915] via-[#1c060e] to-[#2e0b18] border-2 border-rose-500/50 shadow-[0_25px_70px_-15px_rgba(225,29,72,0.45)] overflow-hidden grid grid-rows-[auto_1fr_auto] items-center justify-items-center gap-3 sm:gap-4 p-4 sm:p-8">
            {/* Envelope Flap & Fold Geometry */}
            <svg
              viewBox="0 0 400 300"
              preserveAspectRatio="none"
              className="absolute inset-0 w-full h-full pointer-events-none"
            >
              <defs>
                <linearGradient id="flapGrad" x1="0%" y1="0%" x2="0%" y2="100%">
                  <stop offset="0%" stopColor="#4c0d24" stopOpacity="0.85" />
                  <stop offset="100%" stopColor="#260713" stopOpacity="0.95" />
                </linearGradient>
                <linearGradient id="bottomGrad" x1="0%" y1="0%" x2="0%" y2="100%">
                  <stop offset="0%" stopColor="#1e0610" stopOpacity="0.7" />
                  <stop offset="100%" stopColor="#3b0a1c" stopOpacity="0.9" />
                </linearGradient>
              </defs>
              {/* Bottom triangle fold */}
              <polygon points="0,300 200,145 400,300" fill="url(#bottomGrad)" stroke="rgba(244,63,94,0.35)" strokeWidth="1.5" />
              {/* Side folds */}
              <line x1="0" y1="0" x2="155" y2="135" stroke="rgba(244,63,94,0.25)" strokeWidth="1.5" />
              <line x1="400" y1="0" x2="245" y2="135" stroke="rgba(244,63,94,0.25)" strokeWidth="1.5" />
              {/* Top envelope flap */}
              <polygon points="0,0 200,158 400,0" fill="url(#flapGrad)" stroke="rgba(251,113,133,0.5)" strokeWidth="2" />
            </svg>

            {/* Top Flap Text */}
            <div className="relative z-10 text-center space-y-1 pt-1">
              <p className="text-[10px] sm:text-[11px] uppercase tracking-[0.22em] text-rose-300/80 font-semibold">
                Sealed With Eternal Love
              </p>
              <p className="font-playfair text-base sm:text-xl font-bold text-white italic">
                To My Beloved Wife, Era
              </p>
            </div>

            {/* Center Clickable Wax-Seal Circle */}
            <div className="relative z-20 flex items-center justify-center">
              <button
                type="button"
                onClick={handleLoginSuccess}
                aria-label="Open Love Envelope"
                className="group relative w-22 h-22 sm:w-28 sm:h-28 rounded-full bg-gradient-to-tr from-rose-700 via-rose-500 to-pink-400 border-4 border-rose-200/70 shadow-[0_0_40px_rgba(244,63,94,0.75)] flex flex-col items-center justify-center gap-1 cursor-pointer hover:scale-110 active:scale-95 transition-all duration-300"
              >
                <span className="absolute inset-0 rounded-full border-2 border-rose-300/60 animate-ping opacity-40 pointer-events-none" />
                <Heart className="w-8 h-8 sm:w-10 sm:h-10 text-white fill-white drop-shadow group-hover:scale-110 transition-transform" />
                <span className="text-[10px] font-bold uppercase tracking-widest text-white/95">
                  Open
                </span>
              </button>
            </div>

            {/* Bottom Signature */}
            <div className="relative z-10 text-center space-y-1 pb-1">
              <p className="font-playfair text-sm sm:text-base text-rose-200 italic">
                — From Abid ❤️
              </p>
              <p className="text-[11px] text-rose-300/70 tracking-wide">
                Tap the circle in the middle to open
              </p>
            </div>
          </div>
        </div>
      </div>
      );
    }

    return (
      <div className={`${showAnniversaryPopup || showCongratsPopup ? 'h-dvh overflow-hidden' : 'min-h-dvh overflow-x-clip'} w-full bg-[#0d0407] text-[#fce7f3] selection:bg-rose-500 selection:text-white relative flex flex-col font-sans`}>
      
      {/* Continuous Emoji Throwing Background Animation (Behind main content & header) */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none z-10">
        {celebrationEmojis.map(item => (
          <div
            key={item.id}
            className="absolute bottom-0 pointer-events-none select-none animate-float-up-emoji"
            style={{ left: `${item.left}%`, fontSize: `${item.size}px` }}
          >
            {item.emoji}
          </div>
        ))}
      </div>

      {/* POST-LOGIN ANNIVERSARY WISH POPUP WITH MAKE A WISH, BLOW CANDLE & 40-SECOND CELEBRATION SHOW */}
      {showAnniversaryPopup && (
        <div className="fixed inset-0 z-50 bg-black/92 backdrop-blur-md flex items-center justify-center p-3 sm:p-6 overflow-hidden animate-in fade-in zoom-in duration-500">
          {/* Background Emoji Throwing Animation over dark backdrop, behind the modal card */}
          <div className="absolute inset-0 overflow-hidden pointer-events-none z-10">
            {celebrationEmojis.map(item => (
              <div
                key={item.id}
                className="absolute bottom-0 pointer-events-none select-none animate-float-up-emoji"
                style={{ left: `${item.left}%`, fontSize: `${item.size}px` }}
              >
                {item.emoji}
              </div>
            ))}
          </div>

          <div className="bg-gradient-to-tr from-rose-950 via-[#220a13] to-rose-950 border-2 border-rose-500/60 rounded-3xl p-4 sm:p-8 md:p-10 text-center shadow-2xl max-w-lg w-full max-h-[94dvh] overflow-x-hidden overflow-y-auto space-y-3 sm:space-y-5 relative z-20 animate-in zoom-in-95 duration-500">
            <div className="absolute -top-20 -right-20 w-60 h-60 bg-rose-500/20 rounded-full blur-3xl pointer-events-none animate-pulse" />
            <div className="absolute -bottom-20 -left-20 w-60 h-60 bg-pink-500/20 rounded-full blur-3xl pointer-events-none animate-pulse" />

            <div className="space-y-1.5 sm:space-y-2 relative z-10">
              <span className="inline-block text-[10px] sm:text-xs uppercase tracking-widest text-rose-400 font-bold px-3 sm:px-4 py-1 sm:py-1.5 rounded-full bg-rose-900/40 border border-rose-700/40">
                18 / 12 / 2026 · 6th Anniversary
              </span>
              <h2 className="text-xl sm:text-3xl md:text-4xl font-playfair font-extrabold text-white leading-tight">
                Happy Anniversary, Era! 🎉
              </h2>
              <p className="text-xs sm:text-sm text-rose-200/80 italic">
                {popupCandleBlown ? "Celebrating 6 Magical Years With You..." : '"Make a Wish & Blow the Candle!"'}
              </p>
            </div>

            {!popupCandleBlown ? (
              <div className="py-1 sm:py-4 flex flex-col items-center justify-center space-y-3.5 sm:space-y-5 relative z-10">
                {/* Realistic Candle, Flame, Smoke & Two-Tier Decorated Anniversary Cake */}
                <div className="relative pt-8 sm:pt-10 flex flex-col items-center cursor-pointer group select-none" onClick={handleBlowPopupCandle}>
                  {/* Wind Gust Launching Upward From Blow Button Toward Flame */}
                  {isBlowingCandle && (
                    <div className="absolute inset-x-0 -top-6 bottom-0 pointer-events-none z-30 flex items-start justify-center overflow-visible">
                      <svg
                        viewBox="0 0 120 190"
                        className="w-36 h-48 animate-wind-gust drop-shadow-[0_0_12px_rgba(186,230,253,0.8)]"
                      >
                        <path
                          d="M40 180 Q 24 125 46 78 T 42 10"
                          fill="none"
                          stroke="rgba(224,242,254,0.85)"
                          strokeWidth="2.5"
                          strokeLinecap="round"
                        />
                        <path
                          d="M60 185 Q 76 122 56 72 T 62 6"
                          fill="none"
                          stroke="rgba(255,255,255,0.92)"
                          strokeWidth="3"
                          strokeLinecap="round"
                        />
                        <path
                          d="M80 178 Q 96 125 74 80 T 78 14"
                          fill="none"
                          stroke="rgba(186,230,253,0.8)"
                          strokeWidth="2.2"
                          strokeLinecap="round"
                        />
                        <path
                          d="M32 94 Q 18 82 30 70"
                          fill="none"
                          stroke="rgba(224,242,254,0.75)"
                          strokeWidth="2"
                          strokeLinecap="round"
                        />
                        <path
                          d="M86 86 Q 100 74 86 62"
                          fill="none"
                          stroke="rgba(224,242,254,0.75)"
                          strokeWidth="2"
                          strokeLinecap="round"
                        />
                      </svg>
                    </div>
                  )}

                  {/* Candle Body + Realistic Layered Fire */}
                  <div className="relative flex flex-col items-center z-20">
                    {/* Ambient Warm Firelight Aura */}
                    <div
                      className={`absolute -top-8 left-1/2 w-24 h-24 rounded-full bg-amber-400/40 blur-2xl pointer-events-none transition-opacity duration-500 ${
                        isBlowingCandle ? 'opacity-0' : 'animate-flame-glow'
                      }`}
                    />

                    {/* Rising Smoke Wisps After Blow-Out */}
                    {isBlowingCandle && (
                      <>
                        <div className="absolute -top-6 left-1/2 w-5 h-8 rounded-full bg-gradient-to-t from-slate-300/60 via-white/40 to-transparent blur-sm opacity-0 animate-smoke-rise pointer-events-none" />
                        <div className="absolute -top-5 left-[54%] w-4 h-7 rounded-full bg-gradient-to-t from-slate-200/50 to-transparent blur-sm opacity-0 animate-smoke-rise pointer-events-none" style={{ animationDelay: '0.62s' }} />
                      </>
                    )}

                    {/* Layered Realistic Teardrop Flame */}
                    <div
                      className={`absolute -top-11 left-1/2 pointer-events-none ${
                        isBlowingCandle ? 'animate-flame-blow-out' : 'animate-flame-flicker'
                      }`}
                    >
                      <div className="relative w-7 h-11">
                        <div className="absolute inset-0 bg-gradient-to-t from-orange-600 via-amber-400 to-yellow-200 rounded-[50%_50%_50%_50%/68%_68%_32%_32%] shadow-[0_0_22px_rgba(251,191,36,0.95)]" />
                        <div className="absolute bottom-0.5 left-1/2 -translate-x-1/2 w-4.5 h-8 bg-gradient-to-t from-amber-300 via-yellow-200 to-white rounded-[50%_50%_50%_50%/68%_68%_32%_32%]" />
                        <div className="absolute bottom-0.5 left-1/2 -translate-x-1/2 w-2.5 h-4 bg-gradient-to-t from-sky-400/80 via-white to-yellow-100 rounded-full blur-[0.4px]" />
                      </div>
                    </div>

                    {/* Charred Wick */}
                    <div className="w-[3px] h-2.5 rounded-t-full bg-gradient-to-t from-stone-900 via-stone-700 to-orange-300 relative z-10 -mb-0.5" />

                    {/* Realistic Striped Spiral Wax Candle With Melted Rim & Drips */}
                    <div className="relative w-6 h-13 rounded-t-md rounded-b-sm bg-gradient-to-r from-[#d49fb2] via-[#fff5f8] to-[#bf7e96] border-x border-rose-200/50 shadow-inner overflow-visible">
                      <div className="absolute -top-1 inset-x-0 h-2 rounded-full bg-gradient-to-b from-rose-100 to-rose-300 border border-rose-200/70" />
                      <div className="absolute inset-0 opacity-25 bg-[repeating-linear-gradient(135deg,#f59e0b_0px,#f59e0b_2px,transparent_2px,transparent_7px)] rounded-t-md pointer-events-none" />
                      <div className="absolute top-1 left-1 w-1.5 h-4.5 rounded-b-full bg-gradient-to-b from-white/95 to-rose-200/80 shadow-sm" />
                      <div className="absolute top-1.5 right-1 w-1 h-3 rounded-b-full bg-gradient-to-b from-white/90 to-rose-200/70" />
                    </div>

                    {/* Gold Candle Holder Collar */}
                    <div className="w-8 h-1.5 rounded-full bg-gradient-to-r from-amber-600 via-yellow-200 to-amber-600 border border-amber-200/60 shadow-md -mt-0.5 relative z-20" />
                  </div>

                  {/* TOP TIER: Velvet Berry & Piped Cream Layer */}
                  <div className="relative z-10 -mt-0.5 flex flex-col items-center">
                    {/* Piped Cream Rosettes & Strawberries on Top Rim */}
                    <div className="relative w-32 sm:w-36 flex items-end justify-between px-2.5 -mb-1.5 z-20 pointer-events-none">
                      <div className="flex items-end gap-1">
                        <div className="w-3.5 h-4 rounded-t-full rounded-b-md bg-gradient-to-b from-red-400 via-rose-600 to-rose-800 border border-rose-300/40 shadow-sm relative">
                          <div className="w-2.5 h-1 bg-emerald-500 rounded-full -mt-0.5 mx-auto" />
                        </div>
                        <div className="w-3.5 h-3 rounded-full bg-gradient-to-b from-white via-rose-50 to-pink-200 shadow-sm" />
                      </div>
                      <div className="flex items-end gap-1">
                        <div className="w-3.5 h-3 rounded-full bg-gradient-to-b from-white via-rose-50 to-pink-200 shadow-sm" />
                        <div className="w-3.5 h-4 rounded-t-full rounded-b-md bg-gradient-to-b from-red-400 via-rose-600 to-rose-800 border border-rose-300/40 shadow-sm relative">
                          <div className="w-2.5 h-1 bg-emerald-500 rounded-full -mt-0.5 mx-auto" />
                        </div>
                      </div>
                    </div>

                    {/* Top Tier Cake Body */}
                    <div className="relative w-32 sm:w-36 h-12 sm:h-13 rounded-t-2xl rounded-b-lg bg-gradient-to-r from-[#7a0e2e] via-[#d91b52] to-[#680b26] border-x border-t border-rose-300/35 shadow-[inset_0_2px_10px_rgba(255,255,255,0.2),0_10px_20px_rgba(0,0,0,0.45)] overflow-hidden">
                      {/* Glossy Whipped Cream Drip Frosting */}
                      <div className="absolute top-0 inset-x-0 h-3 bg-gradient-to-b from-[#fffbfc] via-rose-100 to-pink-200 shadow-sm" />
                      <div className="absolute top-2.5 left-2 w-3 h-4 rounded-b-full bg-gradient-to-b from-rose-100 to-pink-200 shadow-sm" />
                      <div className="absolute top-2.5 left-7 w-2.5 h-5.5 rounded-b-full bg-gradient-to-b from-white to-pink-200 shadow-sm" />
                      <div className="absolute top-2.5 left-13 w-3 h-3.5 rounded-b-full bg-gradient-to-b from-rose-100 to-pink-200 shadow-sm" />
                      <div className="absolute top-2.5 right-8 w-2.5 h-5 rounded-b-full bg-gradient-to-b from-white to-pink-200 shadow-sm" />
                      <div className="absolute top-2.5 right-2.5 w-3 h-4 rounded-b-full bg-gradient-to-b from-rose-100 to-pink-200 shadow-sm" />

                      {/* Warm Candlelight Sheen on Upper Tier */}
                      <div className={`absolute inset-x-4 top-0 h-7 bg-amber-300/20 blur-md rounded-full pointer-events-none transition-opacity duration-500 ${isBlowingCandle ? 'opacity-0' : 'opacity-100'}`} />

                      {/* Gold Sugar Pearls & Heart Accent */}
                      <div className="absolute bottom-2 inset-x-0 flex items-center justify-center gap-2.5">
                        <span className="w-1.5 h-1.5 rounded-full bg-amber-200 shadow-[0_0_6px_rgba(253,230,138,0.9)]" />
                        <span className="w-2 h-2 rounded-full bg-amber-100 shadow-[0_0_8px_rgba(253,230,138,0.95)]" />
                        <span className="text-[10px] leading-none text-amber-200 drop-shadow">✦</span>
                        <span className="w-2 h-2 rounded-full bg-amber-100 shadow-[0_0_8px_rgba(253,230,138,0.95)]" />
                        <span className="w-1.5 h-1.5 rounded-full bg-amber-200 shadow-[0_0_6px_rgba(253,230,138,0.9)]" />
                      </div>
                    </div>

                    {/* Gold & Pearl Piping Border Between Tiers */}
                    <div className="w-34 sm:w-38 h-2 -mt-0.5 rounded-full bg-gradient-to-r from-amber-500/80 via-amber-100 to-amber-500/80 border border-amber-200/60 shadow-md z-20 flex items-center justify-around px-2">
                      {Array.from({ length: 7 }).map((_, idx) => (
                        <span key={idx} className="w-1.5 h-1.5 rounded-full bg-white shadow-sm" />
                      ))}
                    </div>
                  </div>

                  {/* BOTTOM TIER: Royal Rose-Velvet Tier With Gold Plaque */}
                  <div className="relative z-10 -mt-0.5 flex flex-col items-center">
                    <div className="relative w-48 sm:w-56 h-18 sm:h-20 rounded-t-2xl rounded-b-xl bg-gradient-to-r from-[#5b0821] via-[#be123c] to-[#4c061b] border-x border-t border-rose-300/35 shadow-[inset_0_3px_12px_rgba(255,255,255,0.16),0_14px_28px_rgba(0,0,0,0.65)] flex items-center justify-center overflow-hidden">
                      {/* Soft Cylindrical Specular Highlight */}
                      <div className="absolute inset-y-0 left-1/4 w-1/3 bg-gradient-to-r from-transparent via-white/10 to-transparent pointer-events-none" />

                      {/* Scalloped Cream Frosting & Rich Berry Drips */}
                      <div className="absolute top-0 inset-x-0 h-3.5 bg-gradient-to-b from-[#fffbfc] via-rose-100 to-pink-200 shadow-sm" />
                      <div className="absolute top-3 left-2.5 w-3.5 h-4.5 rounded-b-full bg-gradient-to-b from-rose-100 to-pink-200 shadow-sm" />
                      <div className="absolute top-3 left-8 w-3 h-6.5 rounded-b-full bg-gradient-to-b from-white to-pink-200 shadow-sm" />
                      <div className="absolute top-3 left-15 w-2.5 h-4 rounded-b-full bg-gradient-to-b from-rose-100 to-pink-200 shadow-sm" />
                      <div className="absolute top-3 right-15 w-2.5 h-4.5 rounded-b-full bg-gradient-to-b from-rose-100 to-pink-200 shadow-sm" />
                      <div className="absolute top-3 right-8 w-3 h-6 rounded-b-full bg-gradient-to-b from-white to-pink-200 shadow-sm" />
                      <div className="absolute top-3 right-2.5 w-3.5 h-4 rounded-b-full bg-gradient-to-b from-rose-100 to-pink-200 shadow-sm" />

                      {/* Gold Ribbon Band */}
                      <div className="absolute inset-x-0 bottom-3.5 h-1 bg-gradient-to-r from-amber-700/40 via-amber-200/80 to-amber-700/40 pointer-events-none" />

                      {/* Center Embossed Gold Anniversary Plaque */}
                      <div className="relative z-10 mt-2.5 px-4 py-1 rounded-full bg-gradient-to-b from-[#330816]/95 to-[#1b030b]/95 border border-amber-300/70 shadow-[0_2px_12px_rgba(251,191,36,0.35)] flex items-center gap-1.5">
                        <span className="text-[10px] text-amber-300">✦</span>
                        <span className="text-transparent bg-gradient-to-r from-amber-100 via-white to-rose-200 bg-clip-text font-playfair font-extrabold text-sm sm:text-base tracking-wide drop-shadow">
                          6 Years ❤️
                        </span>
                        <span className="text-[10px] text-amber-300">✦</span>
                      </div>
                    </div>

                    {/* Base Piped Cream Rosettes */}
                    <div className="w-50 sm:w-58 h-2.5 -mt-1.5 z-20 flex items-center justify-around px-2 pointer-events-none">
                      {Array.from({ length: 11 }).map((_, idx) => (
                        <span
                          key={idx}
                          className="w-3.5 h-2.5 rounded-full bg-gradient-to-b from-white via-rose-100 to-pink-200 border border-rose-200/50 shadow-sm"
                        />
                      ))}
                    </div>
                  </div>

                  {/* ORNATE ROSE-GOLD PEDESTAL CAKE STAND */}
                  <div className="relative flex flex-col items-center -mt-0.5 z-0">
                    {/* Porcelain & Rose-Gold Rim Platter */}
                    <div className="w-56 sm:w-64 h-3 rounded-full bg-gradient-to-r from-amber-600/80 via-rose-100 to-amber-600/80 border border-amber-200/70 shadow-[0_6px_16px_rgba(0,0,0,0.65)]" />
                    {/* Fluted Pedestal Stem */}
                    <div className="w-12 h-4 bg-gradient-to-r from-amber-700 via-amber-200 to-amber-700 border-x border-amber-100/40 shadow-inner" />
                    {/* Flared Stand Foot */}
                    <div className="w-28 sm:w-32 h-2.5 rounded-t-full rounded-b-lg bg-gradient-to-r from-amber-700 via-amber-100 to-amber-700 border border-amber-200/50 shadow-[0_8px_18px_rgba(0,0,0,0.8)]" />
                  </div>
                </div>

                <button 
                  onClick={handleBlowPopupCandle}
                  disabled={isBlowingCandle}
                  className={`relative px-7 py-3 rounded-xl bg-gradient-to-r from-rose-600 to-pink-600 text-white font-bold text-xs tracking-wider uppercase transition-all shadow-lg ${
                    isBlowingCandle
                      ? 'scale-95 brightness-110 shadow-sky-400/40 cursor-wait'
                      : 'hover:brightness-110 active:scale-95 cursor-pointer animate-pulse'
                  }`}
                >
                  {isBlowingCandle ? "Blowing Wind... 💨" : "Blow Candle 🕯️"}
                </button>
              </div>
            ) : (
              <div className="py-1 sm:py-2 space-y-5 sm:space-y-6 relative z-10">
                {(() => {
                  const msgIdx = Math.min(
                    autoCelebrationMessages.length - 1,
                    Math.floor((40 - celebrationSecondsLeft) / 4)
                  );
                  const currentMsg = autoCelebrationMessages[msgIdx];
                  const progressPct = ((40 - celebrationSecondsLeft) / 40) * 100;

                  return (
                    <>
                      <div
                        key={msgIdx}
                        className="bg-rose-950/70 border border-rose-700/60 rounded-2xl p-5 sm:p-6 space-y-3 shadow-inner min-h-[140px] sm:min-h-[155px] flex flex-col items-center justify-center animate-fade-slide-up"
                      >
                        <div className="text-3xl sm:text-4xl animate-bounce">{currentMsg.emoji}</div>
                        <p className="font-playfair text-base sm:text-lg md:text-xl text-rose-100 italic leading-relaxed text-center">
                          "{currentMsg.text}"
                        </p>
                      </div>

                      <div className="space-y-2">
                        <div className="flex items-center justify-between text-xs text-rose-300/80 font-medium tabular-nums gap-2">
                          <span className="flex items-center gap-1.5">
                            <Sparkles className="w-3.5 h-3.5 text-rose-400 animate-spin shrink-0" />
                            Wish {msgIdx + 1} of {autoCelebrationMessages.length}
                          </span>
                          <span>{celebrationSecondsLeft}s</span>
                        </div>
                        <div className="w-full h-1.5 bg-rose-950 rounded-full overflow-hidden border border-rose-900/50">
                          <div
                            className="h-full bg-gradient-to-r from-rose-500 via-pink-400 to-rose-500 transition-all duration-1000 ease-linear"
                            style={{ width: `${progressPct}%` }}
                          />
                        </div>
                      </div>
                    </>
                  );
                })()}
              </div>
            )}
          </div>
        </div>
      )}

      {/* POST-QUIZ PURE BLACK CONGRATULATION SCREEN (ENTER + 5s STAY + EXIT ANIMATION, AUTO-ENTERS) */}
      {showCongratsPopup && (
        <div className="fixed inset-0 z-50 bg-black flex items-center justify-center p-4 sm:p-6 overflow-hidden animate-congrats-overlay">
          <div className="absolute inset-0 overflow-hidden pointer-events-none z-10">
            {celebrationEmojis.map(item => (
              <div
                key={item.id}
                className="absolute bottom-0 pointer-events-none select-none animate-float-up-emoji"
                style={{ left: `${item.left}%`, fontSize: `${item.size}px` }}
              >
                {item.emoji}
              </div>
            ))}
          </div>

          <div className="relative z-20 flex flex-col items-center text-center gap-3 px-2 animate-congrats-text">
            <div className="w-20 sm:w-28 h-[2px] bg-gradient-to-r from-transparent via-rose-400 to-transparent opacity-80" />
            <h2 className="text-[clamp(1.85rem,8.5vw,4.5rem)] whitespace-nowrap font-playfair font-extrabold italic tracking-wide bg-gradient-to-r from-rose-200 via-white to-pink-300 bg-clip-text text-transparent drop-shadow-[0_0_28px_rgba(244,63,94,0.75)] leading-tight py-1 px-3 sm:px-4">
              Congratulations
            </h2>
            <div className="w-20 sm:w-28 h-[2px] bg-gradient-to-r from-transparent via-rose-400 to-transparent opacity-80" />
          </div>
        </div>
      )}

      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[min(100vw,900px)] h-[450px] bg-gradient-to-b from-rose-600/20 via-pink-600/10 to-transparent rounded-full blur-3xl pointer-events-none animate-pulse-glow" />

      {/* Top Header Navigation */}
      <header className="sticky top-0 z-40 w-full backdrop-blur-md bg-[#0d0407]/85 border-b border-rose-900/30">
        <div className="max-w-5xl mx-auto px-3 sm:px-6 py-3 sm:py-4 flex items-center justify-between gap-2 sm:gap-6">
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-full bg-gradient-to-tr from-rose-600 to-pink-500 flex items-center justify-center shadow-lg shadow-rose-900/40 text-white font-playfair font-bold text-xs sm:text-lg animate-pulse shrink-0">
              E&A
            </div>
            <div className="min-w-0">
              <h1 className="text-sm sm:text-lg font-playfair font-bold tracking-tight text-white flex items-center gap-1 sm:gap-1.5 truncate">
                <span className="truncate">Era & Abid</span>
                <Heart className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-rose-500 fill-rose-500 animate-pulse shrink-0" />
              </h1>
              <p className="text-[10px] sm:text-xs text-rose-300/70 truncate">6th Anniversary · 18/12/2026</p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-3 shrink-0">
            <button 
              onClick={toggleMusic}
              title={isPlayingMusic ? "Pause Tumi - Level Five" : "Play Tumi - Level Five"}
              className={`flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-3 py-2 rounded-xl text-xs font-semibold border transition-all cursor-pointer ${isPlayingMusic ? 'bg-rose-600 text-white border-rose-500 shadow-lg shadow-rose-900/50' : 'bg-rose-950/40 text-rose-300 border-rose-900/50 hover:bg-rose-900/40'}`}
            >
              {isPlayingMusic ? <Volume2 className="w-4 h-4 animate-bounce shrink-0" /> : <VolumeX className="w-4 h-4 shrink-0" />}
              <span className="hidden sm:inline">{isPlayingMusic ? "Tumi · Level Five" : "Play Song"}</span>
            </button>

            <button 
              onClick={(e) => triggerHeartBurst(e)}
              className="px-2.5 sm:px-4 py-2 text-[11px] sm:text-xs font-bold text-white bg-gradient-to-r from-rose-600 to-pink-600 rounded-xl shadow-lg shadow-rose-900/40 hover:brightness-115 active:scale-95 transition-all whitespace-nowrap shrink-0 flex items-center gap-1 sm:gap-1.5 cursor-pointer"
            >
              <Heart className="w-3.5 h-3.5 fill-white shrink-0" />
              <span className="hidden sm:inline">Throw Hearts ❤️</span>
              <span className="sm:hidden">Hearts ❤️</span>
            </button>
          </div>
        </div>
      </header>

      <div className="fixed inset-0 overflow-hidden pointer-events-none z-50">
        {floatingHearts.map(heart => (
          <div
            key={heart.id}
            className="absolute pointer-events-none text-rose-500 animate-float-heart select-none"
            style={{ left: heart.x, top: heart.y, fontSize: `${heart.size}px` }}
          >
            ❤️
          </div>
        ))}
      </div>

      {/* MAIN FLOW */}
      <main className={`flex-1 w-full max-w-4xl mx-auto px-4 sm:px-6 relative z-30 ${!showAnniversaryPopup && !showCongratsPopup && !certificateUnlocked ? 'py-4 sm:py-8 flex flex-col justify-center' : 'py-6 sm:py-10 space-y-12 sm:space-y-16'}`}>
        
        {/* STAGE 1: CLAIM YOUR LOVE CERTIFICATE (DIRECTLY AFTER AUTO WISH WITH ZOOM-IN EFFECT) */}
        {!showAnniversaryPopup && !showCongratsPopup && !certificateUnlocked && (
          <section className="max-w-2xl w-full mx-auto space-y-4 sm:space-y-6 animate-in zoom-in-95 fade-in duration-700">
            <div className="text-center space-y-2 sm:space-y-2.5 px-2">
              <div className="inline-flex items-center gap-2 px-3.5 sm:px-4 py-1 rounded-full bg-rose-900/50 border border-rose-700/50 text-rose-300 text-[11px] sm:text-xs font-bold uppercase tracking-wider">
                <Sparkles className="w-3.5 h-3.5 text-rose-400 shrink-0" />
                <span>6th Anniversary · 18/12/2026</span>
              </div>
              <h2 className="text-2xl sm:text-3xl md:text-4xl font-playfair font-extrabold text-white tracking-tight leading-tight">
                Claim Your Love Certificate 💝
              </h2>
              <p className="text-xs sm:text-sm md:text-base text-rose-200/85 font-medium max-w-xl mx-auto leading-relaxed">
                Answer all questions correctly (<span className="text-rose-400 font-bold">Full Marks</span>) to unlock your Love Certificate, special message & secret envelopes!
              </p>
            </div>

            <div className="bg-[#18080f]/95 backdrop-blur-md border-2 border-rose-600/70 rounded-3xl p-5 sm:p-7 md:p-8 shadow-2xl space-y-4 sm:space-y-5 relative overflow-hidden">
              <div className="absolute top-0 right-0 w-60 h-60 bg-rose-600/15 rounded-full blur-3xl pointer-events-none" />

              {!quizCompleted ? (
                <div className="space-y-4 sm:space-y-5 relative z-10">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] sm:text-xs font-extrabold text-rose-300 uppercase tracking-widest border-b border-rose-900/50 pb-2.5 tabular-nums">
                    <span>Question {currentQuizIndex + 1} of {quizQuestions.length}</span>
                    <span>Score: {quizScore} / {quizQuestions.length}</span>
                  </div>

                  <h3 className="text-xl sm:text-2xl font-playfair font-bold text-white leading-snug">
                    {quizQuestions[currentQuizIndex].question}
                  </h3>

                  <div className="space-y-3">
                    {quizQuestions[currentQuizIndex].options.map((option, idx) => {
                      const isSelected = selectedQuizAnswer === idx;
                      const isCorrect = idx === quizQuestions[currentQuizIndex].correct;
                      let btnStyle = "bg-rose-950/60 border-rose-900 text-rose-100 hover:border-rose-500 hover:bg-rose-900/40";
                      
                      if (selectedQuizAnswer !== null) {
                        if (isCorrect) btnStyle = "bg-emerald-950/90 border-emerald-500 text-emerald-200 font-bold";
                        else if (isSelected) btnStyle = "bg-rose-900/90 border-rose-500 text-white font-bold";
                      }

                      return (
                        <button
                          key={idx}
                          onClick={() => handleAnswerQuiz(idx)}
                          disabled={selectedQuizAnswer !== null}
                          className={`w-full p-3.5 sm:p-4 rounded-xl border text-left font-medium transition-all flex items-center justify-between gap-3 cursor-pointer text-sm sm:text-base ${btnStyle}`}
                        >
                          <span className="leading-snug">{option}</span>
                          {selectedQuizAnswer !== null && isCorrect && <span className="text-emerald-400 font-bold shrink-0 text-xs sm:text-sm">✓ Correct</span>}
                        </button>
                      );
                    })}
                  </div>

                  {selectedQuizAnswer !== null && (
                    <div className="space-y-4 pt-4 border-t border-rose-950 animate-in fade-in">
                      <p className="text-xs sm:text-sm text-rose-300 italic leading-relaxed">
                        💡 {quizQuestions[currentQuizIndex].explanation}
                      </p>
                      <button
                        onClick={nextQuizQuestion}
                        className="w-full py-3.5 sm:py-4 rounded-xl font-bold bg-gradient-to-r from-rose-600 to-pink-600 text-white shadow-xl cursor-pointer hover:brightness-110 text-sm sm:text-base"
                      >
                        {currentQuizIndex + 1 < quizQuestions.length ? "Next Question ➔" : "Claim Certificate 🎉"}
                      </button>
                    </div>
                  )}
                </div>
              ) : (
                <div className="text-center space-y-5 sm:space-y-6 py-4 sm:py-6 relative z-10 animate-in zoom-in-95 duration-300">
                  <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-full bg-rose-600/20 border border-rose-500/40 flex items-center justify-center mx-auto text-rose-400 animate-bounce">
                    <PartyPopper className="w-8 h-8 sm:w-10 sm:h-10" />
                  </div>
                  <h3 className="text-2xl sm:text-3xl font-playfair font-bold text-white">Almost There! 💝</h3>
                  <p className="text-base sm:text-lg text-rose-200 tabular-nums">
                    Your Score: <span className="font-extrabold text-rose-400 text-xl sm:text-2xl">{quizScore}</span> / {quizQuestions.length}
                  </p>

                  <div className="bg-rose-950/60 border border-rose-600 text-rose-200 p-4 sm:p-5 rounded-2xl space-y-3">
                    <p className="font-bold text-sm sm:text-base flex flex-col sm:flex-row items-center justify-center gap-2 leading-relaxed">
                      <Lock className="w-5 h-5 text-rose-400 shrink-0" />
                      <span>You need Full Marks ({quizQuestions.length}/{quizQuestions.length}) to claim your Certificate!</span>
                    </p>
                    <button
                      onClick={() => {
                        setQuizCompleted(false);
                        setCurrentQuizIndex(0);
                        setQuizScore(0);
                        setSelectedQuizAnswer(null);
                      }}
                      className="px-6 py-3 rounded-xl font-bold bg-gradient-to-r from-rose-600 to-pink-600 text-white text-xs tracking-wider uppercase shadow-md cursor-pointer hover:brightness-110"
                    >
                      Try Again 🔄
                    </button>
                  </div>
                </div>
              )}
            </div>
          </section>
        )}

        {/* STAGE 2: CERTIFICATE UNLOCKED + SPECIAL MESSAGE + SECRET LOVE ENVELOPES */}
        {!showAnniversaryPopup && certificateUnlocked && (
          <div className="space-y-14 sm:space-y-20 animate-in zoom-in-95 fade-in duration-700">
            
            {/* 1. OFFICIAL LOVE CERTIFICATE & DOWNLOAD BUTTON */}
            <section id="certificate" className="max-w-3xl mx-auto space-y-6 sm:space-y-8">
              <div className="text-center space-y-3 px-2">
                <div className="inline-flex items-center gap-2 px-3.5 sm:px-4 py-1.5 rounded-full bg-emerald-950/60 border border-emerald-500/50 text-emerald-300 text-[11px] sm:text-xs font-bold uppercase tracking-wider">
                  <Sparkles className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                  <span>Full Marks Achieved · Certificate Claimed!</span>
                </div>
                <h2 className="text-2xl sm:text-3xl md:text-4xl font-playfair font-bold text-white leading-tight">
                  Official Certificate of Eternal Love
                </h2>
                <p className="text-xs sm:text-sm text-rose-200/75 max-w-lg mx-auto">
                  Congratulations Era! Your 6th Anniversary certificate is unlocked and ready to download.
                </p>
              </div>

              <div 
                ref={certificateRef}
                className="bg-gradient-to-b from-[#1c0810] via-[#140509] to-[#1c0810] border-2 border-rose-600/40 rounded-3xl p-5 sm:p-8 md:p-12 shadow-2xl relative overflow-hidden text-center space-y-5 sm:space-y-8"
              >
                <div className="absolute top-3 left-3 sm:top-4 sm:left-4 w-8 h-8 sm:w-16 sm:h-16 border-t-2 border-l-2 border-rose-500/40 pointer-events-none" />
                <div className="absolute top-3 right-3 sm:top-4 sm:right-4 w-8 h-8 sm:w-16 sm:h-16 border-t-2 border-r-2 border-rose-500/40 pointer-events-none" />
                <div className="absolute bottom-3 left-3 sm:bottom-4 sm:left-4 w-8 h-8 sm:w-16 sm:h-16 border-b-2 border-l-2 border-rose-500/40 pointer-events-none" />
                <div className="absolute bottom-3 right-3 sm:bottom-4 sm:right-4 w-8 h-8 sm:w-16 sm:h-16 border-b-2 border-r-2 border-rose-500/40 pointer-events-none" />

                <div className="space-y-2 sm:space-y-3 pt-2">
                  <div className="inline-flex items-center justify-center w-12 h-12 sm:w-16 sm:h-16 rounded-full bg-rose-600/20 border border-rose-500/40 text-rose-400 mb-1 sm:mb-2 animate-bounce">
                    <Award className="w-6 h-6 sm:w-8 sm:h-8" />
                  </div>
                  <h3 className="text-lg sm:text-2xl md:text-3xl font-playfair font-bold text-rose-300 leading-snug px-2">Certificate of 6th Anniversary</h3>
                  <p className="text-[10px] sm:text-xs uppercase tracking-widest text-rose-400 font-semibold">Issued with infinite love and devotion</p>
                </div>

                <div className="py-4 sm:py-6 border-y border-rose-900/50 space-y-3 sm:space-y-4 max-w-xl mx-auto">
                  <p className="text-xs sm:text-sm text-rose-200/80 leading-relaxed">
                    This certifies that on this special day of <span className="text-white font-bold">18/12/2026</span>, we celebrate
                  </p>
                  <div className="text-2xl sm:text-3xl md:text-4xl font-playfair font-extrabold text-white">
                    Era <span className="text-rose-500">&</span> Abid
                  </div>
                  <p className="text-xs sm:text-sm text-rose-200/80 leading-relaxed">
                    Having successfully completed <span className="text-rose-300 font-bold">6 glorious years</span> of partnership, laughter, shared dreams, and unconditional love.
                  </p>
                </div>

                <div className="grid grid-cols-3 items-center gap-2 sm:gap-6 pt-1 sm:pt-4 max-w-lg mx-auto">
                  <div className="text-center">
                    <p className="font-playfair text-base sm:text-xl text-rose-300 italic mb-0.5 sm:mb-1">Abid</p>
                    <p className="text-[9px] sm:text-xs text-rose-400 uppercase tracking-wider sm:tracking-widest">Loving Husband</p>
                  </div>
                  <div className="w-9 h-9 sm:w-12 sm:h-12 rounded-full bg-rose-600/30 flex items-center justify-center text-rose-300 border border-rose-500/40 animate-pulse justify-self-center">
                    <Heart className="w-4 h-4 sm:w-6 sm:h-6 fill-rose-500" />
                  </div>
                  <div className="text-center">
                    <p className="font-playfair text-base sm:text-xl text-rose-300 italic mb-0.5 sm:mb-1">Era</p>
                    <p className="text-[9px] sm:text-xs text-rose-400 uppercase tracking-wider sm:tracking-widest">Beloved Wife</p>
                  </div>
                </div>
              </div>

              <div className="flex justify-center pt-1 sm:pt-2">
                <button 
                  onClick={handleDownloadCertificate}
                  disabled={isDownloading}
                  className="w-full sm:w-auto justify-center px-6 sm:px-8 py-3.5 sm:py-4 rounded-xl font-bold bg-gradient-to-r from-rose-600 to-pink-600 text-white shadow-2xl hover:brightness-110 active:scale-95 transition-all flex items-center gap-2.5 disabled:opacity-50 cursor-pointer text-sm sm:text-base"
                >
                  <Download className="w-5 h-5 shrink-0" />
                  <span>{isDownloading ? "Preparing Certificate..." : "Download Certificate as Image 📥"}</span>
                </button>
              </div>

              {certificatePreview && (
                <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6 animate-in fade-in duration-200">
                  <div className="bg-[#18080e] border border-rose-600/50 rounded-3xl p-4 sm:p-6 max-w-lg w-full max-h-[92dvh] overflow-y-auto shadow-2xl space-y-4 text-center animate-in zoom-in-95 duration-300">
                    <div className="flex items-center justify-between gap-2">
                      <h4 className="text-base sm:text-lg font-playfair font-bold text-white">Your Certificate Image 💝</h4>
                      <button
                        type="button"
                        onClick={() => setCertificatePreview(null)}
                        aria-label="Close Certificate Preview"
                        className="p-1.5 rounded-lg bg-rose-950/70 text-rose-300 hover:text-white cursor-pointer"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>

                    <div className="rounded-2xl overflow-hidden border border-rose-800/60 bg-[#140509]">
                      <img
                        src={certificatePreview.url}
                        alt="Era and Abid 6th Anniversary Certificate"
                        className="w-full h-auto block select-auto"
                      />
                    </div>

                    <p className="text-[11px] sm:text-xs text-rose-200/80 leading-relaxed">
                      On phone, tap <span className="font-semibold text-white">Save / Share</span> below or press &amp; hold the image to save it directly to your Photos.
                    </p>

                    <div className="flex flex-col sm:flex-row items-center justify-center gap-2.5">
                      {'share' in navigator && (
                        <button
                          type="button"
                          onClick={handleShareCertificate}
                          className="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-gradient-to-r from-rose-600 to-pink-600 text-white font-bold text-xs tracking-wider uppercase shadow-lg flex items-center justify-center gap-2 cursor-pointer"
                        >
                          <Share2 className="w-4 h-4 shrink-0" />
                          <span>Save / Share to Phone</span>
                        </button>
                      )}
                      <a
                        href={certificatePreview.url}
                        download="Era_and_Abid_6th_Anniversary_Certificate.png"
                        className="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-rose-950/80 border border-rose-700/60 text-rose-100 font-semibold text-xs tracking-wider uppercase flex items-center justify-center gap-2"
                      >
                        <Download className="w-4 h-4 shrink-0" />
                        <span>Download PNG</span>
                      </a>
                    </div>
                  </div>
                </div>
              )}
            </section>

            {/* 2. A SPECIAL MESSAGE FOR MY QUEEN, ERA */}
            <section className="bg-gradient-to-r from-rose-950/70 via-[#1a080e] to-rose-950/70 border border-rose-800/60 rounded-3xl p-6 sm:p-8 md:p-12 shadow-2xl relative overflow-hidden">
              <div className="absolute -right-10 -bottom-10 w-60 h-60 bg-rose-600/10 rounded-full blur-2xl pointer-events-none" />
              
              <div className="max-w-2xl mx-auto space-y-5 sm:space-y-6 text-center relative z-10">
                <div className="w-12 h-12 rounded-full bg-rose-600/20 border border-rose-500/40 flex items-center justify-center mx-auto text-rose-400 animate-bounce">
                  <Heart className="w-6 h-6 fill-rose-500" />
                </div>

                <h3 className="text-xl sm:text-2xl md:text-3xl font-playfair font-bold text-white leading-snug">
                  A Special Message For My Queen, Era ✨
                </h3>

                <div className="space-y-4 text-rose-100 font-playfair text-sm sm:text-base md:text-lg leading-relaxed italic text-justify [text-align-last:center]">
                  <p>
                    "Era, looking into your eyes after 6 incredible years feels just as magical as our very first date. Through every high and every low, your love has been my safest harbor and my greatest joy."
                  </p>
                  <p>
                    "Thank you for walking by my side, for laughing with me, and for making life an absolute masterpiece. Here's to 6 years of beautiful memories, and a lifetime more to come on 18/12/2026 and forever."
                  </p>
                </div>

                <div className="pt-2 text-xs font-sans tracking-widest uppercase text-rose-400 font-bold text-center">
                  — Forever Yours, Abid ❤️
                </div>
              </div>
            </section>

            {/* 3. SECRET LOVE ENVELOPES */}
            <section id="envelopes" className="space-y-6">
              <div className="text-center space-y-2 px-2">
                <h3 className="text-xl sm:text-2xl md:text-3xl font-playfair font-bold text-white">Secret Love Envelopes 💌</h3>
                <p className="text-xs sm:text-sm text-rose-200/75">Tap any envelope to open a secret love message from Abid to Era.</p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-6 items-stretch">
                {envelopes.map(env => (
                  <div 
                    key={env.id}
                    onClick={() => openEnvelope(env)}
                    className="bg-[#16060c] border border-rose-900/50 hover:border-rose-600 transition-all rounded-2xl p-5 sm:p-6 cursor-pointer text-center flex flex-col items-center justify-between gap-4 group hover:scale-[1.03] duration-200 shadow-xl h-full"
                  >
                    <div className="w-14 h-14 rounded-2xl bg-rose-950 border border-rose-800 flex items-center justify-center mx-auto text-rose-400 group-hover:scale-110 transition-transform shrink-0">
                      <Mail className="w-7 h-7" />
                    </div>
                    <h4 className="text-base sm:text-lg font-playfair font-bold text-white leading-snug">{env.title}</h4>
                    <span className="inline-block text-xs font-semibold px-3 py-1 rounded-full bg-rose-900/30 text-rose-300">
                      {env.opened ? "Opened ✨" : "Tap to Open 🔓"}
                    </span>
                  </div>
                ))}
              </div>

              {activeEnvelope && (
                <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in duration-200">
                  <div className="bg-[#18080e] border border-rose-800/60 rounded-3xl p-6 sm:p-8 max-w-md w-full max-h-[90vh] overflow-y-auto shadow-2xl space-y-5 sm:space-y-6 relative animate-in zoom-in-95 duration-300 text-center">
                    <div className="w-12 h-12 rounded-full bg-rose-600/20 border border-rose-500/40 flex items-center justify-center mx-auto text-rose-400">
                      <Heart className="w-6 h-6 fill-rose-500" />
                    </div>
                    <h4 className="text-lg sm:text-xl font-playfair font-bold text-white">{activeEnvelope.title}</h4>
                    <p className="font-playfair text-rose-100 text-sm sm:text-base leading-relaxed italic text-center">
                      "{activeEnvelope.message}"
                    </p>
                    <button 
                      onClick={() => setActiveEnvelope(null)}
                      className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-rose-600 to-pink-600 text-white font-semibold text-xs tracking-wider uppercase shadow-lg cursor-pointer"
                    >
                      Close Letter ❤️
                    </button>
                  </div>
                </div>
              )}
            </section>

          </div>
        )}

      </main>

      <footer className="mt-auto border-t border-rose-950 px-4 sm:px-6 py-4 sm:py-6 text-center text-xs text-rose-400/60 relative z-30">
        <p className="max-w-3xl mx-auto leading-relaxed">Made with endless love by Abid for his wonderful wife Era · 6th Anniversary (18/12/2026)</p>
      </footer>
    </div>
    );
  };

  const youtubeOrigin = typeof window !== 'undefined' ? encodeURIComponent(window.location.origin) : '';

  return (
    <>
      {renderMainStage()}

      {/* Level Five - Tumi (Preloaded during countdown; starts right after 10s countdown from 01:01 / 61s, player auto-hidden) */}
      <div
        aria-hidden={!showMiniPlayer}
        className={showMiniPlayer ? 'fixed bottom-4 left-4 right-4 sm:left-auto sm:right-4 z-40' : 'fixed bottom-0 right-0 w-[240px] h-[135px] opacity-[0.02] pointer-events-none z-0 overflow-hidden'}
      >
        <div className="bg-[#16060c]/95 border border-rose-800/70 rounded-2xl shadow-2xl backdrop-blur-md overflow-hidden w-full sm:w-72">
          <div className="px-3.5 py-2.5 flex items-center justify-between gap-2 border-b border-rose-900/50">
            <div className="flex items-center gap-2 min-w-0">
              <Music className={`w-3.5 h-3.5 text-rose-400 shrink-0 ${isPlayingMusic ? 'animate-spin' : ''}`} />
              <div className="truncate">
                <p className="text-xs font-bold text-white truncate">Tumi — Level Five</p>
                <p className="text-[11px] text-rose-300/80 truncate italic">স্বপ্নে আমার তোমার ছবি...</p>
              </div>
            </div>
            <button
              onClick={() => setShowMiniPlayer(false)}
              className="text-[11px] font-semibold text-rose-300 hover:text-white px-2 py-1 rounded-lg bg-rose-950/70 shrink-0 cursor-pointer"
            >
              Hide
            </button>
          </div>
          <iframe
            id="yt-tumi-player"
            ref={musicIframeRef}
            width="240"
            height="135"
            src={`https://www.youtube.com/embed/NQp3cbSkqbo?autoplay=0&start=61&enablejsapi=1&playsinline=1&loop=1&playlist=NQp3cbSkqbo&rel=0${youtubeOrigin ? `&origin=${youtubeOrigin}` : ''}`}
            title="Tumi - Level Five"
            allow="autoplay; encrypted-media"
            onLoad={() => {
              registerYouTubeListener();
              if (entryCountdownRef.current === 0 && !userPausedMusicRef.current && !musicActuallyPlayingRef.current) {
                startMusicFrom0101(false);
              }
            }}
            className="w-full aspect-video border-0"
          />
        </div>
      </div>
    </>
  );
}
