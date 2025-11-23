import React, { useState, useEffect, useRef } from 'react';
import { initializeApp } from 'firebase/app';
import { 
  getFirestore, 
  collection, 
  addDoc, 
  query, 
  orderBy, 
  onSnapshot, 
  serverTimestamp,
  deleteDoc,
  getDocs,
  writeBatch
} from 'firebase/firestore';
import { 
  getAuth, 
  signInAnonymously, 
  signInWithCustomToken,
  onAuthStateChanged
} from 'firebase/auth';
import { 
  Trophy, 
  RotateCcw, 
  User, 
  CheckCircle, 
  XCircle, 
  Settings, 
  Play,
  Volume2,
  Gamepad,
  Lock,
  Trash2,
  X
} from 'lucide-react';

// Import the functions you need from the SDKs you need
import { initializeApp } from "firebase/app";
// TODO: Add SDKs for Firebase products that you want to use
// https://firebase.google.com/docs/web/setup#available-libraries

// Your web app's Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyDKX-m9TImekQVi0IX74IQztc859n-Me5I",
  authDomain: "hwg7-u03-words.firebaseapp.com",
  projectId: "hwg7-u03-words",
  storageBucket: "hwg7-u03-words.firebasestorage.app",
  messagingSenderId: "776697146714",
  appId: "1:776697146714:web:3ac4a160c524d75ac51763"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
// const appId = 'word-arcade-class-1';

// --- Game Data ---
const GAME_WORDS = [
  { id: 1, word: 'play baseball', image: '⚾', hint: '打棒球' },
  { id: 2, word: 'play basketball', image: '🏀', hint: '打籃球' },
  { id: 3, word: 'listen to music', image: '🎧', hint: '聽音樂' },
  { id: 4, word: 'go jogging', image: '🏃', hint: '去慢跑' },
  { id: 5, word: 'surf the Internet', image: '🌐', hint: '上網' },
  { id: 6, word: 'study English', image: '📚', hint: '讀英文' },
  { id: 7, word: 'watch TV', image: '📺', hint: '看電視' },
  { id: 8, word: 'ride a bike', image: '🚲', hint: '騎腳踏車' },
  { id: 9, word: 'play video games', image: '🎮', hint: '玩電動' },
  { id: 10, word: 'go camping', image: '⛺', hint: '去露營' }
];

// --- Audio System ---
const playSound = (type: 'correct' | 'wrong' | 'spin-clack' | 'win' | 'click' | 'delete') => {
  try {
    const AudioContext = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioContext) return;
    
    const ctx = new AudioContext();
    const now = ctx.currentTime;

    if (type === 'correct') {
      const notes = [523.25, 659.25, 783.99, 1046.50]; 
      notes.forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, now + i * 0.08);
        gain.gain.setValueAtTime(0, now + i * 0.08);
        gain.gain.linearRampToValueAtTime(0.2, now + i * 0.08 + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.08 + 0.3);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + i * 0.08);
        osc.stop(now + i * 0.08 + 0.3);
      });
    } else if (type === 'wrong') {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(150, now);
      osc.frequency.linearRampToValueAtTime(100, now + 0.3);
      gain.gain.setValueAtTime(0.2, now);
      gain.gain.linearRampToValueAtTime(0.01, now + 0.3);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.3);
    } else if (type === 'spin-clack') {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const filter = ctx.createBiquadFilter();
      osc.type = 'square';
      osc.frequency.setValueAtTime(200, now);
      osc.frequency.exponentialRampToValueAtTime(40, now + 0.08); 
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(800, now);
      filter.frequency.linearRampToValueAtTime(100, now + 0.08);
      gain.gain.setValueAtTime(0.2, now);
      gain.gain.exponentialRampToValueAtTime(0.01, now + 0.08);
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.09);
    } else if (type === 'win') {
      const notes = [523.25, 659.25, 783.99, 1046.50, 783.99, 1046.50, 1318.51, 1567.98];
      notes.forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now + i * 0.1);
        gain.gain.setValueAtTime(0.2, now + i * 0.1);
        gain.gain.exponentialRampToValueAtTime(0.01, now + i * 0.1 + 0.3);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + i * 0.1);
        osc.stop(now + i * 0.1 + 0.3);
      });
    } else if (type === 'click') {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(600, now);
      gain.gain.setValueAtTime(0.05, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.05);
    } else if (type === 'delete') {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(100, now);
      osc.frequency.exponentialRampToValueAtTime(10, now + 0.5);
      gain.gain.setValueAtTime(0.3, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.5);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.5);
    }
  } catch (e) {
    console.error("Audio play failed", e);
  }
};

