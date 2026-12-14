import React, { useState, useEffect, useRef } from 'react';
import { 
  Heart, 
  Sparkles, 
  Calendar, 
  Music, 
  Volume2, 
  VolumeX, 
  Award, 
  ChevronRight,
  PartyPopper,
  Download,
  Flame,
  Star,
  HelpCircle,
  Mail,
  Gift,
  Lock,
  Unlock
} from 'lucide-react';
import { toPng } from 'html-to-image';

interface Milestone {
  year: number;
  title: string;
  subtitle: string;
  description: string;
  highlight: string;
}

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

export default function App() {
  const [isLoggedIn, setIsLoggedIn] = useState<boolean>(false);
  const [isPlayingMusic, setIsPlayingMusic] = useState<boolean>(false);
  const [showMiniPlayer, setShowMiniPlayer] = useState<boolean>(false);
  const musicIframeRef = useRef<HTMLIFrameElement>(null);
  const [floatingHearts, setFloatingHearts] = useState<{ id: number; x: number; y: number; size: number }[]>([]);
  
  // Login mini-game states
  const [loveScale, setLoveScale] = useState<number>(100);
  const [noBtnPos, setNoBtnPos] = useState({ x: 0, y: 0 });
  const [noClickCount, setNoClickCount] = useState<number>(0);
  const [loginStep, setLoginStep] = useState<number>(1);

  // Post-login celebratory animation overlay state (with candle blowing)
  const [showAnniversaryPopup, setShowAnniversaryPopup] = useState<boolean>(false);
  const [popupCandleBlown, setPopupCandleBlown] = useState<boolean>(false);

  // Quiz states
  const [currentQuizIndex, setCurrentQuizIndex] = useState<number>(0);
  const [selectedQuizAnswer, setSelectedQuizAnswer] = useState<number | null>(null);
  const [quizScore, setQuizScore] = useState<number>(0);
  const [quizCompleted, setQuizCompleted] = useState<boolean>(false);
  const [certificateUnlocked, setCertificateUnlocked] = useState<boolean>(false);

  // Secret Love Envelopes state
  const [envelopes, setEnvelopes] = useState<LoveEnvelope[]>([
    { id: 1, title: "Open When You Smile 😊", message: "Era, your smile lights up my entire dark world. Never stop smiling, my love!", opened: false },
    { id: 2, title: "Open When You Miss Me 💭", message: "Even when we are apart, my heart is right beside you, whispering how much I adore you.", opened: false },
    { id: 3, title: "Open On Our Anniversary 🥂", message: "Happy 6th Anniversary (18/12/2026)! You are my greatest blessing and my forever soulmate, Era.", opened: false },
  ]);
  const [activeEnvelope, setActiveEnvelope] = useState<LoveEnvelope | null>(null);

  // Selected timeline milestone modal
  const [selectedMilestone, setSelectedMilestone] = useState<Milestone | null>(null);
  
  // Certificate reference for image download
  const certificateRef = useRef<HTMLDivElement>(null);
  const [isDownloading, setIsDownloading] = useState<boolean>(false);

  // Quiz questions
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

  const triggerHeartBurst = (e?: React.MouseEvent) => {
    const x = e ? e.clientX : window.innerWidth / 2 + (Math.random() * 200 - 100);
    const y = e ? e.clientY : window.innerHeight / 2 + (Math.random() * 200 - 100);

    const newHearts = Array.from({ length: 8 }).map((_, i) => ({
      id: Date.now() + i,
      x: x + (Math.random() * 120 - 60),
      y: y + (Math.random() * 80 - 40),
      size: Math.floor(Math.random() * 24) + 18,
    }));

    setFloatingHearts(prev => [...prev.slice(-30), ...newHearts]);
  };

  const sendYouTubeCommand = (func: 'playVideo' | 'pauseVideo') => {
    if (musicIframeRef.current?.contentWindow) {
      musicIframeRef.current.contentWindow.postMessage(
        JSON.stringify({ event: 'command', func, args: '' }),
        '*'
      );
    }
  };

  const startMusic = () => {
    setIsPlayingMusic(true);
    setTimeout(() => sendYouTubeCommand('playVideo'), 300);
  };

  const toggleMusic = () => {
    if (isPlayingMusic) {
      sendYouTubeCommand('pauseVideo');
      setIsPlayingMusic(false);
    } else {
      sendYouTubeCommand('playVideo');
      setIsPlayingMusic(true);
    }
  };

  const handleLoginSuccess = () => {
    setIsLoggedIn(true);
    setShowAnniversaryPopup(true);
    startMusic();
  };

  const handleNoButtonHover = () => {
    const randomX = (Math.random() - 0.5) * 220;
    const randomY = (Math.random() - 0.5) * 140;
    setNoBtnPos({ x: randomX, y: randomY });
    setNoClickCount(prev => prev + 1);
  };

  const handleBlowPopupCandle = () => {
    if (popupCandleBlown) return;
    setPopupCandleBlown(true);
    setTimeout(() => {
      setShowAnniversaryPopup(false);
    }, 1500);
  };

  const handleDownloadCertificate = async () => {
    if (!certificateRef.current) return;
    try {
      setIsDownloading(true);
      const dataUrl = await toPng(certificateRef.current, { cacheBust: true, quality: 0.95 });
      const link = document.createElement('a');
      link.download = 'Era_and_Abid_6th_Anniversary_Certificate.png';
      link.href = dataUrl;
      link.click();
    } catch (err) {
      console.error('Failed to download certificate image:', err);
    } finally {
      setIsDownloading(false);
    }
  };

  const handleAnswerQuiz = (optionIdx: number) => {
    if (selectedQuizAnswer !== null) return;
    setSelectedQuizAnswer(optionIdx);
    if (optionIdx === quizQuestions[currentQuizIndex].correct) {
      setQuizScore(prev => prev + 1);
    }
  };

  const nextQuizQuestion = () => {
    setSelectedQuizAnswer(null);
    if (currentQuizIndex + 1 < quizQuestions.length) {
      setCurrentQuizIndex(prev => prev + 1);
    } else {
      setQuizCompleted(true);
      if (quizScore + (selectedQuizAnswer === quizQuestions[currentQuizIndex].correct ? 1 : 0) === quizQuestions.length) {
        setCertificateUnlocked(true);
      }
    }
  };

  const openEnvelope = (env: LoveEnvelope) => {
    setEnvelopes(prev => prev.map(e => e.id === env.id ? { ...e, opened: true } : e));
    setActiveEnvelope(env);
  };

  const milestones: Milestone[] = [
    {
      year: 1,
      title: "Year 1: The Magic Beginning",
      subtitle: "Where our journey started",
      description: "The spark that ignited our souls. Every conversation, every smile, and every shy glance made it clear that my heart had found its true home with you, Era.",
      highlight: "Our unforgettable first chapter"
    },
    {
      year: 2,
      title: "Year 2: Growing Together",
      subtitle: "Discovering each other deeper",
      description: "Sharing dreams, late-night talks, and realizing how perfectly our laughs and quiet moments harmonize. You became my favorite part of every single day.",
      highlight: "Building sweet routines and inside jokes"
    },
    {
      year: 3,
      title: "Year 3: Unbreakable Bonds",
      subtitle: "Through thick and thin",
      description: "Life tested us with challenges, but standing side-by-side proved that our love is a fortress. Holding your hand gave me invincible strength.",
      highlight: "Stepping into true partnership"
    },
    {
      year: 4,
      title: "Year 4: Adventures Hand in Hand",
      subtitle: "Exploring the world and life",
      description: "From spontaneous trips to quiet evenings at home, every adventure was brighter because I got to experience it through your eyes, my dearest Era.",
      highlight: "Creating a treasure trove of memories"
    },
    {
      year: 5,
      title: "Year 5: Half a Decade of Love",
      subtitle: "Five years of pure blessing",
      description: "Celebrating 5 years felt like a milestone of grace. Looking back at how much we’ve grown together fills my heart with boundless gratitude.",
      highlight: "5 years of absolute devotion"
    },
    {
      year: 6,
      title: "Year 6: Our Milestone Anniversary",
      subtitle: "December 18, 2026",
      description: "Six glorious years! Era, you are my past, my present, and my magnificent future. Thank you for being my rock, my joy, and my greatest blessing.",
      highlight: "Forever to go, starting today!"
    },
  ];

  if (!isLoggedIn) {
    return (
      <div className="min-h-screen bg-[#0d0407] text-[#fce7f3] flex items-center justify-center p-6 relative overflow-hidden font-sans">
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[750px] h-[750px] bg-gradient-to-tr from-rose-600/30 via-pink-600/20 to-transparent rounded-full blur-3xl pointer-events-none animate-pulse-glow" />

        <div className="relative z-10 max-w-xl w-full bg-[#16060c]/95 border border-rose-800/60 rounded-3xl p-8 md:p-10 shadow-2xl backdrop-blur-md text-center space-y-6 animate-in fade-in zoom-in-95">
          <div className="w-16 h-16 rounded-full bg-gradient-to-tr from-rose-600 to-pink-500 flex items-center justify-center mx-auto shadow-xl shadow-rose-900/50 text-white animate-bounce">
            <Heart className="w-8 h-8 fill-white" />
          </div>

          <div className="space-y-1">
            <div className="inline-block px-4 py-1 rounded-full bg-rose-900/40 border border-rose-700/40 text-rose-300 text-xs font-semibold uppercase tracking-wider animate-pulse">
              18/12/2026 · 6th Anniversary
            </div>
            <h1 className="text-3xl md:text-4xl font-playfair font-extrabold text-white">
              Era & Abid
            </h1>
            <p className="text-xs text-rose-300/70">Unlock our world of eternal love</p>
          </div>

          <div className="bg-rose-950/60 border border-rose-900/80 rounded-2xl p-5 text-left space-y-2 shadow-inner">
            <div className="flex items-center gap-2 text-rose-400 font-semibold text-xs uppercase tracking-wider">
              <Sparkles className="w-3.5 h-3.5" /> A Deeply Romantic Note from Abid
            </div>
            <p className="font-playfair text-rose-100 text-sm leading-relaxed italic">
              "My dearest Era, you are the rhythm of my heart and the light of my life. As we celebrate 6 wonderful years together on 18/12/2026, I want you to know that every beat of my heart belongs to you. Enter our sanctuary of love..."
            </p>
          </div>

          {loginStep === 1 && (
            <div className="space-y-4 bg-rose-950/30 border border-rose-900/50 rounded-2xl p-5 animate-in fade-in">
              <label className="text-xs font-bold text-rose-300 uppercase tracking-wide block">
                Step 1: Test Our Love Meter ❤️ ({loveScale}%)
              </label>
              <input 
                type="range" 
                min="50" 
                max="1000" 
                value={loveScale}
                onChange={(e) => setLoveScale(Number(e.target.value))}
                className="w-full accent-rose-500 cursor-pointer"
              />
              <p className="text-xs text-rose-200/80">
                {loveScale > 500 ? "Infinite and beyond! Perfect score for Era & Abid! ✨" : "Slide to maximum love to unlock the next step!"}
              </p>
              <button 
                onClick={() => setLoginStep(2)}
                className="w-full py-3 rounded-xl font-bold bg-gradient-to-r from-rose-600 to-pink-600 text-white shadow-lg text-xs tracking-wider uppercase hover:brightness-110 active:scale-95 transition-all cursor-pointer"
              >
                Proceed to Final Question ➔
              </button>
            </div>
          )}

          {loginStep === 2 && (
            <div className="space-y-4 bg-rose-950/30 border border-rose-900/50 rounded-2xl p-5 animate-in fade-in">
              <label className="text-xs font-bold text-rose-300 uppercase tracking-wide block">
                Step 2: Will you celebrate our 6th Anniversary with me, Era? 🌹
              </label>

              <div className="flex items-center justify-center gap-6 relative min-h-[70px] pt-2">
                <button
                  onClick={handleLoginSuccess}
                  className="px-8 py-3.5 rounded-xl font-bold bg-gradient-to-r from-rose-600 to-pink-600 text-white shadow-xl shadow-rose-900/50 hover:brightness-110 active:scale-95 transition-all text-sm flex items-center gap-2 cursor-pointer z-20 animate-pulse"
                >
                  <Heart className="w-4 h-4 fill-white" /> Yes, Forever! ❤️
                </button>

                <button
                  onMouseEnter={handleNoButtonHover}
                  onClick={handleNoButtonHover}
                  style={{ transform: `translate(${noBtnPos.x}px, ${noBtnPos.y}px)` }}
                  className="px-6 py-3.5 rounded-xl font-semibold bg-rose-950/90 border border-rose-800 text-rose-300 hover:bg-rose-900/60 transition-all text-sm absolute z-10"
                >
                  {noClickCount > 3 ? "Nice try! 😉" : noClickCount > 0 ? "Can't click me! 🤭" : "No 🙈"}
                </button>
              </div>

              {noClickCount > 0 && (
                <p className="text-xs text-rose-400/80">
                  {noClickCount > 4 ? "You know your heart belongs to Abid! 🥰" : "The button is shy! Click Yes to enter ❤️"}
                </p>
              )}
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0d0407] text-[#fce7f3] selection:bg-rose-500 selection:text-white relative overflow-x-hidden font-sans">
      
      {/* POST-LOGIN ANNIVERSARY WISH POPUP WITH MAKE A WISH & BLOW THE CANDLE! */}
      {showAnniversaryPopup && (
        <div className="fixed inset-0 z-50 bg-black/90 backdrop-blur-md flex items-center justify-center p-6 animate-in fade-in zoom-in duration-500">
          <div className="bg-gradient-to-tr from-rose-950 via-[#220a13] to-rose-950 border-2 border-rose-500/60 rounded-3xl p-8 md:p-12 text-center shadow-2xl max-w-lg w-full space-y-6 relative overflow-hidden animate-in zoom-in-95 duration-500">
            <div className="absolute -top-20 -right-20 w-60 h-60 bg-rose-500/20 rounded-full blur-3xl pointer-events-none animate-pulse" />
            <div className="absolute -bottom-20 -left-20 w-60 h-60 bg-pink-500/20 rounded-full blur-3xl pointer-events-none animate-pulse" />

            <div className="space-y-2">
              <span className="text-xs uppercase tracking-widest text-rose-400 font-bold px-4 py-1.5 rounded-full bg-rose-900/40 border border-rose-700/40">
                18 / 12 / 2026 · 6th Anniversary
              </span>
              <h2 className="text-3xl md:text-4xl font-playfair font-extrabold text-white">
                Happy Anniversary, Era! 🎉
              </h2>
              <p className="text-sm text-rose-200/80 italic">
                "Make a Wish & Blow the Candle!"
              </p>
            </div>

            {/* Interactive Candle Blowing in Popup */}
            <div className="py-4 flex flex-col items-center justify-center space-y-4">
              <div className="relative cursor-pointer group" onClick={handleBlowPopupCandle}>
                <div className={`w-4 h-12 bg-gradient-to-t from-amber-400 to-yellow-200 rounded-full mx-auto transition-all duration-500 ${popupCandleBlown ? 'opacity-0 scale-0' : 'animate-bounce shadow-lg shadow-yellow-500/50'}`} />
                <div className="w-6 h-14 bg-rose-200 rounded-md border border-rose-400 mx-auto shadow-md" />
                <div className="w-28 h-16 bg-gradient-to-tr from-rose-600 via-pink-600 to-rose-500 rounded-2xl mx-auto shadow-2xl border border-rose-400/40 flex items-center justify-center text-white font-playfair font-bold text-base">
                  6 Years ❤️
                </div>
              </div>

              {popupCandleBlown ? (
                <div className="bg-rose-950/80 border border-rose-600 text-rose-200 px-5 py-3 rounded-xl text-xs font-semibold animate-in fade-in flex items-center gap-2 shadow-lg">
                  <PartyPopper className="w-4 h-4 text-rose-400 animate-bounce" /> Wish made! Entering our celebration... ✨
                </div>
              ) : (
                <button 
                  onClick={handleBlowPopupCandle}
                  className="px-7 py-3 rounded-xl bg-gradient-to-r from-rose-600 to-pink-600 text-white font-bold text-xs tracking-wider uppercase hover:brightness-110 active:scale-95 transition-all shadow-lg cursor-pointer animate-pulse"
                >
                  Blow Candle 🕯️
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[900px] h-[450px] bg-gradient-to-b from-rose-600/20 via-pink-600/10 to-transparent rounded-full blur-3xl pointer-events-none animate-pulse-glow" />

      {/* Top Header Navigation */}
      <header className="sticky top-0 z-50 backdrop-blur-md bg-[#0d0407]/85 border-b border-rose-900/30 px-6 py-4 flex items-center justify-between gap-6 max-w-7xl mx-auto">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-rose-600 to-pink-500 flex items-center justify-center shadow-lg shadow-rose-900/40 text-white font-playfair font-bold text-lg animate-pulse">
            E&A
          </div>
          <div>
            <h1 className="text-lg font-playfair font-bold tracking-tight text-white flex items-center gap-2">
              Era & Abid <Heart className="w-4 h-4 text-rose-500 fill-rose-500 animate-pulse" />
            </h1>
            <p className="text-xs text-rose-300/70">6th Anniversary · 18/12/2026</p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button 
            onClick={toggleMusic}
            title={isPlayingMusic ? "Pause Tumi - Level Five" : "Play Tumi - Level Five"}
            className={`flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold border transition-all cursor-pointer ${isPlayingMusic ? 'bg-rose-600 text-white border-rose-500 shadow-lg shadow-rose-900/50' : 'bg-rose-950/40 text-rose-300 border-rose-900/50 hover:bg-rose-900/40'}`}
          >
            {isPlayingMusic ? <Volume2 className="w-4 h-4 animate-bounce" /> : <VolumeX className="w-4 h-4" />}
            <span className="hidden sm:inline">{isPlayingMusic ? "Tumi · Level Five" : "Play Song"}</span>
          </button>

          <button 
            onClick={(e) => triggerHeartBurst(e)}
            className="px-4 py-2 text-xs font-bold text-white bg-gradient-to-r from-rose-600 to-pink-600 rounded-xl shadow-lg shadow-rose-900/40 hover:brightness-115 active:scale-95 transition-all whitespace-nowrap shrink-0 flex items-center gap-1.5 cursor-pointer"
          >
            <Heart className="w-3.5 h-3.5 fill-white" />
            <span>Throw Hearts ❤️</span>
          </button>
        </div>
      </header>

      {floatingHearts.map(heart => (
        <div
          key={heart.id}
          className="absolute pointer-events-none text-rose-500 animate-float z-50 select-none"
          style={{ left: heart.x, top: heart.y, fontSize: `${heart.size}px` }}
        >
          ❤️
        </div>
      ))}

      {/* SINGLE PAGE SCROLLABLE LAYOUT */}
      <main className="max-w-5xl mx-auto px-6 py-12 space-y-24 animate-in fade-in duration-500">
        
        {/* SECTION: HERO & LOVE NOTE */}
        <section id="home" className="space-y-12">
          <div className="relative rounded-3xl p-8 md:p-16 bg-gradient-to-br from-rose-950/60 via-[#18080d] to-rose-950/40 border border-rose-900/40 shadow-2xl overflow-hidden text-center">
            <div className="absolute top-0 right-0 w-96 h-96 bg-rose-500/10 rounded-full blur-3xl pointer-events-none animate-pulse" />
            <div className="absolute bottom-0 left-0 w-80 h-80 bg-pink-600/10 rounded-full blur-3xl pointer-events-none animate-pulse" />

            <div className="relative z-10 max-w-3xl mx-auto space-y-6">
              <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-rose-900/40 border border-rose-700/40 text-rose-300 text-xs font-semibold tracking-wide uppercase">
                <Sparkles className="w-3.5 h-3.5 text-rose-400" />
                <span>December 18, 2026 · 6th Anniversary Celebration</span>
              </div>

              <h2 className="text-4xl md:text-6xl font-playfair font-extrabold text-white tracking-tight leading-tight">
                Welcome Home, <span className="bg-gradient-to-r from-rose-400 via-pink-300 to-rose-500 bg-clip-text text-transparent">Era ❤️</span>
              </h2>

              <p className="text-base md:text-lg text-rose-200/80 font-normal leading-relaxed max-w-2xl mx-auto">
                Six glorious years of holding hands, sharing dreams, and creating a lifetime of sweet moments together. You are my forever love.
              </p>

              <div className="pt-4 flex flex-wrap items-center justify-center gap-4">
                <a 
                  href="#quiz"
                  className="px-6 py-3.5 rounded-xl font-semibold bg-gradient-to-r from-rose-600 to-pink-600 text-white shadow-xl shadow-rose-900/50 hover:brightness-110 active:scale-95 transition-all flex items-center gap-2 group cursor-pointer"
                >
                  <span>Claim Your Love Certificate 💝</span>
                  <ChevronRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                </a>
              </div>
            </div>
          </div>

          <div className="bg-gradient-to-r from-rose-950/70 via-[#1a080e] to-rose-950/70 border border-rose-800/60 rounded-3xl p-8 md:p-12 shadow-2xl relative overflow-hidden">
            <div className="absolute -right-10 -bottom-10 w-60 h-60 bg-rose-600/10 rounded-full blur-2xl pointer-events-none" />
            
            <div className="max-w-2xl mx-auto space-y-6 text-center relative z-10">
              <div className="w-12 h-12 rounded-full bg-rose-600/20 border border-rose-500/40 flex items-center justify-center mx-auto text-rose-400 animate-bounce">
                <Heart className="w-6 h-6 fill-rose-500" />
              </div>

              <h3 className="text-2xl md:text-3xl font-playfair font-bold text-white">
                A Special Message For My Queen, Era ✨
              </h3>

              <div className="space-y-4 text-rose-100 font-playfair text-base md:text-lg leading-relaxed italic">
                <p>
                  "Era, looking into your eyes after 6 incredible years feels just as magical as our very first date. Through every high and every low, your love has been my safest harbor and my greatest joy."
                </p>
                <p>
                  "Thank you for walking by my side, for laughing with me, and for making life an absolute masterpiece. Here's to 6 years of beautiful memories, and a lifetime more to come on 18/12/2026 and forever."
                </p>
              </div>

              <div className="pt-2 text-xs font-sans tracking-widest uppercase text-rose-400 font-bold">
                — Forever Yours, Abid ❤️
              </div>
            </div>
          </div>
        </section>

        {/* SECTION: SECRET LOVE ENVELOPES */}
        <section id="envelopes" className="space-y-6">
          <div className="text-center space-y-2">
            <h3 className="text-2xl font-playfair font-bold text-white">Secret Love Envelopes 💌</h3>
            <p className="text-sm text-rose-200/75">Tap any envelope to open a secret love message from Abid to Era.</p>
          </div>

          <div className="grid md:grid-cols-3 gap-6">
            {envelopes.map(env => (
              <div 
                key={env.id}
                onClick={() => openEnvelope(env)}
                className="bg-[#16060c] border border-rose-900/50 hover:border-rose-600 transition-all rounded-2xl p-6 cursor-pointer text-center space-y-4 group hover:scale-105 duration-200 shadow-xl"
              >
                <div className="w-14 h-14 rounded-2xl bg-rose-950 border border-rose-800 flex items-center justify-center mx-auto text-rose-400 group-hover:scale-110 transition-transform">
                  <Mail className="w-7 h-7" />
                </div>
                <h4 className="text-lg font-playfair font-bold text-white">{env.title}</h4>
                <span className="inline-block text-xs font-semibold px-3 py-1 rounded-full bg-rose-900/30 text-rose-300">
                  {env.opened ? "Opened ✨" : "Tap to Open 🔓"}
                </span>
              </div>
            ))}
          </div>

          {activeEnvelope && (
            <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in duration-200">
              <div className="bg-[#18080e] border border-rose-800/60 rounded-3xl p-8 max-w-md w-full shadow-2xl space-y-6 relative animate-in zoom-in-95 duration-300 text-center">
                <div className="w-12 h-12 rounded-full bg-rose-600/20 border border-rose-500/40 flex items-center justify-center mx-auto text-rose-400">
                  <Heart className="w-6 h-6 fill-rose-500" />
                </div>
                <h4 className="text-xl font-playfair font-bold text-white">{activeEnvelope.title}</h4>
                <p className="font-playfair text-rose-100 text-base leading-relaxed italic">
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

        {/* SECTION: 6 YEARS TIMELINE */}
        <section id="timeline" className="space-y-8">
          <div className="text-center max-w-2xl mx-auto space-y-3">
            <h2 className="text-3xl md:text-4xl font-playfair font-bold text-white">Our 6-Year Love Story</h2>
            <p className="text-sm text-rose-200/75">Click on any year card below to reveal the special memories and feelings from that chapter of our lives together.</p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6 pt-4">
            {milestones.map((m) => (
              <div 
                key={m.year}
                onClick={() => setSelectedMilestone(m)}
                className="bg-[#16060c] border border-rose-900/40 hover:border-rose-600/70 transition-all rounded-2xl p-6 cursor-pointer flex flex-col justify-between shadow-lg group hover:scale-[1.03] active:scale-95 duration-200"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold px-3 py-1 rounded-full bg-rose-950 text-rose-300 border border-rose-800/50">
                      Year {m.year}
                    </span>
                    <Heart className="w-5 h-5 text-rose-500 fill-rose-500/20 group-hover:fill-rose-500 transition-colors" />
                  </div>

                  <h3 className="text-xl font-playfair font-bold text-white group-hover:text-rose-300 transition-colors">{m.title}</h3>
                  <p className="text-xs text-rose-400 font-medium">{m.subtitle}</p>
                  <p className="text-sm text-rose-200/70 line-clamp-3">{m.description}</p>
                </div>

                <div className="pt-6 mt-4 border-t border-rose-950 flex items-center justify-between text-xs font-semibold text-rose-300">
                  <span>{m.highlight}</span>
                  <span className="flex items-center gap-1 text-rose-400 group-hover:translate-x-1 transition-transform">Read more <ChevronRight className="w-3.5 h-3.5" /></span>
                </div>
              </div>
            ))}
          </div>

          {selectedMilestone && (
            <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in duration-200">
              <div className="bg-[#18080e] border border-rose-800/60 rounded-3xl p-8 max-w-lg w-full shadow-2xl space-y-6 relative animate-in zoom-in-95 duration-300">
                <div className="flex items-center justify-between border-b border-rose-900/50 pb-4">
                  <div className="flex items-center gap-2">
                    <span className="px-3 py-1 rounded-full bg-rose-600 text-white text-xs font-bold">Year {selectedMilestone.year}</span>
                    <h3 className="text-xl font-playfair font-bold text-white">{selectedMilestone.title}</h3>
                  </div>
                  <button 
                    onClick={() => setSelectedMilestone(null)}
                    className="w-8 h-8 rounded-full bg-rose-950 text-rose-300 flex items-center justify-center hover:bg-rose-900 transition-colors cursor-pointer"
                  >
                    ✕
                  </button>
                </div>

                <div className="space-y-4">
                  <p className="text-xs uppercase tracking-wider text-rose-400 font-semibold">{selectedMilestone.subtitle}</p>
                  <p className="text-base text-rose-100 leading-relaxed">{selectedMilestone.description}</p>
                  <div className="bg-rose-950/50 border border-rose-900/60 p-4 rounded-xl">
                    <p className="text-xs font-bold text-rose-300 mb-1">Highlight Memory:</p>
                    <p className="text-sm text-rose-200">{selectedMilestone.highlight}</p>
                  </div>
                </div>

                <div className="pt-4 flex justify-end">
                  <button 
                    onClick={() => setSelectedMilestone(null)}
                    className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-rose-600 to-pink-600 text-white font-semibold text-sm shadow-lg hover:brightness-110 active:scale-95 transition-all cursor-pointer"
                  >
                    Close Memory
                  </button>
                </div>
              </div>
            </div>
          )}
        </section>

        {/* SECTION: BOLD LOVE QUIZ */}
        <section id="quiz" className="max-w-3xl mx-auto space-y-8">
          <div className="text-center space-y-3">
            <div className="inline-block px-4 py-1.5 rounded-full bg-rose-600 text-white text-xs font-extrabold uppercase tracking-widest animate-bounce">
              🔥 SPECIAL CHALLENGE 🔥
            </div>
            <h2 className="text-3xl md:text-5xl font-playfair font-extrabold text-white tracking-wide">
              THE BOLD LOVE QUIZ 🎮
            </h2>
            <p className="text-base text-rose-200 font-medium">
              Answer all questions correctly (<span className="text-rose-400 font-bold">Full Marks</span>) to unlock and download your official <span className="text-rose-300 font-bold">Love Certificate</span>!
            </p>
          </div>

          <div className="bg-[#18080f] border-2 border-rose-600/70 rounded-3xl p-8 md:p-10 shadow-2xl space-y-6 relative overflow-hidden">
            <div className="absolute top-0 right-0 w-60 h-60 bg-rose-600/15 rounded-full blur-3xl pointer-events-none" />

            {!quizCompleted ? (
              <div className="space-y-6 relative z-10">
                <div className="flex items-center justify-between text-xs font-extrabold text-rose-300 uppercase tracking-widest border-b border-rose-900/50 pb-3">
                  <span>Question {currentQuizIndex + 1} of {quizQuestions.length}</span>
                  <span>Score: {quizScore} / {quizQuestions.length}</span>
                </div>

                <h3 className="text-2xl font-playfair font-bold text-white">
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
                        className={`w-full p-4 rounded-xl border text-left font-medium transition-all flex items-center justify-center sm:justify-between cursor-pointer text-base ${btnStyle}`}
                      >
                        <span>{option}</span>
                        {selectedQuizAnswer !== null && isCorrect && <span className="text-emerald-400 font-bold">✓ Correct</span>}
                      </button>
                    );
                  })}
                </div>

                {selectedQuizAnswer !== null && (
                  <div className="space-y-4 pt-4 border-t border-rose-950 animate-in fade-in">
                    <p className="text-xs text-rose-300 italic">
                      💡 {quizQuestions[currentQuizIndex].explanation}
                    </p>
                    <button
                      onClick={nextQuizQuestion}
                      className="w-full py-4 rounded-xl font-bold bg-gradient-to-r from-rose-600 to-pink-600 text-white shadow-xl cursor-pointer hover:brightness-110 text-base"
                    >
                      {currentQuizIndex + 1 < quizQuestions.length ? "Next Question ➔" : "Complete Quiz & Check Result 🎉"}
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <div className="text-center space-y-6 py-6 relative z-10 animate-in zoom-in-95 duration-300">
                <div className="w-20 h-20 rounded-full bg-rose-600/20 border border-rose-500/40 flex items-center justify-center mx-auto text-rose-400 animate-bounce">
                  <PartyPopper className="w-10 h-10" />
                </div>
                <h3 className="text-3xl font-playfair font-bold text-white">Quiz Finished! 🎉</h3>
                <p className="text-lg text-rose-200">
                  Your Score: <span className="font-extrabold text-rose-400 text-2xl">{quizScore}</span> / {quizQuestions.length}
                </p>

                {quizScore === quizQuestions.length ? (
                  <div className="bg-emerald-950/60 border border-emerald-500 text-emerald-200 p-5 rounded-2xl space-y-2">
                    <p className="font-bold text-base flex items-center justify-center gap-2">
                      <Unlock className="w-5 h-5 text-emerald-400" /> Full Marks Achieved! Certificate Unlocked! 📜
                    </p>
                    <p className="text-xs text-emerald-300">Scroll down to view and download your official Love Certificate.</p>
                  </div>
                ) : (
                  <div className="bg-rose-950/60 border border-rose-600 text-rose-200 p-5 rounded-2xl space-y-2">
                    <p className="font-bold text-base flex items-center justify-center gap-2">
                      <Lock className="w-5 h-5 text-rose-400" /> Almost there! You need Full Marks ({quizQuestions.length}/{quizQuestions.length}) to unlock the Certificate.
                    </p>
                    <button
                      onClick={() => {
                        setQuizCompleted(false);
                        setCurrentQuizIndex(0);
                        setQuizScore(0);
                        setSelectedQuizAnswer(null);
                      }}
                      className="mt-3 px-6 py-2.5 rounded-xl font-bold bg-rose-600 text-white text-xs tracking-wider uppercase shadow-md cursor-pointer hover:bg-rose-500"
                    >
                      Try Quiz Again 🔄
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        </section>

        {/* SECTION: LOVE CERTIFICATE (LOCKED UNTIL FULL MARKS) */}
        <section id="certificate" className="max-w-3xl mx-auto space-y-8">
          <div className="text-center space-y-3">
            <h2 className="text-3xl md:text-4xl font-playfair font-bold text-white">Official Certificate of Eternal Love</h2>
            <p className="text-sm text-rose-200/75">
              {certificateUnlocked ? "Congratulations! Your certificate is unlocked and ready to download." : "🔒 Complete the Bold Love Quiz above with Full Marks to unlock this certificate!"}
            </p>
          </div>

          <div className="relative">
            {!certificateUnlocked && (
              <div className="absolute inset-0 z-20 bg-[#0d0407]/90 backdrop-blur-md rounded-3xl flex flex-col items-center justify-center p-8 text-center space-y-4 border-2 border-rose-900">
                <div className="w-16 h-16 rounded-full bg-rose-950 border border-rose-700 flex items-center justify-center text-rose-400 shadow-xl animate-pulse">
                  <Lock className="w-8 h-8" />
                </div>
                <h3 className="text-2xl font-playfair font-bold text-white">Certificate is Locked 🔒</h3>
                <p className="text-sm text-rose-200/80 max-w-md">
                  You need to score <span className="text-rose-400 font-bold">Full Marks</span> in the <span className="text-rose-300 font-bold">Bold Love Quiz</span> above to unlock your official 6th Anniversary Love Certificate.
                </p>
                <a 
                  href="#quiz"
                  className="px-6 py-3 rounded-xl font-bold bg-gradient-to-r from-rose-600 to-pink-600 text-white text-xs tracking-wider uppercase shadow-lg hover:brightness-110"
                >
                  Take the Love Quiz Now ➔
                </a>
              </div>
            )}

            <div 
              ref={certificateRef}
              className={`bg-gradient-to-b from-[#1c0810] via-[#140509] to-[#1c0810] border-2 border-rose-600/40 rounded-3xl p-8 md:p-12 shadow-2xl relative overflow-hidden text-center space-y-8 ${!certificateUnlocked ? 'filter blur-sm select-none' : ''}`}
            >
              <div className="absolute top-4 left-4 w-16 h-16 border-t-2 border-l-2 border-rose-500/40 pointer-events-none" />
              <div className="absolute top-4 right-4 w-16 h-16 border-t-2 border-r-2 border-rose-500/40 pointer-events-none" />
              <div className="absolute bottom-4 left-4 w-16 h-16 border-b-2 border-l-2 border-rose-500/40 pointer-events-none" />
              <div className="absolute bottom-4 right-4 w-16 h-16 border-b-2 border-r-2 border-rose-500/40 pointer-events-none" />

              <div className="space-y-3">
                <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-rose-600/20 border border-rose-500/40 text-rose-400 mb-2 animate-bounce">
                  <Award className="w-8 h-8" />
                </div>
                <h3 className="text-2xl md:text-3xl font-playfair font-bold text-rose-300">Certificate of 6th Anniversary</h3>
                <p className="text-xs uppercase tracking-widest text-rose-400 font-semibold">Issued with infinite love and devotion</p>
              </div>

              <div className="py-6 border-y border-rose-900/50 space-y-4 max-w-xl mx-auto">
                <p className="text-sm text-rose-200/80 leading-relaxed">
                  This certifies that on this special day of <span className="text-white font-bold">18/12/2026</span>, we celebrate
                </p>
                <div className="text-3xl md:text-4xl font-playfair font-extrabold text-white">
                  Era <span className="text-rose-500">&</span> Abid
                </div>
                <p className="text-sm text-rose-200/80 leading-relaxed">
                  Having successfully completed <span className="text-rose-300 font-bold">6 glorious years</span> of partnership, laughter, shared dreams, and unconditional love.
                </p>
              </div>

              <div className="flex flex-col sm:flex-row items-center justify-around gap-6 pt-4">
                <div className="text-center">
                  <p className="font-playfair text-xl text-rose-300 italic mb-1">Abid</p>
                  <p className="text-xs text-rose-400 uppercase tracking-widest">Loving Husband</p>
                </div>
                <div className="w-12 h-12 rounded-full bg-rose-600/30 flex items-center justify-center text-rose-300 border border-rose-500/40 animate-pulse">
                  <Heart className="w-6 h-6 fill-rose-500" />
                </div>
                <div className="text-center">
                  <p className="font-playfair text-xl text-rose-300 italic mb-1">Era</p>
                  <p className="text-xs text-rose-400 uppercase tracking-widest">Beloved Wife</p>
                </div>
              </div>
            </div>
          </div>

          {certificateUnlocked && (
            <div className="flex justify-center pt-2 animate-in fade-in duration-500">
              <button 
                onClick={handleDownloadCertificate}
                disabled={isDownloading}
                className="px-8 py-4 rounded-xl font-bold bg-gradient-to-r from-rose-600 to-pink-600 text-white shadow-2xl hover:brightness-110 active:scale-95 transition-all flex items-center gap-2.5 disabled:opacity-50 cursor-pointer text-base"
              >
                <Download className="w-5 h-5" />
                <span>{isDownloading ? "Generating Image..." : "Download Certificate as Image 📥"}</span>
              </button>
            </div>
          )}
        </section>

      </main>

      <footer className="mt-24 border-t border-rose-950 py-8 text-center text-xs text-rose-400/60">
        <p>Made with endless love by Abid for his wonderful wife Era · 6th Anniversary (18/12/2026)</p>
      </footer>

      {/* Level Five - Tumi (Starts at 57s, player auto-hidden) */}
      <div className={showMiniPlayer ? 'fixed bottom-4 right-4 z-40' : 'fixed bottom-0 right-0 w-px h-px opacity-0 pointer-events-none overflow-hidden'}>
        <div className="bg-[#16060c]/95 border border-rose-800/70 rounded-2xl shadow-2xl backdrop-blur-md overflow-hidden w-72">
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
            ref={musicIframeRef}
            width="288"
            height="162"
            src="https://www.youtube.com/embed/NQp3cbSkqbo?autoplay=1&start=57&enablejsapi=1&loop=1&playlist=NQp3cbSkqbo"
            title="Tumi - Level Five"
            allow="autoplay; encrypted-media"
            className="w-full aspect-video border-0"
          />
        </div>
      </div>
    </div>
  );
}
