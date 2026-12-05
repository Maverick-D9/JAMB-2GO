import { useState, useEffect, useRef } from "react";
import io from "socket.io-client";
import { motion, AnimatePresence } from "framer-motion";
import { VITALS } from "../config/vitals";
import MathText from "../components/MathText";

const socket = io.connect(VITALS.SYSTEM.API_BASE);

const CHESS_COLORS = {
  "♞": "#FACC15",
  "♜": "#FFFFFF",
  "♛": "#FACC15",
  "♟️": "#FFFFFF",
  "♔": "#FB7185",
  "♟": "#FFFFFF",
};
const LEFT_DOODLES = [
  { icon: "♞", top: "6%", left: "4%", size: 68, color: "#FACC15" },
  { icon: "⚔️", top: "18%", left: "12%", size: 32, color: "#FFFFFF" },
  { icon: "♜", top: "30%", left: "3%", size: 72, color: "#FFFFFF" },
  { icon: "✦", top: "42%", left: "14%", size: 26, color: "#A5B4FC" },
  { icon: "♛", top: "52%", left: "6%", size: 62, color: "#FACC15" },
  { icon: "ᚱ", top: "64%", left: "15%", size: 28, color: "#A5B4FC" },
  { icon: "♟️", top: "74%", left: "4%", size: 52, color: "#FFFFFF" },
  { icon: "⚡", top: "84%", left: "11%", size: 30, color: "#FACC15" },
  { icon: "♔", top: "90%", left: "6%", size: 48, color: "#FB7185" },
  { icon: "🔮", top: "12%", left: "18%", size: 28, color: "#C4B5FD" },
];
const RIGHT_DOODLES = [
  { icon: "♜", top: "6%", left: "92%", size: 72, color: "#FFFFFF" },
  { icon: "ᚠ", top: "16%", left: "85%", size: 28, color: "#A5B4FC" },
  { icon: "⚔️", top: "26%", left: "93%", size: 32, color: "#FFFFFF" },
  { icon: "♞", top: "38%", left: "84%", size: 60, color: "#FACC15" },
  { icon: "✧", top: "48%", left: "94%", size: 26, color: "#A5B4FC" },
  { icon: "♛", top: "58%", left: "86%", size: 64, color: "#FACC15" },
  { icon: "🗡️", top: "68%", left: "93%", size: 32, color: "#FFFFFF" },
  { icon: "♟️", top: "78%", left: "84%", size: 50, color: "#FFFFFF" },
  { icon: "♔", top: "88%", left: "93%", size: 52, color: "#FB7185" },
  { icon: "🌀", top: "92%", left: "85%", size: 30, color: "#C4B5FD" },
];

function FloatingDoodles() {
  const all = [...LEFT_DOODLES, ...RIGHT_DOODLES];
  return (
    <div className="absolute inset-0 overflow-visible pointer-events-none z-[1]">
      {all.map((d, i) => {
        const isChess = ["♞", "♜", "♛", "♟️", "♔"].includes(d.icon);
        return (
          <motion.span
            key={i}
            className="absolute select-none"
            style={{
              left: d.left,
              top: d.top,
              fontSize: d.size,
              lineHeight: 1,
              color: d.color,
              opacity: isChess ? 0.95 : 0.6,
              textShadow: isChess
                ? `0 0 16px ${d.color}, 0 0 36px ${d.color}88, 0 4px 0 rgba(0,0,0,0.6)`
                : "0 0 12px rgba(165,180,252,0.7)",
              WebkitTextStroke: isChess ? "1px rgba(0,0,0,0.4)" : "0px",
              filter: "drop-shadow(0 8px 16px rgba(0,0,0,0.6))",
            }}
            animate={{
              y: [0, -22, 0],
              opacity: isChess ? [0.85, 1, 0.85] : [0.45, 0.65, 0.45],
              rotate: [0, 10, -8, 0],
            }}
            transition={{
              duration: 6 + (i % 5),
              repeat: Infinity,
              ease: "easeInOut",
              delay: i * 0.3,
            }}
          >
            {d.icon}
          </motion.span>
        );
      })}
    </div>
  );
}

function PortalBackground() {
  return (
    <>
      <motion.div
        className="absolute left-1/2 top-[38%] -translate-x-1/2 -translate-y-1/2 w-[700px] h-[700px] rounded-full pointer-events-none"
        style={{
          background:
            "radial-gradient(circle, #7F1D1D 0%, #4C1D95 45%, transparent 70%)",
          filter: "blur(60px)",
        }}
        animate={{ scale: [1, 1.18, 1], opacity: [0.55, 0.85, 0.55] }}
        transition={{ duration: 5, repeat: Infinity, ease: "easeInOut" }}
      />
      <motion.div
        className="absolute left-1/2 top-[38%] -translate-x-1/2 -translate-y-1/2 w-[360px] h-[360px] rounded-full pointer-events-none"
        style={{
          background: "radial-gradient(circle, #EF4444 0%, transparent 70%)",
          filter: "blur(40px)",
        }}
        animate={{ opacity: [0.2, 0.45, 0.2], scale: [1, 1.1, 1] }}
        transition={{ duration: 3, repeat: Infinity, ease: "easeInOut" }}
      />
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            "radial-gradient(ellipse at center, transparent 35%, rgba(0,0,0,0.65) 100%)",
        }}
      />
    </>
  );
}