// --- TTS Function ---
const speakWord = (text: string) => {
  if (!('speechSynthesis' in window)) return;
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = 'en-US';
  utterance.rate = 0.8;
  utterance.pitch = 1.1; 
  window.speechSynthesis.speak(utterance);
};

// --- Types ---
type GameState = 'LOGIN' | 'PLAYING' | 'SLOT_MACHINE' | 'SUMMARY' | 'ADMIN';

type StudentResult = {
  id?: string;
  studentId: string;
  totalScore: number;
  correctWords: string[];
  incorrectWords: string[];
  timestamp: any;
};

// --- Components ---

// 1. Slot Machine Component
const SlotMachine = ({ onComplete }: { onComplete: (score: number) => void }) => {
  const [spinning, setSpinning] = useState(false);
  const [reels, setReels] = useState(['❓', '❓', '❓']);
  const [message, setMessage] = useState('PRESS SPIN!');
  const symbols = ['💎', '7️⃣', '🔔', '🍒', '🍇', '🍋'];
  const intervalRef = useRef<any>(null);

  const spin = () => {
    if (spinning) return;
    setSpinning(true);
    setMessage('GOOD LUCK!');
    
    let count = 0;
    intervalRef.current = setInterval(() => {
      playSound('spin-clack');
      setReels([
        symbols[Math.floor(Math.random() * symbols.length)],
        symbols[Math.floor(Math.random() * symbols.length)],
        symbols[Math.floor(Math.random() * symbols.length)],
      ]);
      count++;
      if (count > 30) { 
        clearInterval(intervalRef.current);
        finalizeSpin();
      }
    }, 80);
  };

  const finalizeSpin = () => {
    const finalReels = [
      symbols[Math.floor(Math.random() * symbols.length)],
      symbols[Math.floor(Math.random() * symbols.length)],
      symbols[Math.floor(Math.random() * symbols.length)],
    ];
    setReels(finalReels);
    setSpinning(false);

    let points = 0;
    const [r1, r2, r3] = finalReels;
    
    if (r1 === r2 && r2 === r3) {
      points = 1000;
      setMessage('JACKPOT! +1000');
      playSound('win');
    } else if (r1 === r2 || r2 === r3 || r1 === r3) {
      points = 200;
      setMessage('NICE PAIR! +200');
      playSound('win');
    } else {
      points = 50;
      setMessage('KEEP GOING! +50');
      playSound('correct');
    }

    setTimeout(() => {
      onComplete(points);
    }, 3000);
  };

  useEffect(() => {
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, []);

  return (
    <div className="flex flex-col items-center justify-center p-8 bg-purple-900/95 border-4 border-yellow-400 rounded-3xl shadow-[0_0_50px_rgba(234,179,8,0.5)] backdrop-blur-md animate-zoom-in">
      <div className="text-5xl font-black text-transparent bg-clip-text bg-gradient-to-b from-yellow-300 to-yellow-600 mb-8 drop-shadow-sm tracking-wider" style={{ textShadow: '0 0 10px rgba(255,215,0,0.5)' }}>
        LUCKY 777
      </div>
      
      <div className="flex gap-4 mb-8 bg-black/50 p-6 rounded-2xl border-4 border-purple-500 shadow-inner">
        {reels.map((symbol, i) => (
          <div key={i} className="w-20 h-24 sm:w-24 sm:h-32 bg-white rounded-xl flex items-center justify-center text-5xl sm:text-6xl border-b-8 border-gray-300 shadow-lg transform transition-transform">
            {symbol}
          </div>
        ))}
      </div>
      <div className="text-2xl text-yellow-300 font-bold mb-8 h-8 text-center animate-pulse">
        {message}
      </div>
      <button
        onClick={spin}
        disabled={spinning}
        className={`relative group px-12 py-4 rounded-full text-3xl font-black text-white shadow-xl transform transition-all 
          ${spinning ? 'bg-gray-600 cursor-not-allowed grayscale' : 'bg-gradient-to-b from-red-500 to-red-700 hover:scale-110 active:scale-95 border-b-8 border-red-900'}`}
      >
        <div className="absolute inset-0 bg-white/20 rounded-full opacity-0 group-hover:opacity-100 transition-opacity" />
        {spinning ? 'SPINNING...' : 'SPIN! 🎰'}
      </button>
    </div>
  );
};

// 2. Spelling Game Component
const SpellingGame = ({ 
  wordData, 
  onCorrect 
}: { 
  wordData: { id: number, word: string, image: string, hint: string }, 
  onCorrect: (wasFirstTry: boolean) => void 
}) => {
  const [pool, setPool] = useState<{char: string, id: number}[]>([]);
  const [slots, setSlots] = useState<( {char: string, sourceId: number} | null )[]>([]);
  const [attempts, setAttempts] = useState(0);
  const [shake, setShake] = useState(false);
  const [isSpace, setIsSpace] = useState<boolean[]>([]);

  useEffect(() => {
    const chars = wordData.word.split('');
    const spaceIndices = chars.map(c => c === ' ');
    setIsSpace(spaceIndices);
    const letterObjs = chars.map((char, i) => ({ char, id: i })).filter(item => item.char !== ' ');
    const shuffled = [...letterObjs].sort(() => Math.random() - 0.5);
    setPool(shuffled);
    setSlots(chars.map(c => c === ' ' ? { char: ' ', sourceId: -1 } : null));
    setAttempts(0);
  }, [wordData]);

  const moveToSlot = (charObj: {char: string, id: number}) => {
    playSound('click');
    const firstEmptyIndex = slots.findIndex((s, i) => s === null && !isSpace[i]);
    if (firstEmptyIndex !== -1) {
      const newSlots = [...slots];
      newSlots[firstEmptyIndex] = { char: charObj.char, sourceId: charObj.id };
      setSlots(newSlots);
    }
  };

  const returnToPool = (slotIndex: number) => {
    if (isSpace[slotIndex]) return;
    playSound('click');
    const newSlots = [...slots];
    newSlots[slotIndex] = null;
    setSlots(newSlots);
  };

  const currentWord = slots.map(s => s ? s.char : '').join('');
  const isFull = slots.every((s, i) => isSpace[i] || s !== null);

  const handleCheck = () => {
    if (currentWord.toLowerCase() === wordData.word.toLowerCase()) {
      playSound('correct'); 
      onCorrect(attempts === 0);
    } else {
      playSound('wrong');
      setShake(true);
      setAttempts(prev => prev + 1);
      setTimeout(() => setShake(false), 500);
      const resetSlots = slots.map((s, i) => isSpace[i] ? s : null);
      setSlots(resetSlots);
    }
  };

  return (
    <div className="flex flex-col items-center max-w-4xl mx-auto w-full px-4">
      <div className="bg-white/90 backdrop-blur-md p-6 rounded-3xl shadow-xl mb-8 flex flex-col items-center border-b-8 border-blue-200 w-full max-w-md animate-fade-in-up relative">
        <button 
          onClick={() => speakWord(wordData.word)}
          className="absolute top-4 right-4 bg-blue-100 p-3 rounded-full text-blue-600 hover:bg-blue-200 hover:scale-110 transition-all shadow-sm"
          title="Listen"
        >
          <Volume2 size={28} />
        </button>
        <div className="text-8xl mb-4 animate-bounce-slow">{wordData.image}</div>
        <div className="bg-blue-100 text-blue-800 px-6 py-2 rounded-full font-bold text-xl shadow-inner">
          {wordData.hint}
        </div>
      </div>

      <div className={`flex flex-wrap justify-center gap-2 mb-8 p-4 rounded-xl transition-all duration-300 ${shake ? 'animate-shake bg-red-100/50' : ''}`}>
        {slots.map((slot, i) => {
          if (isSpace[i]) { return <div key={i} className="w-4 sm:w-8" />; }
          return (
            <button
              key={i}
              onClick={() => slot && returnToPool(i)}
              className={`w-10 h-12 sm:w-14 sm:h-16 rounded-lg flex items-center justify-center text-2xl sm:text-3xl font-bold transition-all transform shadow-sm
                ${slot ? 'bg-orange-500 text-white border-b-4 border-orange-700 hover:-translate-y-1' : 'bg-white/40 border-2 border-dashed border-white text-transparent'}`}
            >
              {slot?.char}
            </button>
          );
        })}
      </div>

      <div className="flex flex-wrap justify-center gap-2 sm:gap-3 mb-8 max-w-2xl bg-black/20 p-6 rounded-2xl">
        {pool.map((item) => {
          const isUsed = slots.some(s => s?.sourceId === item.id);
          return (
            <button
              key={item.id}
              onClick={() => !isUsed && moveToSlot(item)}
              disabled={isUsed}
              className={`w-10 h-12 sm:w-12 sm:h-14 rounded-lg flex items-center justify-center text-xl sm:text-2xl font-bold shadow-md transition-all border-b-4 duration-200
                ${isUsed ? 'opacity-0 scale-50' : 'bg-blue-500 text-white border-blue-700 hover:bg-blue-400 hover:-translate-y-1 active:translate-y-1'}`}
            >
              {item.char}
            </button>
          );
        })}
      </div>

      <button
        onClick={handleCheck}
        disabled={!isFull}
        className={`px-16 py-4 rounded-full text-2xl font-black shadow-xl transition-all transform
          ${isFull ? 'bg-green-500 hover:bg-green-400 text-white border-b-8 border-green-700 hover:scale-105 active:scale-95 active:border-b-0 active:translate-y-2' : 'bg-gray-400 text-gray-200 border-b-8 border-gray-500 cursor-not-allowed grayscale'}`}
      >
        檢查 CHECK
      </button>
    </div>
  );
};

// --- Main App Component ---
export default function App() {
  const [user, setUser] = useState<any>(null);
  const [gameState, setGameState] = useState<GameState>('LOGIN');
  
  const [studentId, setStudentId] = useState('');
  const [currentWordIndex, setCurrentWordIndex] = useState(0);
  const [score, setScore] = useState(0);
  const [mistakes, setMistakes] = useState<Set<number>>(new Set());
  const [adminRecords, setAdminRecords] = useState<StudentResult[]>([]);

  // UI State for Modals
  const [showAdminLogin, setShowAdminLogin] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [adminPassword, setAdminPassword] = useState('');
  const [loginError, setLoginError] = useState('');

  useEffect(() => {
    const initAuth = async () => {
      if (typeof __initial_auth_token !== 'undefined' && __initial_auth_token) {
        await signInWithCustomToken(auth, __initial_auth_token);
      } else {
        await signInAnonymously(auth);
      }
    };
    initAuth();
    const unsubscribe = onAuthStateChanged(auth, setUser);
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    if (!user) return;
    const q = query(
      collection(db, 'artifacts', appId, 'public', 'data', 'game_results'), 
      orderBy('timestamp', 'desc')
    );
    
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const records = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as StudentResult));
      setAdminRecords(records);
    }, (error) => {
      console.error("Error fetching records:", error);
    });
    return () => unsubscribe();
  }, [user]);

  const handleStartGame = () => {
    if (!studentId.trim()) {
      // Replaced alert with simple setStudentId logic or UI feedback? 
      // Let's use the input shake or just do nothing if empty, or simple red border.
      // For simplicity in this V7, just return.
      return; 
    }
    playSound('click');
    setScore(0);
    setCurrentWordIndex(0);
    setMistakes(new Set());
    setGameState('PLAYING');
  };

  const handleWordCorrect = (firstTry: boolean) => {
    if (!firstTry) {
      setMistakes(prev => new Set(prev).add(GAME_WORDS[currentWordIndex].id));
    }
    setTimeout(() => {
        setGameState('SLOT_MACHINE');
    }, 1500);
  };

  const handleSlotComplete = (points: number) => {
    setScore(prev => prev + points);
    if (currentWordIndex < GAME_WORDS.length - 1) {
      setCurrentWordIndex(prev => prev + 1);
      setGameState('PLAYING');
    } else {
      finishGame(score + points);
    }
  };

  const finishGame = async (finalScore: number) => {
    setGameState('SUMMARY');
    playSound('win');
    
    const correctWordsList = GAME_WORDS.filter(w => !mistakes.has(w.id)).map(w => w.word);
    const incorrectWordsList = GAME_WORDS.filter(w => mistakes.has(w.id)).map(w => w.word);

    if (user && studentId) {
      try {
        await addDoc(collection(db, 'artifacts', appId, 'public', 'data', 'game_results'), {
          studentId,
          totalScore: finalScore,
          correctWords: correctWordsList,
          incorrectWords: incorrectWordsList,
          timestamp: serverTimestamp()
        });
      } catch (e) {
        console.error("Error saving score", e);
      }
    }
  };

  const restart = () => {
    playSound('click');
    setStudentId('');
    setGameState('LOGIN');
  };

  // --- New Admin Login Logic ---
  const handleAdminLoginSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (adminPassword === "1234") {
      playSound('correct');
      setGameState('ADMIN');
      setShowAdminLogin(false);
      setAdminPassword('');
      setLoginError('');
    } else {
      playSound('wrong');
      setLoginError('密碼錯誤 (Wrong Password)');
    }
  };

  const clearAllRecords = async () => {
    setShowDeleteConfirm(false);
    playSound('delete');
    try {
      const q = query(collection(db, 'artifacts', appId, 'public', 'data', 'game_results'));
      const snapshot = await getDocs(q);
      const batch = writeBatch(db);
      snapshot.docs.forEach((doc) => {
        batch.delete(doc.ref);
      });
      await batch.commit();
    } catch (e) {
      console.error("Error deleting", e);
    }
  };

  const renderLogin = () => (
    <div className="flex flex-col items-center justify-center min-h-screen p-4 relative z-10">
      <div className="bg-white/95 backdrop-blur-xl p-10 rounded-3xl shadow-2xl max-w-md w-full text-center border-8 border-blue-400 animate-bounce-in">
        <div className="mb-6 inline-block p-4 bg-blue-100 rounded-full text-blue-500">
          <Gamepad size={48} />
        </div>
        <h1 className="text-5xl font-black text-transparent bg-clip-text bg-gradient-to-r from-blue-600 to-purple-600 mb-2 tracking-tight">
          WORD<br/>ARCADE
        </h1>
        <p className="text-gray-500 mb-8 font-bold tracking-wide uppercase">Interactive Learning Game</p>
        
        <div className="space-y-6">
          <div className="relative group">
            <User className="absolute left-4 top-4 text-gray-400 group-focus-within:text-blue-500 transition-colors" size={24} />
            <input
              type="text"
              placeholder="輸入學號 Enter ID"
              className="w-full pl-12 pr-4 py-4 rounded-xl border-4 border-gray-100 focus:border-blue-400 focus:ring-4 focus:ring-blue-100 transition-all text-xl font-bold text-gray-700 outline-none bg-gray-50"
              value={studentId}
              onChange={(e) => setStudentId(e.target.value)}
            />
          </div>
          
          <button
            onClick={handleStartGame}
            className="w-full bg-gradient-to-r from-blue-500 to-indigo-600 hover:from-blue-600 hover:to-indigo-700 text-white font-black py-4 rounded-xl shadow-lg transform transition-all hover:scale-105 active:scale-95 flex items-center justify-center gap-3 text-2xl border-b-4 border-blue-800"
          >
            <Play size={28} fill="currentColor" />
            START
          </button>

          <div className="pt-6 mt-2 border-t border-gray-100">
            <button
              onClick={() => { playSound('click'); setShowAdminLogin(true); }}
              className="text-gray-400 hover:text-blue-500 text-sm flex items-center justify-center gap-2 mx-auto font-bold transition-colors group"
            >
              <Lock size={16} className="group-hover:text-blue-500" />
              TEACHER ADMIN
            </button>
          </div>
        </div>
      </div>

      {/* Admin Login Modal */}
      {showAdminLogin && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="bg-white rounded-2xl shadow-2xl p-8 max-w-sm w-full animate-zoom-in border-4 border-gray-200">
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-xl font-bold text-gray-700 flex items-center gap-2">
                <Lock size={20} /> Teacher Access
              </h3>
              <button onClick={() => setShowAdminLogin(false)} className="text-gray-400 hover:text-red-500">
                <X size={24} />
              </button>
            </div>
            <form onSubmit={handleAdminLoginSubmit}>
              <input
                type="password"
                placeholder="Password"
                autoFocus
                className={`w-full px-4 py-3 rounded-xl border-2 outline-none text-lg mb-2 ${loginError ? 'border-red-500 bg-red-50' : 'border-gray-300 focus:border-blue-500'}`}
                value={adminPassword}
                onChange={(e) => setAdminPassword(e.target.value)}
              />
              {loginError && <p className="text-red-500 text-sm font-bold mb-4">{loginError}</p>}
              <button
                type="submit"
                className="w-full bg-gray-800 hover:bg-gray-900 text-white font-bold py-3 rounded-xl transition-all"
              >
                Login
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );

  const renderPlaying = () => (
    <div className="min-h-screen flex flex-col p-4 relative z-10">
      <div className="flex justify-between items-center mb-6 bg-black/60 p-4 rounded-2xl shadow-lg max-w-4xl mx-auto w-full backdrop-blur-md border border-white/20 text-white">
        <div className="flex items-center gap-2 px-2">
          <div className="bg-blue-500 p-2 rounded-lg">
            <User size={20} />
          </div>
          <span className="font-bold tracking-wider">{studentId}</span>
        </div>
        <div className="flex items-center gap-3 bg-black/40 px-6 py-2 rounded-xl border border-yellow-500/50">
          <Trophy className="text-yellow-400" fill="currentColor" />
          <span className="font-black text-2xl text-yellow-400 tracking-widest">{score.toString().padStart(4, '0')}</span>
        </div>
        <div className="bg-white/20 px-4 py-1 rounded-full text-sm font-bold">
          LEVEL {currentWordIndex + 1} / {GAME_WORDS.length}
        </div>
      </div>
      <div className="flex-1 flex items-center justify-center">
        <SpellingGame
          wordData={GAME_WORDS[currentWordIndex]}
          onCorrect={handleWordCorrect}
        />
      </div>
    </div>
  );

  const renderSummary = () => {
    const correctCount = GAME_WORDS.length - mistakes.size;
    const incorrectCount = mistakes.size;
    return (
      <div className="min-h-screen flex items-center justify-center p-4 relative z-10">
        <div className="bg-white/95 backdrop-blur-xl rounded-[2rem] shadow-2xl overflow-hidden max-w-lg w-full border-8 border-yellow-400 animate-zoom-in">
          <div className="bg-yellow-400 p-8 text-center border-b-8 border-yellow-500">
            <h2 className="text-5xl font-black text-white drop-shadow-md mb-2">GAME OVER</h2>
            <p className="text-yellow-800 font-bold text-lg opacity-75">Outstanding Performance!</p>
          </div>
          <div className="p-8 space-y-8">
            <div className="text-center bg-gray-50 rounded-2xl p-6 border-2 border-dashed border-gray-200">
              <p className="text-gray-400 text-sm uppercase tracking-widest font-bold mb-2">Final Score</p>
              <p className="text-7xl font-black text-transparent bg-clip-text bg-gradient-to-b from-yellow-400 to-orange-500">{score}</p>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="bg-green-50 p-4 rounded-2xl border-2 border-green-100">
                <div className="flex items-center gap-2 mb-3 text-green-600 font-bold">
                  <CheckCircle size={24} />
                  <span>Perfect ({correctCount})</span>
                </div>
                <div className="flex flex-wrap gap-2">
                  {GAME_WORDS.filter(w => !mistakes.has(w.id)).map(w => (
                    <span key={w.id} className="w-8 h-8 flex items-center justify-center bg-white rounded-lg shadow-sm text-lg" title={w.word}>
                      {w.image}
                    </span>
                  ))}
                </div>
              </div>
              <div className="bg-red-50 p-4 rounded-2xl border-2 border-red-100">
                <div className="flex items-center gap-2 mb-3 text-red-600 font-bold">
                  <XCircle size={24} />
                  <span>Retried ({incorrectCount})</span>
                </div>
                <div className="flex flex-wrap gap-2">
                  {GAME_WORDS.filter(w => mistakes.has(w.id)).map(w => (
                    <span key={w.id} className="w-8 h-8 flex items-center justify-center bg-white rounded-lg shadow-sm text-lg" title={w.word}>
                      {w.image}
                    </span>
                  ))}
                </div>
              </div>
            </div>
            <button
              onClick={restart}
              className="w-full bg-blue-500 hover:bg-blue-600 text-white font-black py-4 rounded-xl shadow-lg border-b-4 border-blue-700 active:border-b-0 active:translate-y-1 transition-all flex items-center justify-center gap-2 text-xl"
            >
              <RotateCcw size={24} />
              PLAY AGAIN
            </button>
          </div>
        </div>
      </div>
    );
  };

  const renderAdmin = () => (
    <div className="min-h-screen bg-gray-100 p-4 md:p-8 relative z-10">
      <div className="max-w-6xl mx-auto">
        <div className="flex justify-between items-center mb-8">
          <h1 className="text-3xl font-black text-gray-800 flex items-center gap-3">
            <div className="bg-blue-600 text-white p-2 rounded-lg">
              <Settings size={24} />
            </div>
            Teacher Dashboard
          </h1>
          <div className="flex gap-2">
             <button
              onClick={() => setShowDeleteConfirm(true)}
              className="bg-red-50 px-6 py-3 rounded-xl shadow-sm text-red-600 hover:bg-red-100 border border-red-200 font-bold transition-all flex items-center gap-2"
            >
              <Trash2 size={18} />
              Clear Data
            </button>
            <button
              onClick={() => { playSound('click'); setGameState('LOGIN'); }}
              className="bg-white px-6 py-3 rounded-xl shadow-md text-gray-600 hover:text-blue-600 font-bold hover:shadow-lg transition-all"
            >
              Exit Dashboard
            </button>
          </div>
        </div>

        <div className="bg-white rounded-2xl shadow-xl overflow-hidden border border-gray-200">
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead className="bg-gray-50 border-b-2 border-gray-100">
                <tr>
                  <th className="px-6 py-4 font-bold text-gray-400 uppercase tracking-wider text-sm">Time</th>
                  <th className="px-6 py-4 font-bold text-gray-400 uppercase tracking-wider text-sm">Student ID</th>
                  <th className="px-6 py-4 font-bold text-gray-400 uppercase tracking-wider text-sm">Score</th>
                  <th className="px-6 py-4 font-bold text-gray-400 uppercase tracking-wider text-sm">Performance</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {adminRecords.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="px-6 py-12 text-center text-gray-400 font-medium">
                      No game records yet.
                    </td>
                  </tr>
                ) : (
                  adminRecords.map((record) => (
                    <tr key={record.id} className="hover:bg-blue-50/50 transition-colors">
                      <td className="px-6 py-4 text-sm text-gray-500 font-medium">
                        {record.timestamp?.seconds 
                          ? new Date(record.timestamp.seconds * 1000).toLocaleString('zh-TW', { hour12: false, month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' }) 
                          : 'Just now'}
                      </td>
                      <td className="px-6 py-4 font-bold text-gray-800 text-lg">{record.studentId}</td>
                      <td className="px-6 py-4">
                        <span className="inline-block bg-yellow-100 text-yellow-700 px-3 py-1 rounded-full font-bold">
                          {record.totalScore}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex flex-col gap-2">
                          <div className="flex items-center gap-2 text-sm">
                            <CheckCircle size={16} className="text-green-500" />
                            <span className="text-gray-600 w-16">Correct:</span>
                            <div className="flex-1 flex flex-wrap gap-1">
                              {record.correctWords.map((w, i) => (
                                <span key={i} className="px-2 py-0.5 bg-green-50 text-green-700 text-xs rounded border border-green-100 truncate max-w-[100px]">{w}</span>
                              ))}
                            </div>
                          </div>
                          {record.incorrectWords.length > 0 && (
                            <div className="flex items-center gap-2 text-sm">
                              <XCircle size={16} className="text-red-500" />
                              <span className="text-gray-600 w-16">Retried:</span>
                              <div className="flex-1 flex flex-wrap gap-1">
                                {record.incorrectWords.map((w, i) => (
                                  <span key={i} className="px-2 py-0.5 bg-red-50 text-red-700 text-xs rounded border border-red-100 truncate max-w-[100px]">{w}</span>
                                ))}
                              </div>
                            </div>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Delete Confirmation Modal */}
        {showDeleteConfirm && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
            <div className="bg-white rounded-2xl shadow-2xl p-8 max-w-md w-full animate-zoom-in">
              <h3 className="text-xl font-bold text-red-600 mb-2 flex items-center gap-2">
                <Trash2 /> Clear All Data?
              </h3>
              <p className="text-gray-600 mb-6">
                確定要刪除所有學生紀錄嗎？此動作無法復原。<br/>
                Are you sure you want to delete ALL records?
              </p>
              <div className="flex gap-3">
                <button 
                  onClick={() => setShowDeleteConfirm(false)}
                  className="flex-1 px-4 py-2 rounded-xl border-2 border-gray-200 font-bold text-gray-600 hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button 
                  onClick={clearAllRecords}
                  className="flex-1 px-4 py-2 rounded-xl bg-red-500 hover:bg-red-600 text-white font-bold"
                >
                  Delete All
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );

  return (
    <div className="font-sans min-h-screen overflow-hidden relative">
      <div 
        className="absolute inset-0 z-0 bg-cover bg-center opacity-80"
        style={{
          backgroundImage: `url('https://images.unsplash.com/photo-1550745165-9bc0b252726f?q=80&w=2070&auto=format&fit=crop')`,
          filter: 'blur(4px) brightness(0.7)'
        }}
      />
      <div className="absolute inset-0 z-0 bg-gradient-to-br from-indigo-900/50 via-purple-900/50 to-black/50" />
      <style>{`
        @keyframes shake {
          0%, 100% { transform: translateX(0); }
          25% { transform: translateX(-8px); }
          75% { transform: translateX(8px); }
        }
        .animate-shake { animation: shake 0.4s ease-in-out; }
        @keyframes bounce-slow {
          0%, 100% { transform: translateY(0); }
          50% { transform: translateY(-10px); }
        }
        .animate-bounce-slow { animation: bounce-slow 3s infinite ease-in-out; }
        @keyframes zoom-in {
          from { opacity: 0; transform: scale(0.9); }
          to { opacity: 1; transform: scale(1); }
        }
        .animate-zoom-in { animation: zoom-in 0.4s cubic-bezier(0.175, 0.885, 0.32, 1.275); }
        @keyframes bounce-in {
          0% { opacity: 0; transform: scale(0.3); }
          50% { opacity: 1; transform: scale(1.05); }
          70% { transform: scale(0.9); }
          100% { transform: scale(1); }
        }
        .animate-bounce-in { animation: bounce-in 0.6s cubic-bezier(0.215, 0.610, 0.355, 1.000); }
        @keyframes fade-in-up {
          from { opacity: 0; transform: translateY(20px); }
          to { opacity: 1; transform: translateY(0); }
        }
        .animate-fade-in-up { animation: fade-in-up 0.5s ease-out; }
      `}</style>
      {gameState === 'LOGIN' && renderLogin()}
      {gameState === 'PLAYING' && renderPlaying()}
      {gameState === 'SLOT_MACHINE' && (
        <div className="fixed inset-0 bg-black/80 z-50 flex items-center justify-center p-4 backdrop-blur-sm transition-opacity duration-300">
          <div className="w-full max-w-2xl">
            <SlotMachine onComplete={handleSlotComplete} />
          </div>
        </div>
      )}
      {gameState === 'SUMMARY' && renderSummary()}
      {gameState === 'ADMIN' && renderAdmin()}
    </div>
  );
}