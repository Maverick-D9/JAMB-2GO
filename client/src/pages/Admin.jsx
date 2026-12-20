import { useState, useEffect, useRef } from "react";
import {
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import { VITALS } from "../config/vitals";
import UnifiedAdmin from "../unified/UnifiedAdmin";
import MathText from "../components/MathText";

const API = VITALS.SYSTEM.API_BASE;
const SUBJECTS = [
  "english",
  "mathematics",
  "physics",
  "chemistry",
  "biology",
  "accounting",
  "economics",
  "commerce",
  "government",
  "literature",
  "crs",
  "geography",
  "history",
];
const ALIAS_MAP = {
  mathematics: "mathematics",
  maths: "mathematics",
  math: "mathematics",
  govt: "government",
  lit: "literature",
  crk: "crs",
  crs: "crs",
};
const normalize = (s) => ALIAS_MAP[s.toLowerCase()] || s.toLowerCase();

const PRICE = VITALS.SUBSCRIPTION.PRICE;
const PRICE_LABEL = VITALS.SUBSCRIPTION.DISPLAY_COMMA;

function formatNaira(val) {
  const n = Number(val || 0);
  if (isNaN(n)) return "₦0";
  return `₦${n.toLocaleString()}`;
}

function Toast({ message, onClose }) {
  useEffect(() => {
    if (!message) return;
    const t = setTimeout(onClose, 5000);
    return () => clearTimeout(t);
  }, [message, onClose]);
  if (!message) return null;
  const isSuccess = message.includes("✅");
  const isWarning = message.includes("⚠️");
  const isInfo = message.includes("ℹ️") || message.includes("⏳");
  return (
    <div
      className={`fixed top-6 right-6 z-50 px-4 py-3 rounded-full text-[13px] font-bold shadow-[0_12px_40px_rgba(0,0,0,0.6)] border backdrop-blur-xl flex items-center gap-2 ${isSuccess ? "bg-[#121A2E]/90 border-emerald-500/30 text-emerald-300" : isWarning ? "bg-[#121A2E]/90 border-amber-400/30 text-amber-300" : isInfo ? "bg-[#121A2E]/90 border-sky-400/30 text-sky-300" : "bg-[#121A2E]/90 border-red-500/30 text-red-300"}`}
    >
      <span>{message}</span>
      <button
        onClick={onClose}
        className="ml-2 text-slate-500 hover:text-white"
      >
        ✕
      </button>
    </div>
  );
}
// --- COLLAPSIBLE SECTION: small — / + button, remembers state ---
function Collapse({ id, title, children, defaultOpen = true }) {
  const key = `admin-collapse-${id}`;
  const [open, setOpen] = useState(() => {
    const saved = localStorage.getItem(key);
    return saved === null ? defaultOpen : saved === "1";
  });

  const toggle = () => {
    const next = !open;
    setOpen(next);
    localStorage.setItem(key, next ? "1" : "0");
  };

  return (
    <div className="bg-[#121A2E]/70 backdrop-blur-xl rounded-[20px] border border-white/10 overflow-hidden mb-6">
      {/* THE SMALL HORIZONTAL LINE / HEADER - click anywhere to close/open */}
      <button
        onClick={toggle}
        className="w-full flex justify-between items-center px-5 py-3.5 text-left hover:bg-white/[0.03] transition"
      >
        <span
          className="text-white font-bold text-[13px] tracking-wide"
          style={{ fontFamily: "Cinzel" }}
        >
          {title}
        </span>
        <span className="w-7 h-6 grid place-items-center rounded-md bg-[#0F172A] border border-white/10 text-amber-400 text-lg leading-none shrink-0">
          {open ? "—" : "+"}
        </span>
      </button>

      {/* BODY - hidden when closed, so page shortens */}
      {open && <div className="px-1 pb-1">{children}</div>}
    </div>
  );
}

function DashboardStats() {
  const [data, setData] = useState(null);
  const [err, setErr] = useState("");
  useEffect(() => {
    const pass = localStorage.getItem("admin_pass");
    fetch(`${API}/admin/metrics`, { headers: { "x-admin-password": pass } })
      .then((r) => r.json())
      .then((realData) => {
        if (realData.error) throw new Error(realData.error);
        setData(realData);
      })
      .catch((e) => setErr(e.message));
  }, []);

  if (err)
    return (
      <div className="bg-[#121A2E]/70 border border-red-500/20 p-6 rounded-[20px] text-red-300 text-sm mb-6">
        Metrics Error: {err} — Ensure backend /admin/metrics uses Subscription
        collection, not User * 5000
      </div>
    );
  if (!data)
    return (
      <div className="bg-[#121A2E]/70 backdrop-blur-xl border border-white/10 p-6 rounded-[20px] text-slate-400 text-sm mb-6">
        Loading metrics from {PRICE_LABEL} source...
      </div>
    );

  return (
    <>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <div className="group relative bg-[#121A2E]/70 backdrop-blur-xl p-5 rounded-[20px] border border-white/10 overflow-hidden hover:-translate-y-1 transition-all">
          <div className="absolute top-0 inset-x-0 h-[1px] bg-gradient-to-r from-transparent via-amber-400/30 to-transparent" />
          <p className="text-slate-500 text-[10px] tracking-widest font-bold uppercase">
            Total Revenue
          </p>
          <h2 className="text-[22px] font-black text-white mt-1">
            {formatNaira(data.kpis.totalRevenue)}
          </h2>
          <p className="text-[10px] text-slate-500 mt-1">
            {PRICE} x {data.kpis.activeSubs} active • {PRICE_LABEL}
          </p>
        </div>
        <div className="group relative bg-[#121A2E]/70 backdrop-blur-xl p-5 rounded-[20px] border border-white/10 overflow-hidden hover:-translate-y-1 transition-all">
          <div className="absolute top-0 inset-x-0 h-[1px] bg-gradient-to-r from-transparent via-sky-400/30 to-transparent" />
          <p className="text-slate-500 text-[10px] tracking-widest font-bold uppercase">
            MRR
          </p>
          <h2 className="text-[22px] font-black text-sky-400 mt-1">
            {formatNaira(data.kpis.mrr)}
          </h2>
          <p className="text-[10px] text-slate-500 mt-1">
            Live from Subscriptions
          </p>
        </div>
        <div className="group relative bg-[#121A2E]/70 backdrop-blur-xl p-5 rounded-[20px] border border-white/10 overflow-hidden hover:-translate-y-1 transition-all">
          <div className="absolute top-0 inset-x-0 h-[1px] bg-gradient-to-r from-transparent via-emerald-400/30 to-transparent" />
          <p className="text-slate-500 text-[10px] tracking-widest font-bold uppercase">
            Active Subs
          </p>
          <h2 className="text-[22px] font-black text-emerald-400 mt-1">
            {data.kpis.activeSubs}
          </h2>
          <p className="text-[10px] text-slate-500 mt-1">
            {data.kpis.totalUsers} total users
          </p>
        </div>
        <div className="group relative bg-[#121A2E]/70 backdrop-blur-xl p-5 rounded-[20px] border border-white/10 overflow-hidden hover:-translate-y-1 transition-all">
          <div className="absolute top-0 inset-x-0 h-[1px] bg-gradient-to-r from-transparent via-violet-400/30 to-transparent" />
          <p className="text-slate-500 text-[10px] tracking-widest font-bold uppercase">
            Users Online
          </p>
          <h2 className="text-[22px] font-black text-white mt-1 flex items-center gap-2">
            <span className="w-2 h-2 bg-emerald-400 rounded-full animate-pulse shadow-[0_0_8px_#22c55e]"></span>
            {data.kpis.usersOnline || 0}
          </h2>
        </div>
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 mb-6">
        <div className="bg-[#121A2E]/70 backdrop-blur-xl p-5 rounded-[20px] border border-white/10 relative overflow-hidden">
          <h3
            className="text-white font-extrabold text-[13px] tracking-wide mb-4"
            style={{ fontFamily: "Cinzel" }}
          >
            REVENUE TREND ({PRICE_LABEL})
          </h3>
          <ResponsiveContainer width="100%" height={220}>
            <AreaChart data={data.revenueTrend || []}>
              <CartesianGrid
                strokeDasharray="3 3"
                stroke="rgba(255,255,255,0.06)"
              />
              <XAxis dataKey="month" stroke="#64748b" fontSize={11} />
              <YAxis stroke="#64748b" fontSize={11} />
              <Tooltip
                contentStyle={{
                  backgroundColor: "#121A2E",
                  border: "1px solid rgba(255,255,255,0.1)",
                  borderRadius: 12,
                }}
              />
              <Area
                type="monotone"
                dataKey="revenue"
                stroke="#38bdf8"
                fill="rgba(56,189,248,0.15)"
                strokeWidth={2.5}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
        <div className="bg-[#121A2E]/70 backdrop-blur-xl p-5 rounded-[20px] border border-white/10 relative overflow-hidden">
          <h3
            className="text-white font-extrabold text-[13px] tracking-wide mb-4"
            style={{ fontFamily: "Cinzel" }}
          >
            SUBJECT POPULARITY
          </h3>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={data.subjectPopularity || []}>
              <CartesianGrid
                strokeDasharray="3 3"
                stroke="rgba(255,255,255,0.06)"
              />
              <XAxis dataKey="name" stroke="#64748b" fontSize={11} />
              <YAxis stroke="#64748b" fontSize={11} />
              <Tooltip
                contentStyle={{
                  backgroundColor: "#121A2E",
                  border: "1px solid rgba(255,255,255,0.1)",
                  borderRadius: 12,
                }}
              />
              <Bar dataKey="attempts" fill="#FBBF24" radius={[8, 8, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </>
  );
}
function StorageMonitor({ adminPass }) {
  const [stats, setStats] = useState(null);
  const [preview, setPreview] = useState(null);
  const API_BASE = import.meta.env.VITE_API_URL || "http://localhost:5000";

  useEffect(() => {
    if (!adminPass) return;
    fetch(`${API_BASE}/api/admin/storage`, {
      headers: { "x-admin-password": adminPass },
    })
      .then((r) => r.json())
      .then(setStats);
  }, [adminPass]);

  const check = async () => {
    const r = await fetch(`${API_BASE}/api/admin/cleanup-preview`, {
      headers: { "x-admin-password": adminPass },
    });
    setPreview(await r.json());
  };
  const clean = async () => {
    if (
      !confirm(`Delete ${preview.oldCount} older than ${preview.totalDays}d?`)
    )
      return;
    const r = await fetch(`${API_BASE}/api/admin/cleanup`, {
      method: "DELETE",
      headers: { "x-admin-password": adminPass },
    });
    const d = await r.json();
    alert(`Deleted ${d.deleted}`);
    setPreview(null);
  };

  if (!stats) return null;

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
      {/* DB */}
      <div className="bg-[#121A2E]/70 rounded-[20px] border border-cyan-500/20 p-4">
        <h4 className="text-[11px] text-white/60 font-bold">
          🗄️ MONGO DB (Persistent)
        </h4>
        <p className="text-white font-black text-[14px] mt-1">
          {stats.mongo.dataSize} / 512 MB ({stats.mongo.percentUsed}%)
        </p>
        <p className="text-[10px] text-white/40">
          {stats.mongo.objects} docs | storage: {stats.mongo.storageMB} MB
        </p>
        <div className="mt-3 flex gap-2">
          <button
            onClick={check}
            className="bg-white/10 px-3 py-1.5 rounded-lg text-[10px] text-white"
          >
            Check Old Subs
          </button>
          {preview && (
            <button
              onClick={clean}
              className="bg-red-500/20 px-3 py-1.5 rounded-lg text-[10px] text-red-200"
            >
              Delete {preview.oldCount}
            </button>
          )}
        </div>
        {preview && (
          <p className="text-[10px] text-amber-300 mt-2">
            Found {preview.oldCount}/{preview.total} older than{" "}
            {preview.totalDays}d ({preview.duration}+{preview.trial})
          </p>
        )}
      </div>

      {/* SERVER RAM */}
      <div className="bg-[#121A2E]/70 rounded-[20px] border border-purple-500/20 p-4">
        <h4 className="text-[11px] text-white/60 font-bold">
          💾 RENDER RAM / NODE
        </h4>
        <p className="text-white font-black text-[14px] mt-1">
          Heap: {stats.server.heapUsedMB} / {stats.server.heapTotalMB} MB
        </p>
        <p className="text-[10px] text-white/40">
          RSS: {stats.server.rssMB} MB | System: {stats.server.usedPercent}%
          used ({stats.server.freeMB}MB free / {stats.server.totalMB}MB)
        </p>
        <p className="text-[10px] text-white/40 mt-1">
          CPU: {stats.server.cpuCount} cores | Load: {stats.server.loadAvg} |
          Uptime: {stats.server.uptimeHrs}h
        </p>
      </div>

      {/* DISK + REDIS */}
      <div className="bg-[#121A2E]/70 rounded-[20px] border border-amber-500/20 p-4">
        <h4 className="text-[11px] text-white/60 font-bold">
          📦 RENDER DISK + REDIS
        </h4>
        <p className="text-white font-black text-[14px] mt-1">
          Disk: Ephemeral (resets on deploy)
        </p>
        <p className="text-[10px] text-white/40">
          Limit ~512 MB free tier. No persistent storage — don't store uploads
          locally.
        </p>
        <p className="text-[10px] text-white/40 mt-2">
          Redis: {stats.server.redis || "Not configured (you don't use Redis)"}
        </p>
        <p className="text-[10px] text-white/40">
          Node {stats.server.node} on {stats.server.platform}
        </p>
      </div>
    </div>
  );
}
function TrialManager({ adminPass }) {
  const [stats, setStats] = useState(null);
  const [users, setUsers] = useState([]);
  const [search, setSearch] = useState("");
  const [days, setDays] = useState(5);
  const [loading, setLoading] = useState(false);
  const API_BASE = import.meta.env.VITE_API_URL || "http://localhost:5000";
  const headers = {
    "Content-Type": "application/json",
    "x-admin-password": adminPass,
  };

  const loadStats = async () => {
    try {
      const r = await fetch(`${API_BASE}/api/admin/trial-stats`, {
        headers: { "x-admin-password": adminPass },
      });
      const j = await r.json();
      if (!j.error) setStats(j);
    } catch {}
  };
  const loadUsers = async () => {
    setLoading(true);
    try {
      const r = await fetch(
        `${API_BASE}/api/admin/users?search=${encodeURIComponent(search)}&limit=50`,
        { headers: { "x-admin-password": adminPass } },
      );
      const j = await r.json();
      setUsers(j.users || []);
    } catch {}
    setLoading(false);
  };
  useEffect(() => {
    if (adminPass) {
      loadStats();
      loadUsers();
    }
  }, [adminPass]);

  const resetOne = async (identifier) => {
    if (!confirm(`Give ${identifier} ${days} days FREE trial?`)) return;
    const r = await fetch(`${API_BASE}/api/admin/reset-trial`, {
      method: "POST",
      headers,
      body: JSON.stringify({ identifier, days: parseInt(days) }),
    });
    const j = await r.json();
    alert(j.message || j.error);
    loadUsers();
    loadStats();
  };
  const resetAll = async () => {
    if (
      !confirm(
        `⚠️ Reset ALL users (except active PAID) to ${days} days trial?\n\nThis na your current task.`,
      )
    )
      return;
    if (!confirm(`Confirm again: Reset everybody to ${days} days?`)) return;
    const r = await fetch(`${API_BASE}/api/admin/reset-all-trials`, {
      method: "POST",
      headers,
      body: JSON.stringify({ days: parseInt(days), skipPaid: true }),
    });
    const j = await r.json();
    alert(j.message || j.error);
    loadUsers();
    loadStats();
  };
  // --- NEW: Reset EXPIRED ONLY ---
  const resetExpired = async () => {
    const expiredCount = stats?.expiredTrial ?? 0;
    if (
      !confirm(
        `Reset ONLY ${expiredCount} EXPIRED trial users to ${days} days?\n\nActive trial + Paid will NOT be touched.`,
      )
    )
      return;

    setLoading(true);
    try {
      const r = await fetch(`${API_BASE}/api/admin/reset-expired-trials`, {
        method: "POST",
        headers,
        body: JSON.stringify({ days: parseInt(days) }),
      });
      const j = await r.json();
      alert(j.message || j.error);
      loadUsers();
      loadStats();
    } catch {
      alert("Failed to reset expired users");
    }
    setLoading(false);
  };

  return (
    <div className="bg-[#121A2E]/70 backdrop-blur-xl rounded-[20px] border border-amber-500/20 p-5 mb-6 relative overflow-hidden">
      <div className="absolute top-0 inset-x-0 h-[1px] bg-gradient-to-r from-transparent via-amber-400/30 to-transparent" />
      <h3
        className="text-white font-black text-[14px] flex items-center gap-2"
        style={{ fontFamily: "Cinzel" }}
      >
        🔥 FREE TRIAL MANAGER
        <span className="text-[9px] bg-amber-500/15 text-amber-300 px-2.5 py-1 rounded-full border border-amber-500/20 font-sans">
          LIVE
        </span>
      </h3>

      {stats && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mt-4">
          <div className="bg-[#0F172A] border border-white/10 rounded-xl p-3">
            <p className="text-[10px] text-slate-500 font-bold">TOTAL USERS</p>
            <p className="text-white font-black text-lg">{stats.total}</p>
          </div>
          <div className="bg-[#0F172A] border border-emerald-500/20 rounded-xl p-3">
            <p className="text-[10px] text-slate-500 font-bold">ACTIVE TRIAL</p>
            <p className="text-emerald-400 font-black text-lg">
              {stats.activeTrial}
            </p>
          </div>
          <div className="bg-[#0F172A] border border-red-500/20 rounded-xl p-3">
            <p className="text-[10px] text-slate-500 font-bold">
              EXPIRED TRIAL
            </p>
            <p className="text-red-400 font-black text-lg">
              {stats.expiredTrial}
            </p>
          </div>
          <div className="bg-[#0F172A] border border-sky-500/20 rounded-xl p-3">
            <p className="text-[10px] text-slate-500 font-bold">ACTIVE PAID</p>
            <p className="text-sky-400 font-black text-lg">
              {stats.activePaid}
            </p>
          </div>
        </div>
      )}

      <div className="flex flex-wrap gap-3 mt-5 items-end">
        <div>
          <label className="text-[10px] font-bold tracking-widest text-slate-500">
            DAYS TO GIVE
          </label>
          <input
            type="number"
            value={days}
            onChange={(e) => setDays(e.target.value)}
            className="w-[100px] ml-2 px-4 py-3 rounded-full bg-[#0F172A] border border-amber-400/30 text-white font-bold outline-none"
          />
        </div>
        <button
          onClick={resetAll}
          className="px-6 py-3 rounded-full bg-gradient-to-br from-amber-400 to-amber-500 text-black font-black text-sm"
        >
          🔥 Reset ALL Users to {days} Days
        </button>
        <button
          onClick={resetExpired}
          disabled={loading}
          className="px-6 py-3 rounded-full bg-red-500 hover:bg-red-400 text-white font-black text-sm disabled:opacity-50"
        >
          ⏰ Reset EXPIRED Only ({stats?.expiredTrial ?? 0}) to {days} Days
        </button>
        <button
          onClick={loadUsers}
          className="px-5 py-3 rounded-full bg-[#0F172A] border border-white/10 text-slate-300 text-sm font-bold"
        >
          🔄 Refresh
        </button>
      </div>

      <div className="flex gap-2 mt-4">
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && loadUsers()}
          placeholder="Search email / username / full name..."
          className="flex-1 px-4 py-3 rounded-full bg-[#0F172A] border border-white/10 text-white text-sm outline-none"
        />
        <button
          onClick={loadUsers}
          className="px-5 py-3 rounded-full bg-white/10 text-white text-sm font-bold"
        >
          {loading ? "..." : "Search"}
        </button>
      </div>

      <div className="mt-4 space-y-2 max-h-[400px] overflow-y-auto">
        {users.length === 0 && (
          <p className="text-slate-500 text-[12px]">
            No users found. Press Search / Refresh.
          </p>
        )}
        {users.map((u) => (
          <div
            key={u._id}
            className="bg-[#0F172A] border border-white/10 rounded-xl px-4 py-3 flex flex-wrap justify-between items-center gap-2"
          >
            <div>
              <p className="text-white font-bold text-[13px]">
                {u.username}{" "}
                <span className="text-slate-500 font-normal">• {u.email}</span>
              </p>
              <p className="text-[11px] text-slate-500">
                {u.statusLabel} • Trial ends:{" "}
                {u.trialEndsAt
                  ? new Date(u.trialEndsAt).toLocaleDateString()
                  : "none"}{" "}
                • Joined: {new Date(u.createdAt).toLocaleDateString()}
              </p>
            </div>
            <button
              onClick={() => resetOne(u.email)}
              className="px-4 py-2 rounded-full bg-amber-400/15 border border-amber-400/30 text-amber-300 text-[12px] font-bold"
            >
              Give {days} Days
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
function AnnouncementAdmin({ adminPass, setStatus }) {
  const [list, setList] = useState([]);
  const [form, setForm] = useState({
    title: "",
    message: "",
    linkLabel: "Join WhatsApp Group",
    linkUrl: "",
    type: "info",
  });

  const load = async () => {
    try {
      const r = await fetch(`${API}/api/announcements/all`, {
        headers: { "x-admin-password": adminPass },
      });
      const d = await r.json();
      setList(d.announcements || []);
    } catch {}
  };

  useEffect(() => {
    if (adminPass) load();
  }, [adminPass]);

  const save = async () => {
    if (!form.title.trim() || !form.message.trim())
      return setStatus("❌ Title + Message needed");
    setStatus("⏳ Publishing announcement...");
    try {
      const res = await fetch(`${API}/api/announcements`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-admin-password": adminPass,
        },
        body: JSON.stringify(form),
      });
      const d = await res.json();
      if (!d.success) return setStatus("❌ " + (d.error || "Failed"));
      setForm({
        title: "",
        message: "",
        linkLabel: "Join WhatsApp Group",
        linkUrl: "",
        type: "info",
      });
      await load();
      setStatus("✅ Announcement live on homepage");
    } catch (e) {
      setStatus("❌ Failed: " + e.message);
    }
  };

  const toggle = async (a) => {
    await fetch(`${API}/api/announcements/${a._id}`, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        "x-admin-password": adminPass,
      },
      body: JSON.stringify({ ...a, isActive: !a.isActive }),
    });
    load();
    setStatus(a.isActive ? "ℹ️ Announcement hidden" : "✅ Announcement shown");
  };

  const del = async (id) => {
    if (!confirm("Delete this announcement?")) return;
    await fetch(`${API}/api/announcements/${id}`, {
      method: "DELETE",
      headers: { "x-admin-password": adminPass },
    });
    load();
    setStatus("✅ Announcement deleted");
  };

  return (
    <div className="bg-[#121A2E]/70 backdrop-blur-xl rounded-[20px] border border-sky-400/20 p-5 mb-6 relative overflow-hidden">
      <div className="absolute top-0 inset-x-0 h-[1px] bg-gradient-to-r from-transparent via-sky-400/30 to-transparent" />
      <h3
        className="text-white font-black text-[14px] flex items-center gap-2"
        style={{ fontFamily: "Cinzel" }}
      >
        📢 HOMEPAGE ANNOUNCEMENT
        <span className="text-[9px] bg-sky-500/15 text-sky-300 px-2.5 py-1 rounded-full border border-sky-500/20 font-sans">
          LIVE
        </span>
      </h3>
      <p className="text-slate-500 text-[11px] mt-1">
        Wetin you post here go show for homepage immediately, above ONLINE NOW.
      </p>

      <input
        value={form.title}
        onChange={(e) => setForm({ ...form, title: e.target.value })}
        placeholder="Title e.g. New WhatsApp Group"
        className="w-full mt-4 px-4 py-3 rounded-full bg-[#0F172A] border border-white/10 text-white text-sm outline-none"
      />
      <textarea
        value={form.message}
        onChange={(e) => setForm({ ...form, message: e.target.value })}
        placeholder="Message e.g. Join our new group for daily questions and answers..."
        rows={3}
        className="w-full mt-2 px-4 py-3 rounded-[16px] bg-[#0F172A] border border-white/10 text-white text-sm outline-none"
      />
      <div className="grid grid-cols-1 md:grid-cols-2 gap-2 mt-2">
        <input
          value={form.linkLabel}
          onChange={(e) => setForm({ ...form, linkLabel: e.target.value })}
          placeholder="Link Button Text e.g. Join WhatsApp Group"
          className="px-4 py-3 rounded-full bg-[#0F172A] border border-white/10 text-white text-sm outline-none"
        />
        <input
          value={form.linkUrl}
          onChange={(e) => setForm({ ...form, linkUrl: e.target.value })}
          placeholder="Link URL e.g. https://chat.whatsapp.com/..."
          className="px-4 py-3 rounded-full bg-[#0F172A] border border-white/10 text-white text-sm outline-none"
        />
      </div>
      <div className="flex gap-2 mt-3 flex-wrap">
        <select
          value={form.type}
          onChange={(e) => setForm({ ...form, type: e.target.value })}
          className="px-4 py-3 rounded-full bg-[#0F172A] border border-white/10 text-white text-sm outline-none"
        >
          <option value="info">📢 Info (Blue)</option>
          <option value="warning">⚠️ Notice (Yellow)</option>
          <option value="urgent">🚨 Urgent (Red)</option>
        </select>
        <button
          onClick={save}
          className="flex-1 min-w-[180px] py-3 rounded-full bg-gradient-to-br from-amber-400 to-amber-500 text-black font-black text-sm"
        >
          Publish to Homepage →
        </button>
      </div>

      <div className="mt-4 space-y-2 max-h-[300px] overflow-y-auto">
        {list.length === 0 && (
          <p className="text-slate-500 text-[12px]">No announcements yet.</p>
        )}
        {list.map((a) => (
          <div
            key={a._id}
            className="bg-[#0F172A] border border-white/10 rounded-xl px-4 py-3 flex flex-wrap justify-between items-center gap-2"
          >
            <div className="min-w-0">
              <p className="text-white font-bold text-[13px] truncate">
                {a.title}{" "}
                {a.isActive && (
                  <span className="text-[9px] bg-emerald-500 text-white px-2 py-0.5 rounded-full ml-1">
                    LIVE
                  </span>
                )}
              </p>
              <p className="text-[11px] text-slate-500 truncate max-w-[400px]">
                {a.message}
              </p>
              {a.linkUrl && (
                <p className="text-[11px] text-sky-300 truncate max-w-[400px]">
                  🔗 {a.linkLabel || "Link"} — {a.linkUrl}
                </p>
              )}
            </div>
            <div className="flex gap-2 shrink-0">
              <button
                onClick={() => toggle(a)}
                className="px-4 py-2 rounded-full bg-white/10 text-white text-[12px] font-bold"
              >
                {a.isActive ? "Hide" : "Show"}
              </button>
              <button
                onClick={() => del(a._id)}
                className="px-4 py-2 rounded-full bg-red-500/15 border border-red-500/30 text-red-300 text-[12px] font-bold"
              >
                Delete
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
export default function Admin() {
  const [isAuthed, setIsAuthed] = useState(
    () => localStorage.getItem("admin_ok") === "yes",
  );
  const [adminPass, setAdminPass] = useState(
    () => localStorage.getItem("admin_pass") || "",
  );
  const [passInput, setPassInput] = useState("");
  const [loginError, setLoginError] = useState("");
  const [subject, setSubject] = useState("english");
  const [counts, setCounts] = useState({});
  const [csvText, setCsvText] = useState("");
  const [status, setStatus] = useState("");
  const [uploadTopic, setUploadTopic] = useState("");
  const [newTopic, setNewTopic] = useState("");
  const [topics, setTopics] = useState([]);
  const [topicCounts, setTopicCounts] = useState({});
  const [diagramUrl, setDiagramUrl] = useState("");
  const [selectedCsvDiagram, setSelectedCsvDiagram] = useState(null);
  const [uploading, setUploading] = useState(false);
  const uploadingRef = useRef(false);
  const [fileName, setFileName] = useState("");
  const [isDragOver, setIsDragOver] = useState(false);
  const [isUploadOpen, setIsUploadOpen] = useState(true);
  const [cbtDur, setCbtDur] = useState(120);
  const [cbtQ, setCbtQ] = useState(10);
  const [cbtEn, setCbtEn] = useState(true);

  useEffect(() => {
    if (!isAuthed) return;
    const LIMIT = 30 * 60 * 1000;
    let t;
    const reset = () => {
      localStorage.setItem("admin_last_active", Date.now().toString());
      clearTimeout(t);
      t = setTimeout(() => {
        localStorage.removeItem("admin_ok");
        localStorage.removeItem("admin_pass");
        localStorage.removeItem("admin_last_active");
        setIsAuthed(false);
        setAdminPass("");
        setPassInput("");
        setStatus("⏳ Auto-logged out: 30 mins inactive");
      }, LIMIT);
    };
    const last = parseInt(localStorage.getItem("admin_last_active") || "0");
    if (last && Date.now() - last > LIMIT) {
      localStorage.removeItem("admin_ok");
      localStorage.removeItem("admin_pass");
      setIsAuthed(false);
      return;
    }
    const events = ["mousemove", "keydown", "click", "scroll"];
    events.forEach((ev) => window.addEventListener(ev, reset));
    reset();
    return () => {
      clearTimeout(t);
      events.forEach((ev) => window.removeEventListener(ev, reset));
    };
  }, [isAuthed]);

  const loadCounts = async (password = adminPass) => {
    try {
      const res = await fetch(`${API}/admin/reload-questions`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-admin-password": password,
        },
        body: JSON.stringify({ adminPassword: password }),
      });
      const data = await res.json();
      if (data.error) {
        if (data.error.includes("Unauthorized")) {
          localStorage.removeItem("admin_ok");
          setIsAuthed(false);
          return;
        }
        setStatus("❌ " + data.error);
        return;
      }
      const normalized = {};
      Object.entries(data.counts || {}).forEach(([k, v]) => {
        const nk = normalize(k);
        normalized[nk] = (normalized[nk] || 0) + v;
      });
      setCounts(normalized);
    } catch (e) {
      console.log(e);
    }
  };
  const loadLiveTopics = async (password = adminPass) => {
    try {
      const subj = normalize(subject);
      const res = await fetch(`${API}/admin/live-topics/${subj}`, {
        headers: { "x-admin-password": password },
        cache: "no-store",
      });
      const data = await res.json();
      setTopics(data.topics || []);
      setTopicCounts(data.counts || {});
    } catch {
      setTopics([]);
      setTopicCounts({});
    }
  };
  const loadCbtConfig = async () => {
    try {
      const res = await fetch(`${API}/api/cbt/config`);
      const data = await res.json();
      setCbtDur(data.durationMinutes);
      setCbtQ(data.questionsPerSubject);
      setCbtEn(data.enabled);
      setStatus(
        `ℹ️ CBT Loaded: ${data.durationMinutes} mins, ${data.questionsPerSubject} Qs/subject = ${data.questionsPerSubject * 4} total`,
      );
    } catch (e) {
      setStatus("❌ CBT config not reachable - check backend");
    }
  };
  useEffect(() => {
    if (isAuthed && adminPass) {
      loadCounts(adminPass);
      loadCbtConfig();
    }
  }, [isAuthed]);
  useEffect(() => {
    if (isAuthed && adminPass) loadLiveTopics(adminPass);
    setUploadTopic("");
  }, [subject, isAuthed]);

  const handleLogin = async () => {
    if (!passInput.trim()) {
      setLoginError("Enter password");
      return;
    }
    try {
      const res = await fetch(`${API}/admin/reload-questions`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-admin-password": passInput,
        },
        body: JSON.stringify({ adminPassword: passInput }),
      });
      const data = await res.json();
      if (data.error) {
        setLoginError("❌ Wrong password");
        return;
      }
      localStorage.setItem("admin_pass", passInput);
      localStorage.setItem("admin_ok", "yes");
      localStorage.setItem("admin_last_active", Date.now().toString());
      setAdminPass(passInput);
      setIsAuthed(true);
      setLoginError("");
      const normalized = {};
      Object.entries(data.counts || {}).forEach(([k, v]) => {
        const nk = normalize(k);
        normalized[nk] = (normalized[nk] || 0) + v;
      });
      setCounts(normalized);
    } catch (err) {
      setLoginError("❌ Unable to connect.Please try again");
    }
  };
  const handleLogout = () => {
    localStorage.removeItem("admin_ok");
    localStorage.removeItem("admin_pass");
    localStorage.removeItem("admin_last_active");
    setIsAuthed(false);
    setAdminPass("");
    setPassInput("");
  };
  const processFile = (file) => {
    if (!file) return;
    setFileName(file.name);
    const reader = new FileReader();
    reader.onload = (ev) => setCsvText(ev.target.result);
    reader.readAsText(file);
  };
  const csvRowCount = csvText.trim()
    ? csvText.trim().split("\n").length -
      (csvText.includes("question_text") ? 1 : 0)
    : 0;

  const csvDiagrams = [
    ...new Set(
      [...csvText.matchAll(/https?:\/\/[^\s,"']+/gi)]
        .map((m) => m[0].replace(/[)\]]+$/, ""))
        .filter(
          (u) =>
            /\.(png|jpg|jpeg|webp|svg|gif)(\?|$)/i.test(u) ||
            u.includes("picsum.photos") ||
            u.includes("images.unsplash.com") ||
            u.includes("cloudinary") ||
            u.includes("imgur") ||
            u.includes("drive.google") ||
            u.includes("upload.wikimedia.org") ||
            u.includes("digitaloceanspaces") ||
            u.includes("prep50"),
        ),
    ),
  ];
  const addLiveTopic = async () => {
    if (!newTopic.trim()) return;
    const res = await fetch(`${API}/admin/topics`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-admin-password": adminPass,
      },
      body: JSON.stringify({
        subject: normalize(subject),
        topic: newTopic.trim(),
      }),
    });
    const data = await res.json();
    if (data.ok || data.success) {
      const added = newTopic.trim();
      setNewTopic("");
      setUploadTopic(added);
      await loadLiveTopics();
      setStatus(`✅ Topic "${added}" added`);
    } else {
      setStatus(`❌ ${data.error || data.message || "Error adding topic"}`);
    }
  };
  const handleUpload = async () => {
    if (uploadTopic && uploadTopic.startsWith("http")) {
      return setStatus(
        "❌ Topic no fit be link — select 'Topic' pill, no be diagram link",
      );
    }
    if (uploadingRef.current || uploading) return;
    if (!csvText.trim()) return setStatus("❌ Paste CSV or upload file first");
    if (!uploadTopic)
      return setStatus("❌ Select a topic first - click a topic pill");

    uploadingRef.current = true;
    setUploading(true);
    setStatus("⏳ Uploading to LIVE VAULT...");

    // --- Diagram: fill ONLY empty diagram_url cells, never overwrite per-row diagrams ---
    let finalCsv = csvText;
    if (diagramUrl.trim()) {
      const lines = csvText.trim().split("\n");
      const headerCols = lines[0].split(",").map((h) => h.trim().toLowerCase());
      const idx = headerCols.indexOf("diagram_url");
      if (idx === -1) {
        lines[0] = lines[0].trim() + ",diagram_url";
        for (let i = 1; i < lines.length; i++) {
          if (lines[i].trim())
            lines[i] = lines[i].trim() + "," + diagramUrl.trim();
        }
      } else {
        for (let i = 1; i < lines.length; i++) {
          if (!lines[i].trim()) continue;
          // Quote-aware split, no be naive split(",")
          const cols = lines[i].split(/,(?=(?:[^"]*"[^"]*")*[^"]*$)/);
          if (!cols[idx] || !cols[idx].replace(/"/g, "").trim()) {
            cols[idx] = diagramUrl.trim();
            lines[i] = cols.join(",");
          }
        }
      }
      finalCsv = lines.join("\n");
    }

    try {
      const canonicalSubject = normalize(subject);
      const res = await fetch(`${API}/admin/upload-questions`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-admin-password": adminPass,
        },
        body: JSON.stringify({
          subject: canonicalSubject,
          topic: uploadTopic,
          csvText: finalCsv,
          adminPassword: adminPass,
        }),
      });
      const data = await res.json();
      if (data.success) {
        const added = data.added ?? 0;
        const skipped = data.skippedDuplicate ?? 0;
        const invalid = data.skippedInvalid ?? 0;
        if (added === 0 && skipped > 0) {
          setStatus(
            `⚠️ No new — ${skipped} duplicates skipped (already in ${canonicalSubject}). Total: ${data.total}`,
          );
        } else {
          setStatus(
            `✅ ${added} added, ${skipped} duplicates skipped, ${invalid} invalid. Total: ${data.total} for ${canonicalSubject} / ${uploadTopic}`,
          );
        }
        if (added > 0) {
          setCsvText("");
          setFileName("");
          setDiagramUrl("");
        }
        loadCounts();
        loadLiveTopics();
      } else {
        if (data.error?.includes("Unauthorized")) {
          setStatus("❌ Session expired");
          handleLogout();
        } else setStatus("❌ " + data.error);
      }
    } catch (err) {
      setStatus("❌ Failed: " + err.message);
    } finally {
      setUploading(false);
      setTimeout(() => {
        uploadingRef.current = false;
      }, 800);
    }
  };

  const saveCbt = async () => {
    setStatus("⏳ Saving CBT settings...");
    try {
      const res = await fetch(`${API}/api/cbt/config`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          "x-admin-password": adminPass,
        },
        body: JSON.stringify({
          durationMinutes: parseInt(cbtDur),
          questionsPerSubject: parseInt(cbtQ),
          enabled: cbtEn,
          adminPassword: adminPass,
        }),
      });
      const data = await res.json();
      if (data.success || data.config) {
        setStatus(
          `✅ CBT Saved: ${data.config.durationMinutes} mins, ${data.config.questionsPerSubject} Qs/subject = ${data.config.questionsPerSubject * 4} total`,
        );
        setCbtDur(data.config.durationMinutes);
        setCbtQ(data.config.questionsPerSubject);
      } else setStatus("❌ " + (data.error || JSON.stringify(data)));
    } catch (e) {
      setStatus(
        "❌ Failed to save CBT - check routes/cbt.js has PUT /config with auth",
      );
    }
  };

  if (!isAuthed) {
    return (
      <div className="min-h-screen bg-[#080C18] relative grid place-items-center p-5 overflow-hidden">
        <style>{`@import url('https://fonts.googleapis.com/css2?family=Cinzel:wght@700;800&display=swap');`}</style>
        <div className="absolute inset-0 pointer-events-none">
          <div className="absolute w-[800px] h-[600px] -top-[200px] -left-[200px] bg-[radial-gradient(ellipse_at_center,_rgba(99,102,241,0.25),_transparent_65%)] blur-[40px]" />
        </div>
        <div className="relative bg-[#121A2E]/80 backdrop-blur-xl border border-white/10 rounded-[24px] shadow-[0_20px_60px_rgba(0,0,0,0.5)] p-8 w-full max-w-[380px] text-center overflow-hidden">
          <div className="absolute top-0 inset-x-0 h-[1px] bg-gradient-to-r from-transparent via-amber-400/30 to-transparent" />
          <div className="text-4xl">🔐</div>
          <h2
            className="text-white font-black text-[20px] mt-3"
            style={{ fontFamily: "Cinzel" }}
          >
            Palace Vault
          </h2>
          <p className="text-slate-500 text-[11px] tracking-widest mt-1">
            30 MIN AUTO-LOCK ENABLED
          </p>
          <input
            type="password"
            value={passInput}
            onChange={(e) => setPassInput(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleLogin()}
            placeholder="Enter admin password"
            className="w-full mt-6 px-4 py-3 rounded-full bg-[#0F172A] border border-white/10 text-white text-sm outline-none focus:border-amber-400/50"
          />
          <button
            onClick={handleLogin}
            className="w-full mt-3 py-3 rounded-full bg-gradient-to-br from-amber-400 to-amber-500 text-black font-black text-sm"
          >
            Unlock Palace 👑
          </button>
          {loginError && (
            <div className="mt-3 p-3 bg-red-500/10 border border-red-500/30 text-red-300 rounded-xl text-[13px]">
              {loginError}
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#070B18] relative py-6 px-4 overflow-hidden">
      <style>{`@import url('https://fonts.googleapis.com/css2?family=Cinzel:wght@700;800&display=swap');`}</style>
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute w-[900px] h-[700px] -top-[250px] -left-[250px] bg-[radial-gradient(ellipse_at_center,_rgba(99,102,241,0.20),_transparent_65%)] blur-[40px]" />
        <div className="absolute w-[700px] h-[700px] top-[30%] right-[-200px] bg-[radial-gradient(ellipse_at_center,_rgba(168,85,247,0.15),_transparent_65%)] blur-[40px]" />
      </div>
      <div className="max-w-7xl mx-auto relative z-10">
        <Toast message={status} onClose={() => setStatus("")} />
        <div className="flex flex-col md:flex-row justify-between gap-4 items-start md:items-center mb-6 bg-[#121A2E]/70 backdrop-blur-xl border border-white/10 rounded-[20px] p-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-amber-400 to-orange-500 grid place-items-center font-black">
              👑
            </div>
            <div>
              <h1
                className="text-white font-black text-xl tracking-tight"
                style={{ fontFamily: "Cinzel" }}
              >
                jamb•2go{" "}
                <span className="text-slate-500 font-sans text-[14px] font-bold ml-1">
                  Command
                </span>
              </h1>
              <p className="text-slate-500 text-[10px] tracking-widest">
                PALACE ADMIN • AUTO-LOCK 30M • {PRICE_LABEL}
              </p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => (window.location.href = "/admin/topics")}
              className="px-5 py-2.5 rounded-full bg-gradient-to-r from-emerald-400 to-teal-500 text-black font-black text-[13px] shadow-[0_6px_20px_rgba(16,185,129,0.3)] hover:scale-[1.02] transition"
            >
              🎯 Drill Topics
            </button>
            <button
              onClick={() => (window.location.href = "/")}
              className="px-4 py-2.5 rounded-full bg-[#0F172A] border border-white/10 text-slate-300 text-[13px] font-bold hover:border-white/20"
            >
              🏠 Lobby
            </button>
            <button
              onClick={handleLogout}
              className="px-4 py-2.5 rounded-full bg-[#0F172A] border border-white/10 text-slate-500 text-[13px] font-bold hover:text-white"
            >
              Logout →
            </button>
          </div>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
          <button
            onClick={() => (window.location.href = "/admin/topics")}
            className="text-left p-4 rounded-2xl bg-gradient-to-br from-emerald-500/20 to-teal-500/10 border border-emerald-500/20 hover:border-emerald-400/40 transition"
          >
            <div className="text-xl">🎯</div>
            <div className="font-black text-white text-[13px] mt-2">
              Drill Palace
            </div>
            <div className="text-[11px] text-emerald-300/70">Manage topics</div>
          </button>
          <a
            href="/cbt-setup"
            target="_blank"
            className="text-left p-4 rounded-2xl bg-sky-500/10 border border-sky-500/20 hover:border-sky-400/40 transition block"
          >
            <div className="text-xl">🖋️</div>
            <div className="font-black text-white text-[13px] mt-2">
              Test CBT
            </div>
            <div className="text-[11px] text-sky-300/70">Live exam</div>
          </a>
          <button
            onClick={() => (window.location.href = "/cbt-drill")}
            className="text-left p-4 rounded-2xl bg-violet-500/10 border border-violet-500/20 hover:border-violet-400/40 transition"
          >
            <div className="text-xl">⚔️</div>
            <div className="font-black text-white text-[13px] mt-2">
              Test Drill
            </div>
            <div className="text-[11px] text-violet-300/70">User view</div>
          </button>
          <button
            onClick={() => loadCounts()}
            className="text-left p-4 rounded-2xl bg-[#121A2E] border border-white/10 hover:border-white/20 transition"
          >
            <div className="text-xl">🔄</div>
            <div className="font-black text-white text-[13px] mt-2">
              Reload Vault
            </div>
            <div className="text-[11px] text-slate-500">Refresh counts</div>
          </button>
        </div>
        <Collapse id="stats" title="📊 DASHBOARD STATS" defaultOpen={true}>
          <DashboardStats />
        </Collapse>
        <Collapse id="storage" title="🗄️ STORAGE MONITOR" defaultOpen={false}>
          <StorageMonitor adminPass={adminPass} />
        </Collapse>
        <Collapse id="trial" title="🔥 FREE TRIAL MANAGER" defaultOpen={true}>
          <TrialManager adminPass={adminPass} />
        </Collapse>
        <Collapse
          id="announcement"
          title="📢 HOMEPAGE ANNOUNCEMENT"
          defaultOpen={false}
        >
          <AnnouncementAdmin adminPass={adminPass} setStatus={setStatus} />
        </Collapse>
        <Collapse id="unified" title="🧩 UNIFIED ADMIN" defaultOpen={false}>
          <UnifiedAdmin />
        </Collapse>
        <div className="bg-[#121A2E]/70 backdrop-blur-xl rounded-[20px] border border-white/10 p-5 mb-6 relative overflow-hidden">
          <div className="flex justify-between items-center mb-4">
            <h3
              className="text-white font-bold text-[12px] tracking-widest"
              style={{ fontFamily: "Cinzel" }}
            >
              QUESTION VAULT
            </h3>
            <span className="text-[11px] text-slate-500">
              {Object.keys(counts).length} subjects •{" "}
              {Object.values(counts).reduce((a, b) => a + b, 0)} Qs
            </span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
            {Object.entries(counts).map(([k, v]) => (
              <div
                key={k}
                className={`bg-[#0F172A] border rounded-[12px] px-3 py-2.5 flex justify-between items-center ${v < cbtQ ? "border-red-500/30" : "border-white/10"}`}
              >
                <span className="text-[10px] font-bold text-slate-500 uppercase">
                  {k}
                </span>
                <span
                  className={`font-black text-[13px] ${v < cbtQ ? "text-red-400" : "text-amber-400"}`}
                >
                  {v}
                </span>
              </div>
            ))}
          </div>
        </div>
        <div className="bg-[#121A2E]/80 backdrop-blur-xl rounded-[20px] border border-emerald-500/20 p-6 mb-6 relative overflow-hidden">
          <div className="absolute top-0 inset-x-0 h-[1px] bg-gradient-to-r from-transparent via-emerald-400/30 to-transparent" />
          <h3
            className="text-white font-black text-[14px] flex items-center gap-2"
            style={{ fontFamily: "Cinzel" }}
          >
            ⚙️ JAMB CBT CONTROL{" "}
            <span className="text-[9px] bg-emerald-500/15 text-emerald-300 px-2.5 py-1 rounded-full border border-emerald-500/20 font-sans">
              LIVE
            </span>
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-5">
            <div>
              <label className="text-[10px] font-bold tracking-widest text-slate-500">
                DURATION (MINUTES)
              </label>
              <input
                type="number"
                value={cbtDur}
                onChange={(e) => setCbtDur(e.target.value)}
                className="w-full mt-2 px-4 py-3 rounded-full bg-[#0F172A] border border-white/10 text-white font-bold outline-none"
              />
            </div>
            <div>
              <label className="text-[10px] font-bold tracking-widest text-slate-500">
                QUESTIONS / SUBJECT
              </label>
              <input
                type="number"
                value={cbtQ}
                onChange={(e) => setCbtQ(e.target.value)}
                className="w-full mt-2 px-4 py-3 rounded-full bg-[#0F172A] border border-amber-400/30 text-white font-bold outline-none"
              />
              <p className="text-[11px] text-amber-300 mt-1.5 font-bold">
                Total: {parseInt(cbtQ || 0) * 4} Qs
              </p>
            </div>
            <div>
              <label className="text-[10px] font-bold tracking-widest text-slate-500">
                ENABLED
              </label>
              <div className="flex items-center gap-3 mt-3">
                <input
                  type="checkbox"
                  checked={cbtEn}
                  onChange={(e) => setCbtEn(e.target.checked)}
                  className="w-5 h-5 accent-amber-400"
                />
                <span
                  className={`text-sm font-bold ${cbtEn ? "text-emerald-400" : "text-red-400"}`}
                >
                  {cbtEn ? "CBT Active" : "Disabled"}
                </span>
              </div>
            </div>
          </div>
          <div className="flex gap-3 mt-6 flex-wrap">
            <button
              onClick={saveCbt}
              className="px-6 py-3 rounded-full bg-gradient-to-br from-emerald-400 to-emerald-500 text-black font-black text-sm"
            >
              💾 Save Settings
            </button>
            <button
              onClick={loadCbtConfig}
              className="px-5 py-3 rounded-full bg-[#0F172A] border border-white/10 text-slate-300 text-sm font-bold"
            >
              🔄 Load Current
            </button>
            <a
              href="/cbt-setup"
              target="_blank"
              className="px-5 py-3 rounded-full bg-sky-400/10 border border-sky-400/20 text-sky-300 text-sm font-bold"
            >
              → Test CBT
            </a>
          </div>
        </div>
        <div className="bg-[#121A2E]/70 backdrop-blur-xl rounded-[20px] border border-white/10 overflow-hidden">
          <button
            onClick={() => setIsUploadOpen(!isUploadOpen)}
            className="w-full flex justify-between items-center p-5 text-white font-bold text-[13px]"
          >
            <span style={{ fontFamily: "Cinzel" }}>
              CSV VAULT{" "}
              {csvRowCount > 0 && (
                <span className="ml-2 bg-amber-400 text-black text-[10px] px-2.5 py-1 rounded-full font-sans">
                  {csvRowCount} rows
                </span>
              )}
            </span>
            <span className="text-amber-400 text-xl">
              {isUploadOpen ? "−" : "+"}
            </span>
          </button>

          {isUploadOpen && (
            <div className="p-6 border-t border-white/10">
              <label className="text-[10px] font-bold tracking-widest text-slate-500">
                SELECT SUBJECT
              </label>
              <select
                value={subject}
                onChange={(e) => setSubject(normalize(e.target.value))}
                className="w-full mt-2 px-4 py-3 rounded-full bg-[#0F172A] border border-white/10 text-white text-sm outline-none"
              >
                {SUBJECTS.map((s) => (
                  <option key={s} value={s}>
                    {s.toUpperCase()}
                  </option>
                ))}
              </select>

              {/* TOPIC — same as Drill */}
              <label className="text-[10px] font-bold tracking-widest text-slate-500 mt-4 block">
                ADD NEW TOPIC TO {normalize(subject).toUpperCase()}
              </label>
              <div className="flex gap-2 mt-2">
                <input
                  value={newTopic}
                  onChange={(e) => setNewTopic(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && addLiveTopic()}
                  placeholder="e.g. Alkene, Alkyne"
                  className="flex-1 px-4 py-3 rounded-full bg-[#0F172A] border border-white/10 text-white text-sm outline-none"
                />
                <button
                  onClick={addLiveTopic}
                  className="px-6 rounded-full bg-gradient-to-br from-emerald-400 to-emerald-500 text-black font-black text-sm"
                >
                  Add
                </button>
              </div>

              <div className="mt-4">
                <div className="text-[10px] font-bold tracking-widest text-slate-600 uppercase mb-2">
                  Existing Topics — Click to set as upload target
                </div>
                {topics.length === 0 ? (
                  <div className="text-slate-600 text-sm py-4 text-center border border-dashed border-white/10 rounded-xl">
                    No topics yet. Add one above.
                  </div>
                ) : (
                  <div className="flex flex-wrap gap-2">
                    {topics.map((t) => {
                      const isActive = uploadTopic === t;
                      return (
                        <button
                          key={t}
                          onClick={() => setUploadTopic(t)}
                          className={`px-4 py-2 rounded-full text-[12px] border font-bold flex items-center gap-2 ${isActive ? "bg-white text-black border-white" : "bg-[#0F172A] border-white/10 text-slate-300 hover:border-emerald-400/30 hover:text-white"}`}
                        >
                          {t}{" "}
                          {topicCounts[t] != null && (
                            <span
                              className={`px-1.5 py-0.5 rounded-full text-[10px] ${isActive ? "bg-black text-white" : "bg-white/10"}`}
                            >
                              {topicCounts[t]}
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              <label className="text-[10px] font-bold tracking-widest text-slate-500 mt-4 block">
                TARGET TOPIC
              </label>
              <select
                value={uploadTopic}
                onChange={(e) => setUploadTopic(e.target.value)}
                className="w-full mt-2 px-4 py-3 rounded-full bg-[#0F172A] border border-white/10 text-white text-sm outline-none"
              >
                <option value="">Select Topic to Upload Into</option>
                {topics.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
              <div className="mt-3 p-3 rounded-xl bg-[#0F172A] border border-white/5">
                <div className="text-[10px] font-bold text-slate-500 uppercase">
                  Current Selection
                </div>
                <div className="font-black text-sm mt-1">
                  {normalize(subject).toUpperCase()} /{" "}
                  <span className="text-emerald-400">
                    {uploadTopic || "..."}
                  </span>
                </div>
              </div>

              {/* DIAGRAM — same as Drill */}
              <label className="text-[10px] font-bold tracking-widest text-slate-500 mt-4 block">
                DIAGRAM IMAGE LINK (Optional — fills only empty diagram_url
                cells)
              </label>
              <input
                value={diagramUrl}
                onChange={(e) => setDiagramUrl(e.target.value)}
                placeholder="https://... diagram image link"
                className="w-full mt-2 px-4 py-3 rounded-full bg-[#0F172A] border border-white/10 text-white text-sm outline-none"
              />
              {diagramUrl && (
                <div className="mt-2 p-2 rounded-xl bg-[#0F172A] border border-white/10">
                  <img
                    src={diagramUrl}
                    alt="Diagram preview"
                    className="w-full max-h-[180px] object-contain rounded-lg"
                  />
                  <p className="text-[10px] text-slate-500 mt-1 text-center">
                    Preview — if e no show, link no correct
                  </p>
                </div>
              )}
              {!diagramUrl && csvDiagrams.length > 0 && (
                <div className="mt-2 p-2 rounded-xl bg-[#0F172A] border border-white/10">
                  <p className="text-[10px] text-slate-400 mb-2 text-center">
                    Preview from CSV — {csvDiagrams.length} diagram
                    {csvDiagrams.length > 1 ? "s" : ""} found
                  </p>
                  <div className="grid grid-cols-5 gap-2">
                    {csvDiagrams.map((url, i) => (
                      <div key={i} className="relative">
                        <button
                          type="button"
                          onClick={() => setSelectedCsvDiagram(url)}
                          className="w-full cursor-pointer hover:opacity-80 active:scale-95 transition"
                          title="Tap to enlarge"
                        >
                          <img
                            src={url}
                            alt={`Q${i + 1} diagram`}
                            className="w-full h-[60px] object-contain rounded-lg bg-white/5 border border-white/10 pointer-events-none"
                          />
                          <span className="block text-[9px] text-slate-400 mt-1">
                            Tap to enlarge
                          </span>
                        </button>
                        <span className="absolute top-0 left-0 text-[9px] bg-black/70 text-white px-1 rounded-br-md">
                          Q{i + 1}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* FILE DROP — keep Live's own */}
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDragOver(true);
                }}
                onDragLeave={() => setIsDragOver(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setIsDragOver(false);
                  processFile(e.dataTransfer.files[0]);
                }}
                className={`relative mt-4 border-2 border-dashed rounded-[20px] p-8 text-center transition-all ${isDragOver ? "border-amber-400 bg-amber-400/10" : "border-white/10 bg-[#0F172A]/50"}`}
              >
                <input
                  type="file"
                  accept=".csv"
                  onChange={(e) => processFile(e.target.files[0])}
                  className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                />
                <div className="pointer-events-none">
                  <div className="text-2xl">📄</div>
                  <p className="text-sm font-semibold text-slate-300 mt-2">
                    {fileName
                      ? `📄 ${fileName} • ${csvRowCount} Qs`
                      : "Drag & drop CSV here or click"}
                  </p>
                </div>
              </div>

              <textarea
                value={csvText}
                onChange={(e) => setCsvText(e.target.value)}
                placeholder="question_text,option_a,option_b,option_c,option_d,correct,explanation,topic,diagram_url"
                className="w-full h-[180px] mt-4 p-4 rounded-[16px] bg-[#0F172A] border border-white/10 text-slate-300 text-[12px] font-mono outline-none"
              />
              {csvText.trim() && (
                <div className="mt-4 space-y-2 text-slate-100">
                  <p className="text-[11px] font-bold text-slate-400 uppercase tracking-widest">
                    Preview — first 3 rows
                  </p>
                  {csvText
                    .trim()
                    .split("\n")
                    .slice(1, 4)
                    .map((line, i) => {
                      const cols =
                        line
                          .match(/"([^"]*)"|[^,]+/g)
                          ?.map((c) => c.trim().replace(/^"|"$/g, "")) || [];
                      return (
                        <div
                          key={i}
                          className="bg-[#0F172A] border border-white/10 rounded-xl p-3 text-[12px]"
                        >
                          <div className="text-white font-bold">
                            Q{i + 1}: <MathText text={cols[0] || ""} />
                          </div>
                          <div className="mt-1 flex flex-wrap gap-x-3 text-slate-200">
                            <span>
                              A. <MathText text={cols[1] || ""} />
                            </span>
                            <span>
                              B. <MathText text={cols[2] || ""} />
                            </span>
                            <span>
                              C. <MathText text={cols[3] || ""} />
                            </span>
                            <span>
                              D. <MathText text={cols[4] || ""} />
                            </span>
                          </div>
                        </div>
                      );
                    })}
                </div>
              )}

              <button
                onClick={handleUpload}
                disabled={uploading || !uploadTopic}
                className={`w-full mt-5 py-3.5 rounded-full font-black text-[14px] ${uploading || !uploadTopic ? "bg-white/10 text-white/30 cursor-not-allowed" : "bg-gradient-to-br from-amber-400 to-amber-500 text-black shadow-[0_8px_24px_rgba(251,191,36,0.25)]"}`}
              >
                {uploading
                  ? "⏳ Uploading..."
                  : `➕ Append ${csvRowCount > 0 ? `${csvRowCount} Questions` : "Questions"} to ${uploadTopic || "..."}`}
              </button>
              <div className="grid grid-cols-2 gap-2 mt-2">
                <button
                  onClick={() => setCsvText("")}
                  className="py-2.5 bg-[#0F172A] border border-white/10 rounded-xl text-[12px] font-bold text-slate-400"
                >
                  Clear
                </button>
                <button
                  onClick={() => {
                    navigator.clipboard.writeText(csvText);
                    setStatus("📋 Copied");
                    setTimeout(() => setStatus(""), 2000);
                  }}
                  className="py-2.5 bg-[#0F172A] border border-white/10 rounded-xl text-[12px] font-bold text-slate-400"
                >
                  Copy
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
      {selectedCsvDiagram && (
        <div
          className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4"
          onClick={() => setSelectedCsvDiagram(null)}
        >
          <div
            className="bg-[#0F172A] rounded-2xl p-3 max-w-[95vw] max-h-[90vh] border border-white/10"
            onClick={(e) => e.stopPropagation()}
          >
            <img
              src={selectedCsvDiagram}
              alt="Enlarged diagram"
              className="max-w-full max-h-[70vh] object-contain rounded-lg bg-white"
            />
            <button
              onClick={() => setSelectedCsvDiagram(null)}
              className="mt-3 w-full py-2 rounded-xl bg-white text-black text-sm font-bold"
            >
              Close ✕
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