// --- CALCULATOR: same logic as CBTExam.jsx ---
function DuelCalculator({ calcVal, setCalcVal, onClose }) {
  const press = (c) => {
    if (c === "=") {
      try {
        setCalcVal(String(Function('"use strict";return (' + calcVal + ")")()));
      } catch {
        setCalcVal("Error");
      }
    } else setCalcVal((v) => (v === "Error" ? c : v + c));
  };
  return (
    <div className="fixed z-[1000] left-3 right-3 bottom-3 sm:left-auto sm:right-4 sm:bottom-4 sm:w-[320px]">
      <div className="bg-[#121A2E] border border-white/20 rounded-[18px] p-3 shadow-2xl shadow-black/60">
        <div className="flex justify-between items-center mb-2">
          <span className="text-white text-[12px] font-extrabold">
            🧮 CALCULATOR
          </span>
          <button
            onClick={onClose}
            className="w-7 h-7 rounded-full bg-white/10 text-white text-[12px]"
          >
            ✕
          </button>
        </div>
        <input
          value={calcVal}
          onChange={(e) => setCalcVal(e.target.value)}
          className="w-full p-2.5 mb-2 border border-white/10 rounded-lg bg-[#020617] text-white text-[16px] text-right font-bold outline-none"
          placeholder="0"
        />
        <div className="grid grid-cols-4 gap-1.5">
          {[
            "7",
            "8",
            "9",
            "/",
            "4",
            "5",
            "6",
            "*",
            "1",
            "2",
            "3",
            "-",
            "0",
            ".",
            "=",
            "+",
          ].map((c) => (
            <button
              key={c}
              onClick={() => press(c)}
              className="p-2.5 rounded-lg border border-white/10 bg-[#141E2F] text-white text-[14px] active:scale-95"
            >
              {c}
            </button>
          ))}
          <button
            onClick={() => setCalcVal("")}
            className="col-span-4 p-2 bg-red-500 text-white rounded-lg font-bold text-[12px]"
          >
            Clear
          </button>
        </div>
      </div>
    </div>
  );
}

export default function DuelArena() {
  const [username] = useState(() => {
    try {
      return (
        JSON.parse(localStorage.getItem("jambite_user") || "null")?.username ||
        ""
      );
    } catch {
      return "";
    }
  });
  const [state, setState] = useState("lobby");
  const [opponent, setOpponent] = useState("");
  const [duelId, setDuelId] = useState("");
  const duelIdRef = useRef("");
  const [q, setQ] = useState(null);
  const [qNumber, setQNumber] = useState(0);
  const [selected, setSelected] = useState(null);
  const [feedback, setFeedback] = useState(null);
  const [myScore, setMyScore] = useState(0);
  const [oppScore, setOppScore] = useState(0);
  const [timer, setTimer] = useState(30);
  const [expiresAt, setExpiresAt] = useState(null);
  const [result, setResult] = useState(null);
  const [toast, setToast] = useState(null);
  const [history, setHistory] = useState([]);
  const [duelPoints, setDuelPoints] = useState(0);
  const [duelStats, setDuelStats] = useState({
    duelWins: 0,
    duelLosses: 0,
    duelDraws: 0,
  });
  const [leaderboard, setLeaderboard] = useState([]);
  const [chatMessages, setChatMessages] = useState([]);
  const [chatInput, setChatInput] = useState("");
  const [chatOpen, setChatOpen] = useState(false);
  const chatEndRef = useRef(null);
  const [subject, setSubject] = useState("english");
  const [duelSubject, setDuelSubject] = useState("english");

  // --- NEW: ARENA LIVE LIST + CALCULATOR ---
  const [arenaOnline, setArenaOnline] = useState([]);
  const [showCalc, setShowCalc] = useState(false);
  const [calcVal, setCalcVal] = useState("");

  const refreshDuelData = () => {
    fetch(`${VITALS.SYSTEM.API_BASE}/api/duel/rank/${username}`)
      .then((r) => r.json())
      .then((d) => {
        setDuelPoints(d.duelPoints || 0);
        setDuelStats(d);
      })
      .catch(() => {});
    fetch(`${VITALS.SYSTEM.API_BASE}/api/duel/leaderboard`)
      .then((r) => r.json())
      .then((d) => setLeaderboard(Array.isArray(d) ? d : []))
      .catch(() => {});
  };

  useEffect(() => {
    refreshDuelData();
    socket.emit("duel:history", { username });
    socket.on("duel:history_result", (h) => setHistory(h));
    socket.on("duel:waiting", () => setState("waiting"));
    socket.on("duel:cancelled", () => setState("lobby"));
    socket.on("duel:result", () => refreshDuelData());
    socket.on("duel:finished", () => refreshDuelData());
    socket.on("duel:complete", () => refreshDuelData());
    socket.on("duel:ended", () => refreshDuelData());
    socket.on("duel:error", (d) => {
      setToast(d?.message || "Duel error");
      setState("lobby");
      setTimeout(() => setToast(null), 5000);
    });
    socket.on("duel:matched", (d) => {
      duelIdRef.current = d.duelId;
      setDuelId(d.duelId);
      setOpponent(d.opponent);
      setDuelSubject(d.subject || subject || "english");
      setState("battle");
      setMyScore(0);
      setOppScore(0);
      setResult(null);
      setChatMessages([]);
      setChatOpen(false);
      setShowCalc(false);
      setCalcVal("");
    });
    socket.on("duel:chat_message", (msg) => {
      setChatMessages((prev) => [...prev.slice(-49), msg]);
    });
    socket.on("duel:question", (d) => {
      setQ(d.question);
      setQNumber(d.qNumber);
      setExpiresAt(d.expiresAt);
      setSelected(null);
      setFeedback(null);
      setTimer(Math.max(0, Math.ceil((d.expiresAt - Date.now()) / 1000)));
    });
    socket.on("duel:answer_result", (d) => {
      setFeedback(d);
      if (d.isCorrect) setMyScore(d.score);
    });
    socket.on("duel:score_update", (d) => {
      setMyScore(d.myScore);
      setOppScore(d.opponentScore);
    });
    socket.on("duel:finished", (d) => {
      setResult(d);
      setMyScore(d.myScore);
      setOppScore(d.opponentScore);
      setState("finished");
      setShowCalc(false);
      socket.emit("duel:history", { username });
    });
    // --- NEW: LIVE ARENA LIST ---
    socket.on("arena:online", (d) => {
      setArenaOnline(
        Array.isArray(d?.users) ? d.users : Array.isArray(d) ? d : [],
      );
    });
    return () => {
      socket.off("duel:waiting");
      socket.off("duel:error");
      socket.off("duel:matched");
      socket.off("duel:question");
      socket.off("duel:answer_result");
      socket.off("duel:score_update");
      socket.off("duel:finished");
      socket.off("duel:history_result");
      socket.off("duel:cancelled");
      socket.off("duel:chat_message");
      socket.off("arena:online");
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // --- NEW: Join arena when page opens, leave when you comot ---
  useEffect(() => {
    if (!username) return;
    socket.emit("arena:join", { username, subject });
    return () => {
      socket.emit("arena:leave");
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [username]);

  // --- NEW: Keep arena subject in sync when you change picker ---
  useEffect(() => {
    if (!username) return;
    socket.emit("arena:join", { username, subject });
  }, [subject, username]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [chatMessages, chatOpen]);
  useEffect(() => {
    if (!expiresAt) return;
    const iv = setInterval(
      () => setTimer(Math.max(0, Math.ceil((expiresAt - Date.now()) / 1000))),
      200,
    );
    return () => clearInterval(iv);
  }, [expiresAt]);

  const rematch = () => {
    duelIdRef.current = "";
    setDuelId("");
    setResult(null);
    setQ(null);
    setQNumber(0);
    setSelected(null);
    setFeedback(null);
    setMyScore(0);
    setOppScore(0);
    setOpponent("");
    setExpiresAt(null);
    setToast(null);
    setState("waiting");
    socket.emit("arena:leave");
    socket.emit("duel:join", { username, subject });
  };
  const join = () => {
    setToast(null);
    setState("waiting");
    socket.emit("arena:leave");
    socket.emit("duel:join", { username, subject });
  };
  const quitDuel = () => {
    if (!confirm("Quit this duel? Your opponent go win automatically.")) return;
    // Tell backend: end duel, opponent wins (walkover)
    socket.emit("duel:leave");
  };
  const cancelMatchmaking = () => {
    socket.emit("duel:cancel", { username });
    setState("lobby");
    socket.emit("arena:join", { username, subject });
  };
  const answer = (opt) => {
    if (selected) return;
    setSelected(opt);
    const textForOpt = q ? q[`option_${opt.toLowerCase()}`] : "";
    socket.emit("duel:answer", {
      duelId: duelIdRef.current || duelId,
      answer: opt,
      answerText: textForOpt,
    });
  };
  const sendChat = () => {
    const clean = chatInput.trim();
    if (!clean) return;
    socket.emit("duel:chat", {
      duelId: duelIdRef.current || duelId,
      text: clean,
    });
    setChatInput("");
  };

  // Live list filtered by selected subject, you first
  const arenaForSubject = arenaOnline.filter(
    (u) => (u.subject || "english") === subject,
  );
  const arenaSorted = [...arenaForSubject].sort((a, b) =>
    a.username?.toLowerCase() === username.toLowerCase()
      ? -1
      : b.username?.toLowerCase() === username.toLowerCase()
        ? 1
        : 0,
  );

  const toastEl = toast ? (
    <div className="fixed top-4 left-1/2 -translate-x-1/2 z-[10000] bg-red-500 text-white text-[13px] font-bold px-4 py-3 rounded-xl shadow-xl max-w-[90vw] text-center">
      {toast}
    </div>
  ) : null;

  if (state === "lobby")
    return (
      <div className="min-h-screen w-full relative overflow-hidden bg-[#0A0F1A] text-white flex justify-center items-start py-6 px-4">
        <PortalBackground />
        <FloatingDoodles />
        {toastEl}
        <div className="relative z-10 w-[640px] max-w-[95vw] text-center">
          <motion.div
            initial={{ y: -20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
          >
            <h1
              className="font-black italic tracking-tight leading-none text-[52px] md:text-[64px]"
              style={{ fontFamily: "Cinzel, sans-serif" }}
            >
              <span
                className="text-white"
                style={{ textShadow: "0 0 18px rgba(255,255,255,0.5)" }}
              >
                DUEL
              </span>{" "}
              <span
                className="text-red-500"
                style={{
                  textShadow:
                    "0 0 22px #EF4444, 0 0 48px #F97316, 0 0 80px #7F1D1D",
                }}
              >
                ARENA
              </span>
            </h1>
            <p className="text-white/60 text-[13px] mt-2">
              Enter the portal. Only one leaves victorious.
            </p>
          </motion.div>

          <motion.div
            initial={{ scale: 0.92, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ delay: 0.1 }}
            className="mt-4 mx-auto inline-flex flex-wrap items-center justify-center gap-x-2 gap-y-1 px-5 py-2.5 rounded-full"
            style={{
              background: "rgba(255,255,255,0.05)",
              backdropFilter: "blur(10px)",
              border: "1px solid rgba(255,255,255,0.1)",
              boxShadow: "0 8px 32px rgba(0,0,0,0.4)",
            }}
          >
            <span className="text-[13px] text-white/80">
              Welcome, Scholar-{username}
            </span>
            <span
              className="text-[18px] leading-none"
              style={{ filter: "drop-shadow(0 0 8px #FACC15)" }}
            >
              👑
            </span>
            <span className="text-[11px] px-2 py-0.5 rounded-full bg-orange-500/20 text-orange-300 border border-orange-500/30 font-bold">
              FREE for all
            </span>
            <span
              className="text-[13px] font-black text-amber-300"
              style={{ textShadow: "0 0 12px rgba(250,204,21,0.7)" }}
            >
              ⚔️ Duel Points: {duelPoints} • {duelStats.duelWins}W -{" "}
              {duelStats.duelLosses}L
            </span>
          </motion.div>

          <motion.div
            initial={{ y: 20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.15 }}
            className="mt-5 p-[16px] rounded-[20px] text-left"
            style={{
              background: "#1E293B",
              border: "1px solid rgba(255,255,255,0.12)",
            }}
          >
            <div className="w-9 h-9 rounded-xl bg-red-500/20 grid place-items-center">
              ⚔️
            </div>
            <div
              className="mt-3 font-extrabold text-[13px]"
              style={{ color: "#FFFFFF" }}
            >
              How Duel Works
            </div>
            <div
              className="text-[12px] mt-1 leading-5"
              style={{ color: "#FFFFFF" }}
            >
              - 1v1 • 10 questions • 30s each
              <br />• Subjects: 📚 English • ➗ Maths
              <br />•{" "}
              {subject === "maths"
                ? "➗ Maths — Algebra • Numbers • Ratio"
                : "📚 English — Comprehension • Lexis • Oral"}
              <br />• Winner <b style={{ color: "#FFFFFF" }}>+20 pts</b> • Loser{" "}
              <b style={{ color: "#FFFFFF" }}>-10 pts</b> • Draw 0
            </div>
          </motion.div>

          <motion.div
            initial={{ y: 20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.17 }}
            className="mt-4 text-left"
          >
            <p className="font-extrabold text-[13px] text-white px-1">
              Choose Your Battlefield
            </p>
            <div className="grid grid-cols-2 gap-3 mt-2">
              <button
                onClick={() => setSubject("english")}
                className={`p-4 rounded-[20px] text-left border-2 transition-all active:scale-95 ${subject === "english" ? "bg-indigo-500/20 border-indigo-400 shadow-[0_0_22px_rgba(99,102,241,0.5)]" : "bg-white/5 border-white/10"}`}
              >
                <div className="text-[24px]">📚</div>
                <div className="font-black text-[14px] mt-1">English</div>
                <div className="text-[11px] text-white/60">
                  Comprehension • Lexis
                </div>
                {subject === "english" && (
                  <div className="text-[11px] text-indigo-300 font-bold mt-1">
                    ✓ Selected
                  </div>
                )}
              </button>
              <button
                onClick={() => setSubject("maths")}
                className={`p-4 rounded-[20px] text-left border-2 transition-all active:scale-95 ${subject === "maths" ? "bg-emerald-500/20 border-emerald-400 shadow-[0_0_22px_rgba(16,185,129,0.5)]" : "bg-white/5 border-white/10"}`}
              >
                <div className="text-[24px]">➗</div>
                <div className="font-black text-[14px] mt-1">Maths</div>
                <div className="text-[11px] text-white/60">
                  Algebra • Numbers
                </div>
                {subject === "maths" && (
                  <div className="text-[11px] text-emerald-300 font-bold mt-1">
                    ✓ Selected
                  </div>
                )}
              </button>
            </div>
            <p className="text-[11px] text-white/40 mt-2 px-1">
              You go only match person wey pick same subject as you.
            </p>
          </motion.div>

          {/* --- NEW: LIVE ARENA LIST --- */}
          <motion.div
            initial={{ y: 20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.18 }}
            className="mt-4 p-[16px] rounded-[20px] text-left"
            style={{
              background: "rgba(255,255,255,0.05)",
              backdropFilter: "blur(10px)",
              border: "1px solid rgba(255,255,255,0.1)",
            }}
          >
            <div className="flex justify-between items-center">
              <p className="font-extrabold text-[13px] text-white">
                🟢 In Arena Now —{" "}
                {subject === "maths" ? "➗ Maths" : "📚 English"}
              </p>
              <span className="text-[11px] px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 font-bold">
                {arenaSorted.length} online
              </span>
            </div>
            {arenaSorted.length === 0 ? (
              <p className="text-[12px] text-slate-400 mt-2">
                Nobody dey arena for {subject} right now. You be the first —
                press Find Opponent!
              </p>
            ) : (
              <div
                className="duel-leaderboard-scroll mt-1 pr-1 space-y-0"
                style={{
                  maxHeight: "200px",
                  overflowY: "auto",
                  overscrollBehavior: "contain",
                  WebkitOverflowScrolling: "touch",
                }}
              >
                {arenaSorted.map((p) => {
                  const isMe =
                    p.username?.toLowerCase() === username.toLowerCase();
                  return (
                    <div
                      key={p.username}
                      className="flex justify-between items-center text-[12px] mt-2 px-3 py-2.5 rounded-xl"
                      style={
                        isMe
                          ? {
                              background: "rgba(16,185,129,0.15)",
                              border: "1px solid #34D399",
                              color: "#fff",
                              fontWeight: 700,
                            }
                          : {
                              background: "rgba(255,255,255,0.04)",
                              border: "1px solid transparent",
                              color: "#CBD5E1",
                            }
                      }
                    >
                      <span>
                        <span className="inline-block w-2 h-2 rounded-full bg-emerald-400 mr-2 animate-pulse" />
                        {p.username}
                        {isMe && (
                          <span className="text-[10px] bg-emerald-500 px-2 py-0.5 rounded-full ml-2">
                            (You)
                          </span>
                        )}
                      </span>
                      <span className="text-emerald-300 font-bold text-[11px]">
                        {p.subject === "maths" ? "➗ Maths" : "📚 English"}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
            <p className="text-[11px] text-white/40 mt-2">
              These people dey lobby now — dem never press Find Opponent yet.
              Press Find Opponent to match one of them.
            </p>
          </motion.div>

          <motion.div
            initial={{ y: 20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.2 }}
            className="mt-4 p-[16px] rounded-[20px] text-left"
            style={{
              background: "rgba(255,255,255,0.05)",
              backdropFilter: "blur(10px)",
              border: "1px solid rgba(255,255,255,0.1)",
            }}
          >
            <div className="flex justify-between items-center">
              <p className="font-extrabold text-[13px] text-white">
                🏆 Top Duelists
              </p>
              {leaderboard.length > 4 && (
                <span className="text-[11px] text-white/40 animate-pulse">
                  ↓ Scroll ↓
                </span>
              )}
            </div>
            {leaderboard.length === 0 ? (
              <p className="text-[12px] text-slate-400 mt-2">
                No duelists yet. Be the first!
              </p>
            ) : (
              <div
                className="duel-leaderboard-scroll mt-1 pr-1 space-y-0"
                style={{
                  maxHeight: "240px",
                  overflowY: "auto",
                  overscrollBehavior: "contain",
                  WebkitOverflowScrolling: "touch",
                }}
              >
                {leaderboard.map((p, i) => {
                  const isMe = p.username === username;
                  return (
                    <div
                      key={p.username}
                      className="flex justify-between items-center text-[12px] mt-2 px-3 py-2.5 rounded-xl"
                      style={
                        isMe
                          ? {
                              background: "rgba(99,102,241,0.18)",
                              border: "1px solid #818CF8",
                              boxShadow:
                                "0 0 22px rgba(99,102,241,0.6), inset 0 0 12px rgba(99,102,241,0.25)",
                              color: "#fff",
                              fontWeight: 700,
                            }
                          : {
                              background: "rgba(255,255,255,0.04)",
                              border: "1px solid transparent",
                              color: "#CBD5E1",
                            }
                      }
                    >
                      <span
                        style={
                          i === 0 && !isMe
                            ? {
                                textShadow: "0 0 12px rgba(250,204,21,0.9)",
                                color: "#fff",
                                fontWeight: 800,
                              }
                            : {}
                        }
                      >
                        {i === 0 ? "👑 " : ""}
                        {i + 1}. {p.username}{" "}
                        {isMe ? (
                          <span className="text-[10px] bg-indigo-500 px-2 py-0.5 rounded-full ml-1">
                            (You)
                          </span>
                        ) : (
                          ""
                        )}
                      </span>
                      <span className="text-amber-300 font-black">
                        {p.duelPoints} pts • {p.duelWins}W
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </motion.div>

          <div className="relative group mt-4">
            <span className="absolute inset-0 rounded-2xl bg-red-500/40 opacity-0 group-hover:opacity-100 group-hover:animate-ping pointer-events-none" />
            <span
              className="absolute inset-0 rounded-2xl bg-orange-500/25 opacity-0 group-hover:opacity-100 group-hover:animate-pulse pointer-events-none"
              style={{ animationDelay: "150ms" }}
            />
            <motion.button
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.97 }}
              animate={{
                boxShadow: [
                  "0 0 0px #F97316",
                  "0 0 32px #F97316",
                  "0 0 0px #F97316",
                ],
              }}
              transition={{ duration: 1.8, repeat: Infinity }}
              onClick={join}
              className="relative w-full py-4 rounded-2xl bg-gradient-to-r from-red-600 to-orange-500 text-white font-black text-[15px] overflow-hidden"
            >
              <span className="absolute inset-0 -translate-x-full group-hover:translate-x-full transition-transform duration-700 bg-gradient-to-r from-transparent via-white/30 to-transparent pointer-events-none" />
              ⚔️ Find Opponent • {subject === "maths" ? "Maths" : "English"}
            </motion.button>
          </div>

          <motion.div
            initial={{ y: 20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.25 }}
            className="mt-4 p-[16px] rounded-[20px] text-left"
            style={{
              background: "rgba(255,255,255,0.05)",
              backdropFilter: "blur(10px)",
              border: "1px solid rgba(255,255,255,0.1)",
            }}
          >
            <div className="flex items-center justify-between">
              <div className="font-extrabold text-[13px] text-white">
                ⚔️ Last Duels
              </div>
              <span className="text-white/40 text-[11px]">
                {history.length} battles
              </span>
            </div>
            {history.length === 0 ? (
              <div className="mt-3 rounded-2xl border border-dashed border-white/15 bg-white/[0.03] p-6 text-center">
                <div
                  className="text-[44px] leading-none"
                  style={{
                    filter: "drop-shadow(0 0 16px rgba(250,204,21,0.6))",
                  }}
                >
                  🛡️
                </div>
                <p className="mt-2 font-bold text-white text-[14px]">
                  No Battles Yet
                </p>
                <p className="text-white/50 text-[12px] mt-1">
                  Your duel history go show here. Hit{" "}
                  <b className="text-white">Find Opponent</b> to enter your
                  first battle!
                </p>
                <div className="mt-3 flex justify-center gap-2 text-[22px]">
                  <span>♞</span>
                  <span className="text-yellow-400">♜</span>
                  <span>♝</span>
                </div>
              </div>
            ) : (
              <div
                className="duel-leaderboard-scroll pr-1"
                style={{
                  maxHeight: "260px",
                  overflowY: "auto",
                  overscrollBehavior: "contain",
                  WebkitOverflowScrolling: "touch",
                }}
              >
                {history
                  .slice()
                  .reverse()
                  .map((h, i) => {
                    const isWin = h.result === "WIN";
                    const isDraw = h.result === "DRAW";
                    return (
                      <div
                        key={i}
                        className="mt-3 p-3.5 rounded-2xl bg-[#0F172A]"
                        style={{
                          border: `2px solid ${isWin ? "#10B981" : isDraw ? "#94A3B8" : "#EF4444"}`,
                          boxShadow: `0 0 18px ${isWin ? "rgba(16,185,129,0.3)" : isDraw ? "rgba(148,163,184,0.2)" : "rgba(239,68,68,0.3)"}`,
                        }}
                      >
                        <div className="flex justify-between items-center text-[12px]">
                          <span className="text-white font-bold">
                            vs {h.opponent} •{" "}
                            {h.subject === "maths" ? "➗ Maths" : "📚 English"}{" "}
                            • {h.myScore}-{h.opponentScore}
                          </span>
                          <span
                            className={`font-black px-2.5 py-1 rounded-full text-[11px] ${isWin ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/40" : isDraw ? "bg-slate-500/20 text-slate-300 border border-slate-500/40" : "bg-red-500/20 text-red-300 border border-red-500/40"}`}
                          >
                            {isWin ? "✓ WIN" : isDraw ? "＝ DRAW" : "✕ LOSS"}{" "}
                            {h.xpChange > 0 ? `+${h.xpChange}` : h.xpChange}
                          </span>
                        </div>
                      </div>
                    );
                  })}
              </div>
            )}
          </motion.div>

          <button
            onClick={() => {
              socket.emit("arena:leave");
              window.location.href = "/";
            }}
            className="mt-3 text-slate-500 text-[12px]"
          >
            ← Back to Haven
          </button>
        </div>
        <style>{`.group:hover .animate-ping{animation: radarPing 1s cubic-bezier(0,0,0.2,1) infinite;} @keyframes radarPing{0%{transform:scale(1);opacity:.6;}100%{transform:scale(1.12);opacity:0;}} .duel-leaderboard-scroll::-webkit-scrollbar{width:6px;} .duel-leaderboard-scroll::-webkit-scrollbar-track{background:rgba(255,255,255,0.05);border-radius:10px;} .duel-leaderboard-scroll::-webkit-scrollbar-thumb{background:rgba(249,115,22,0.6);border-radius:10px;} .duel-leaderboard-scroll{scrollbar-width:thin;scrollbar-color:rgba(249,115,22,0.6) transparent;}`}</style>
      </div>
    );

  if (state === "waiting")
    return (
      <div className="min-h-screen relative overflow-hidden bg-[#0A0F1A] grid place-items-center text-white p-4 text-center">
        <PortalBackground />
        <FloatingDoodles />
        {toastEl}
        <div className="relative z-10">
          <motion.div
            animate={{ rotate: 360 }}
            transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
            className="text-[48px]"
          >
            ⚔️
          </motion.div>
          <div className="mt-3 font-black text-[18px]">
            Searching for opponent...
          </div>
          <div className="text-slate-400 text-[12px] mt-1">
            The portal is scanning for a worthy rival...
          </div>
          <div className="mt-2 inline-block px-3 py-1 rounded-full bg-white/10 border border-white/15 text-[12px] font-bold">
            {subject === "maths" ? "➗ Maths Duel" : "📚 English Duel"}
          </div>
          <motion.div
            animate={{ opacity: [0.3, 1, 0.3] }}
            transition={{ duration: 1.2, repeat: Infinity }}
            className="mt-4 text-[11px] text-orange-300 font-bold tracking-widest"
          >
            MATCHMAKING...
          </motion.div>
          <button
            onClick={cancelMatchmaking}
            className="mt-6 px-6 py-3 rounded-xl bg-white/10 border border-white/20 text-white font-black text-[13px] active:scale-95"
          >
            ✕ Stop Searching
          </button>
          <p className="mt-2 text-[11px] text-slate-500">
            Return to Duel Arena
          </p>
        </div>
      </div>
    );

  if (state === "finished" && result) {
    // FIX: Use winner from backend, no be score — for quit/walkover, winner fit no be who get high score
    const iWon = !result.isDraw && result.winner === username;
    const iLost = !result.isDraw && result.winner && result.winner !== username;
    return (
      <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
        <motion.div
          initial={{ scale: 0.85, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          className="bg-[#0F172A] border-2 rounded-[24px] p-8 text-center max-w-sm w-full"
          style={{
            borderColor: result.isDraw
              ? "#94A3B8"
              : iWon
                ? "#F59E0B"
                : "#EF4444",
            boxShadow: `0 0 60px ${result.isDraw ? "#94A3B8" : iWon ? "#F59E0B" : "#EF4444"}60`,
          }}
        >
          <div className="text-6xl animate-bounce">
            {result.isDraw ? "🤝" : iWon ? "👑" : "💀"}
          </div>
          <p className="text-white/60 text-[12px] mt-4 font-bold tracking-widest">
            {result.isDraw ? "DRAW!" : iWon ? "VICTORY!" : "DEFEAT"}
          </p>
          <h2 className="text-3xl font-black mt-2 text-white">
            {result.isDraw
              ? "Draw!"
              : iWon
                ? `You beat ${result.opponent}!`
                : `${result.opponent} wins`}
          </h2>
          <p className="text-white/80 text-[13px] mt-3">
            {result.myScore} - {result.opponentScore} •{" "}
            {result.pointsChange > 0
              ? `+${result.pointsChange}`
              : result.pointsChange}{" "}
            pts • {duelSubject === "maths" ? "➗ Maths" : "📚 English"}
          </p>
          <button
            onClick={() => {
              socket.emit("arena:leave");
              window.location.href = "/";
            }}
            className="mt-6 w-full py-3 rounded-[12px] font-black text-black bg-amber-400"
          >
            Back to Haven 🔥
          </button>
          <button
            onClick={rematch}
            className="mt-2 w-full py-3 rounded-[12px] font-black text-white border border-white/10"
          >
            Rematch ⚔️ • {subject === "maths" ? "Maths" : "English"}
          </button>
          <button
            onClick={() => {
              socket.emit("arena:join", { username, subject });
              setResult(null);
              setQ(null);
              setQNumber(0);
              setSelected(null);
              setFeedback(null);
              setMyScore(0);
              setOppScore(0);
              setOpponent("");
              setExpiresAt(null);
              setDuelId("");
              duelIdRef.current = "";
              setState("lobby");
            }}
            className="mt-2 w-full py-3 rounded-[12px] font-black text-white bg-white/10 border border-white/20"
          >
            ← Back to Duel Arena
          </button>
        </motion.div>
      </div>
    );
  }

  const opts = q
    ? [
        { k: "A", v: q.option_a },
        { k: "B", v: q.option_b },
        { k: "C", v: q.option_c },
        { k: "D", v: q.option_d },
      ]
    : [];
  const timerColor =
    timer <= 5 ? "#EF4444" : timer <= 10 ? "#F97316" : "#FACC15";
  return (
    <div className="w-full min-h-screen relative overflow-hidden bg-[#0A0F1A] text-white flex flex-col">
      <PortalBackground />
      <FloatingDoodles />
      {toastEl}
      <div className="relative z-10 w-full bg-black/30 backdrop-blur-md border-b border-white/10 flex items-center justify-between px-4 py-3">
        <div className="text-[12px] font-black">
          YOU {username} • <span className="text-amber-300">{myScore} pts</span>
        </div>
        <div className="text-center">
          <div
            className="font-black text-[13px]"
            style={{ color: timerColor, textShadow: `0 0 12px ${timerColor}` }}
          >
            Q{qNumber}/10 •{" "}
            {duelSubject === "maths" ? "➗ MATHS" : "📚 ENGLISH"} • {timer}s
          </div>
          <div className="h-1.5 w-[80px] bg-white/10 rounded-full overflow-hidden mt-1 mx-auto">
            <motion.div
              className="h-full"
              style={{ background: timerColor }}
              animate={{ width: `${(timer / 30) * 100}%` }}
            />
          </div>
        </div>
        <div className="flex items-center gap-2">
          <div className="text-[12px] font-black text-right">
            {opponent} • <span className="text-red-300">{oppScore} pts</span>
          </div>
          <button
            onClick={quitDuel}
            className="px-3 py-1.5 rounded-full bg-red-500/20 border border-red-500/40 text-red-300 font-black text-[11px] active:scale-95"
          >
            ✕ Quit
          </button>
        </div>
      </div>

      {/* --- NEW: CALC BUTTON - MATHS ONLY --- */}
      {duelSubject === "maths" && (
        <div className="relative z-20 flex justify-center pt-2">
          <button
            onClick={() => setShowCalc(!showCalc)}
            className={`px-4 py-2 rounded-full font-bold text-[12px] border ${showCalc ? "bg-amber-400 text-black border-amber-400" : "bg-white/5 text-slate-300 border-white/10"}`}
          >
            🧮 Calc {showCalc ? "• ON" : ""}
          </button>
        </div>
      )}
      {duelSubject === "maths" && showCalc && (
        <DuelCalculator
          calcVal={calcVal}
          setCalcVal={setCalcVal}
          onClose={() => setShowCalc(false)}
        />
      )}

      <div className="relative z-20">
        <button
          onClick={() => setChatOpen(!chatOpen)}
          className="fixed bottom-4 right-4 z-50 w-14 h-14 rounded-full bg-gradient-to-r from-red-600 to-orange-500 text-2xl shadow-2xl active:scale-95 flex items-center justify-center"
        >
          💬
          {chatMessages.length > 0 && !chatOpen && (
            <span className="absolute -top-1 -right-1 bg-amber-400 text-black text-[10px] font-black w-5 h-5 rounded-full grid place-items-center">
              {chatMessages.length}
            </span>
          )}
        </button>
        {chatOpen && (
          <div className="fixed bottom-[76px] right-4 z-50 w-[320px] max-w-[90vw] h-[380px] bg-[#0F172A] border border-white/15 rounded-[20px] flex flex-col overflow-hidden shadow-2xl">
            <div className="px-4 py-3 bg-white/5 border-b border-white/10 flex justify-between items-center">
              <span className="text-[13px] font-black">Chat vs {opponent}</span>
              <button
                onClick={() => setChatOpen(false)}
                className="text-white/60 text-[16px]"
              >
                ✕
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-3 space-y-2">
              {chatMessages.length === 0 ? (
                <p className="text-center text-white/40 text-[12px] mt-8">
                  No messages yet.
                  <br />
                  Say GL to {opponent} ⚔️
                </p>
              ) : (
                chatMessages.map((m, i) => {
                  const isMe = m.from === username;
                  return (
                    <div
                      key={i}
                      className={`flex ${isMe ? "justify-end" : "justify-start"}`}
                    >
                      <div
                        className={`max-w-[80%] px-3 py-2 rounded-2xl text-[13px] ${isMe ? "bg-orange-500 text-white rounded-br-md" : "bg-white/10 text-white rounded-bl-md"}`}
                      >
                        {!isMe && (
                          <div className="text-[10px] font-bold text-amber-300">
                            {m.from}
                          </div>
                        )}
                        {m.text}
                      </div>
                    </div>
                  );
                })
              )}
              <div ref={chatEndRef} />
            </div>
            <div className="p-2 border-t border-white/10 flex gap-2">
              <input
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && sendChat()}
                placeholder={`Message ${opponent}...`}
                maxLength={200}
                className="flex-1 bg-white/5 border border-white/10 rounded-xl px-3 py-2.5 text-[13px] text-white placeholder:text-white/30 outline-none"
              />
              <button
                onClick={sendChat}
                className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-red-600 to-orange-500 font-black text-[13px]"
              >
                Send
              </button>
            </div>
          </div>
        )}
      </div>

      <div className="relative z-10 flex-1 flex flex-col justify-center px-4 max-w-[640px] w-full mx-auto py-6">
        <AnimatePresence mode="wait">
          <motion.div
            key={qNumber}
            initial={{ x: 40, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: -40, opacity: 0 }}
            className="rounded-[20px] p-5"
            style={{
              background: "rgba(255,255,255,0.05)",
              backdropFilter: "blur(12px)",
              border: "1px solid rgba(255,255,255,0.1)",
            }}
          >
            {q?.diagramUrl ? (
              <img
                src={q.diagramUrl}
                alt="diagram"
                className="w-full max-h-[220px] object-contain rounded-xl bg-white p-2 mb-3"
              />
            ) : null}
            <div className="text-white font-extrabold text-[16px] leading-6">
              <MathText text={q?.question_text} />
            </div>
            <div className="grid gap-2 mt-4">
              {opts.map((o) => (
                <motion.button
                  key={o.k}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => answer(o.k)}
                  disabled={!!selected}
                  className={`text-left p-4 rounded-[14px] border text-[13px] font-bold ${selected === o.k ? (feedback?.isCorrect ? "bg-emerald-500/20 border-emerald-400 text-white" : "bg-red-500/20 border-red-400 text-white") : "bg-[#0F172A]/80 border-white/10 text-slate-200"}`}
                >
                  <b className="text-sky-400 mr-2">{o.k}.</b>{" "}
                  <MathText text={o.v} />
                </motion.button>
              ))}
            </div>
            {feedback && (
              <div className="mt-3 text-[12px] font-bold text-center text-white/80">
                {feedback.isCorrect
                  ? "✅ Correct!"
                  : `❌ Wrong! Correct: ${feedback.correct}`}
              </div>
            )}
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}
