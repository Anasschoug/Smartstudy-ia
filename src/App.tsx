import { useEffect, useState } from "react";
import { onAuthStateChanged, signOut, type User } from "firebase/auth";
import type { LucideIcon } from "lucide-react";
import {
  BookOpen, Menu, X, ChevronRight, Home, FileText, Layers, Lightbulb,
  Search, CalendarDays, PenLine, Cpu, Cloud, Sparkles, LogOut, ArrowRight,
  Upload, Copy, Lock, History, Zap,
} from "lucide-react";
import { auth, login, loadConfig, cfg, saveItem, listItems, type StudyItem } from "./firebase";
import { runTask, isHeavy, type TaskType } from "./ai";
import { pdfToText } from "./pdf";
import { TOOLS } from "./tools";
import HistoryRow from "./HistoryRow";
type View = "home" | "history" | TaskType;

const isLocal = (s: string) => s === "on_device";

/* ---------- mini rendu Markdown (sans dangerouslySetInnerHTML) ---------- */
function inline(s: string) {
  return s.split(/\*\*(.+?)\*\*/g).map((part, i) =>
    i % 2 ? <strong key={i}>{part}</strong> : <span key={i}>{part}</span>
  );
}
function Markdown({ text }: { text: string }) {
  return (
    <>
      {text.split("\n").map((line, i) => {
        const l = line.trimEnd();
        if (!l.trim()) return <div key={i} className="md-space" />;
        if (l.startsWith("### ")) return <h3 key={i}>{inline(l.slice(4))}</h3>;
        if (l.startsWith("## ")) return <h2 key={i}>{inline(l.slice(3))}</h2>;
        if (l.startsWith("# ")) return <h2 key={i}>{inline(l.slice(2))}</h2>;
        if (/^\s*[-*•]\s+/.test(l))
          return <p key={i} className="md-list">• {inline(l.replace(/^\s*[-*•]\s+/, ""))}</p>;
        return <p key={i}>{inline(l)}</p>;
      })}
    </>
  );
}

interface Result { text: string; source: string; heavy: boolean; type: TaskType }

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [view, setView] = useState<View>("home");
  const [menu, setMenu] = useState(false);
  const [text, setText] = useState("");
  const [res, setRes] = useState<Result | null>(null);
  const [items, setItems] = useState<StudyItem[]>([]);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState("");
  const [toast, setToast] = useState("");
  const [online, setOnline] = useState(navigator.onLine);
  const [maxLocal, setMaxLocal] = useState(4000);

  async function refresh(uid: string) {
    try {
      setItems(await listItems(uid));
    } catch (e: any) {
      console.error("listItems:", e);
      show("Historique : " + (e?.message ?? "erreur"));
    }
  }

  useEffect(() => {
    loadConfig()
      .then(() => setMaxLocal(cfg("max_local_chars").asNumber() || 4000))
      .catch(() => {});
    const un = onAuthStateChanged(auth, (u) => {
      setUser(u);
      if (u) refresh(u.uid);
    });
    const on = () => setOnline(true);
    const off = () => setOnline(false);
    addEventListener("online", on);
    addEventListener("offline", off);
    return () => {
      un();
      removeEventListener("online", on);
      removeEventListener("offline", off);
    };
  }, []);

  // fausse barre de progression pendant le traitement
  useEffect(() => {
    if (!busy) { setProgress(0); return; }
    const t = setInterval(() => setProgress((p) => Math.min(p + 6, 90)), 400);
    return () => clearInterval(t);
  }, [busy]);

  function show(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(""), 3500);
  }

  function goTo(v: View) {
    setView(v);
    setError("");
    setMenu(false);
  }

  async function generate(type: TaskType) {
    setError("");
    if (isHeavy(type) && !online) {
      setError("Cette tâche nécessite Internet (IA cloud). Reconnecte-toi.");
      return;
    }
    if (!isHeavy(type) && text.length > maxLocal) {
      setError(`Texte trop long pour le mode local (${maxLocal} caractères max). Utilise « Analyser un cours » (cloud).`);
      return;
    }
    setBusy(true);
    try {
      const r = await runTask(type, text);
      setRes({ ...r, type });
      setProgress(100);
      if (user) {
        try {
          await saveItem(user.uid, type, text.slice(0, 2000), r.text, r.source);
        } catch (e: any) {
          console.error("saveItem:", e);
          show("Sauvegarde : " + (e?.message ?? "erreur"));
        }
        await refresh(user.uid);
      }
    } catch (e: any) {
      setError(e?.message ?? "Erreur inconnue");
    }
    setBusy(false);
  }

  async function onPdf(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    if (!f) return;
    try {
      setText(await pdfToText(f));
      show("PDF chargé");
    } catch {
      setError("Impossible de lire ce PDF.");
    }
  }

  function openItem(i: StudyItem) {
    const type = i.type as TaskType;
    setRes({ text: i.output, source: i.source, heavy: isHeavy(type), type });
    goTo(type);
  }

  /* ------------------------- Écran de connexion ------------------------- */
  if (!user)
    return (
      <div className="app-shell" style={{ justifyContent: "center" }}>
        <div className="page-content" style={{ width: "100%", maxWidth: 900, alignSelf: "center" }}>
          <div className="hero-card">
            <div className="hero-copy">
              <span className="hero-tag"><Sparkles size={12} /> HYBRID AI · FIREBASE AI LOGIC</span>
              <h2>SmartStudy <em>AI</em></h2>
              <p>
                Résume, révise et explique sur ton appareil, même sans Internet.
                Retrouve la connexion pour des analyses approfondies dans le cloud.
              </p>
              <button className="hero-button" onClick={() => login().catch((e) => alert(e.message))}>
                Se connecter avec Google <ArrowRight size={14} />
              </button>
            </div>
            <div className="hero-visual">
              <div className="orbit orbit-one" />
              <div className="orbit orbit-two" />
              <div className="hero-core"><BookOpen size={44} /><Sparkles className="core-spark" size={16} /></div>
              <div className="float-card float-one"><Cpu size={13} /> Local</div>
              <div className="float-card float-two"><Cloud size={13} /> Cloud</div>
              <div className="float-card float-three"><Lock size={13} /> Privé</div>
            </div>
          </div>
        </div>
      </div>
    );

  const tool = TOOLS.find((t) => t.key === view);
  const pageTitle = view === "home" ? "Accueil" : view === "history" ? "Historique" : tool!.title;
  const localCount = items.filter((i) => isLocal(i.source)).length;
  const initial = (user.displayName || user.email || "?")[0].toUpperCase();

  /* ------------------------------ Interface ------------------------------ */
  return (
    <div className="app-shell">
      {/* ----- Sidebar ----- */}
      <aside className={"sidebar" + (menu ? " open" : "")}>
        <div className="brand">
          <div className="brand-mark"><BookOpen size={19} /></div>
          <span>SmartStudy <span className="brand-ai">AI</span></span>
          <button className="mobile-close" onClick={() => setMenu(false)}><X size={18} /></button>
        </div>

        <div className="nav-caption">NAVIGATION</div>
        <nav>
          <button className={"nav-item" + (view === "home" ? " active" : "")} onClick={() => goTo("home")}>
            <Home size={16} /> Accueil
          </button>
          {TOOLS.map((t) => (
            <button key={t.key} className={"nav-item" + (view === t.key ? " active" : "")} onClick={() => goTo(t.key)}>
              <t.icon size={16} /> {t.title.split(" ")[0]} {t.heavy ? "☁️" : "⚡"}
              <ChevronRight className="nav-chevron" size={14} />
            </button>
          ))}
          <button className={"nav-item" + (view === "history" ? " active" : "")} onClick={() => goTo("history")}>
            <History size={16} /> Historique
          </button>
        </nav>

        <div className="sidebar-bottom">
          <div className="hybrid-card">
            <div className="hybrid-card-icon"><Zap size={14} /></div>
            <strong>IA hybride</strong>
            <p>Gemini Nano sur l'appareil pour les tâches légères, cloud pour les tâches lourdes.</p>
            <div className="hybrid-status"><span /> {online ? "En ligne" : "Hors ligne : mode local"}</div>
          </div>
          <div className="profile-row">
            <div className="avatar">{initial}</div>
            <div className="profile-info">
              <strong>{user.displayName ?? "Étudiant"}</strong>
              <span>{user.email}</span>
            </div>
            <button className="icon-button" title="Déconnexion" onClick={() => signOut(auth)}>
              <LogOut size={16} />
            </button>
          </div>
        </div>
      </aside>
      {menu && <div className="mobile-backdrop" onClick={() => setMenu(false)} />}

      {/* ----- Zone principale ----- */}
      <div className="main-area">
        <header className="topbar">
          <div className="topbar-left">
            <button className="mobile-menu" onClick={() => setMenu(true)}><Menu size={20} /></button>
            <span className="breadcrumb">SmartStudy</span>
            <ChevronRight size={13} className="breadcrumb" />
            <strong>{pageTitle}</strong>
          </div>
          <div className="topbar-right">
            <div className="system-status">
              <span style={online ? undefined : { background: "#e05a5a", boxShadow: "0 0 0 3px #e05a5a22" }} />
              {online ? "Connecté" : "Hors ligne"}
            </div>
            <div className="top-avatar">
              {user.photoURL ? <img src={user.photoURL} alt="" referrerPolicy="no-referrer" /> : initial}
            </div>
          </div>
        </header>

        <main className="page-content">
          {/* ===== Accueil ===== */}
          {view === "home" && (
            <>
              <div className="page-intro">
                <span className="eyebrow">TABLEAU DE BORD</span>
                <h1>Bonjour{user.displayName ? `, ${user.displayName.split(" ")[0]}` : ""}<span className="accent-dot">.</span></h1>
                <p>Que veux-tu réviser aujourd'hui ?</p>
              </div>

              <div className="hero-card">
                <div className="hero-copy">
                  <span className="hero-tag"><Sparkles size={12} /> IA HYBRIDE</span>
                  <h2>Étudie partout, <em>même hors ligne</em></h2>
                  <p>Les résumés, flashcards et explications tournent sur ton appareil. Les analyses lourdes passent par le cloud quand tu as Internet.</p>
                  <button className="hero-button" onClick={() => goTo("summary")}>
                    Commencer <ArrowRight size={14} />
                  </button>
                </div>
                <div className="hero-visual">
                  <div className="orbit orbit-one" />
                  <div className="orbit orbit-two" />
                  <div className="hero-core"><BookOpen size={44} /><Sparkles className="core-spark" size={16} /></div>
                  <div className="float-card float-one"><Cpu size={13} /> Local</div>
                  <div className="float-card float-two"><Cloud size={13} /> Cloud</div>
                  <div className="float-card float-three"><Lock size={13} /> Privé</div>
                </div>
              </div>

              <div className="section-title">
                <div><span className="eyebrow">OUTILS</span><h2>Que veux-tu faire ?</h2></div>
                <span className="tool-count">{TOOLS.length} OUTILS</span>
              </div>
              <div className="tool-grid">
                {TOOLS.map((t) => (
                  <button key={t.key} className="tool-card" onClick={() => goTo(t.key)}>
                    <div className={"tool-icon " + t.color}><t.icon size={19} /></div>
                    <div className="tool-card-copy">
                      <strong>{t.title}</strong>
                      <p>{t.desc}</p>
                    </div>
                    <ArrowRight className="tool-arrow" size={16} />
                  </button>
                ))}
              </div>

              <div className="quick-stats">
                <div className="stat-card">
                  <div className="stat-icon violet"><FileText size={16} /></div>
                  <div><span>Générations</span><strong>{items.length}</strong></div>
                </div>
                <div className="stat-card">
                  <div className="stat-icon green"><Cpu size={16} /></div>
                  <div><span>En local</span><strong>{localCount}</strong></div>
                </div>
                <div className="stat-card">
                  <div className="stat-icon blue"><Cloud size={16} /></div>
                  <div><span>Dans le cloud</span><strong>{items.length - localCount}</strong></div>
                </div>
              </div>

              <div className="recent-section">
                <div className="section-title">
                  <div><span className="eyebrow">RÉCENT</span><h2>Dernières générations</h2></div>
                  {items.length > 0 && (
                    <button className="text-button" onClick={() => goTo("history")}>
                      Tout voir <ChevronRight size={13} />
                    </button>
                  )}
                </div>
                {items.length === 0 ? (
                  <div className="empty-history">
                    <div className="history-icon"><History size={16} /></div>
                    <div><strong>Aucun historique</strong><p>Tes résultats apparaîtront ici.</p></div>
                    <button className="secondary-button" onClick={() => goTo("summary")}>Essayer</button>
                  </div>
                ) : (
                  <div className="history-list">
                    {items.slice(0, 4).map((i) => <HistoryRow key={i.id} item={i} onOpen={openItem} />)}
                  </div>
                )}
              </div>
            </>
          )}

          {/* ===== Historique ===== */}
          {view === "history" && (
            <>
              <div className="page-intro">
                <span className="eyebrow">SAUVEGARDE FIRESTORE</span>
                <h1>Historique<span className="accent-dot">.</span></h1>
                <p>Retrouve tout ce que tu as généré.</p>
              </div>
              {items.length === 0 ? (
                <div className="empty-history">
                  <div className="history-icon"><History size={16} /></div>
                  <div><strong>Aucun historique</strong><p>Lance une première génération.</p></div>
                </div>
              ) : (
                <div className="history-list">
                  {items.map((i) => <HistoryRow key={i.id} item={i} onOpen={openItem} />)}
                </div>
              )}
            </>
          )}

          {/* ===== Page d'un outil ===== */}
          {tool && (
            <>
              <div className="page-intro">
                <span className="eyebrow">{tool.heavy ? "IA CLOUD" : "IA LOCALE · GEMINI NANO"}</span>
                <h1>{tool.title}<span className="accent-dot">.</span></h1>
                <p>{tool.desc}</p>
              </div>

              <div className="workspace-grid">
                {/* Entrée */}
                <section className="panel">
                  <div className="panel-heading">
                    <div>
                      <span className="eyebrow">ENTRÉE</span>
                      <h2>Ton contenu</h2>
                      <p>Colle ton texte ou charge un PDF.</p>
                    </div>
                    <div className="feature-icon"><tool.icon size={18} /></div>
                  </div>

                  <div className="label-row">
                    <label>Texte du cours</label>
                    <span className="char-count">
                      {text.length}{!tool.heavy ? ` / ${maxLocal}` : ""} caractères
                    </span>
                  </div>
                  <textarea
                    value={text}
                    onChange={(e) => setText(e.target.value)}
                    placeholder="Colle tes notes ici…"
                  />

                  <label className="secondary-button" style={{ display: "inline-flex", alignItems: "center", gap: 6, marginTop: 12, cursor: "pointer" }}>
                    <Upload size={12} /> Charger un PDF
                    <input type="file" accept="application/pdf" onChange={onPdf} hidden />
                  </label>

                  <div className="privacy-note">
                    {tool.heavy
                      ? <><Cloud size={12} /> Cette tâche est envoyée au cloud (Internet requis).</>
                      : <><Lock size={12} /> Traité sur ton appareil quand Gemini Nano est disponible.</>}
                  </div>

                  <button className="primary-button generate-button" disabled={busy || !text.trim()} onClick={() => generate(tool.key)}>
                    {busy ? <><span className="spinner" /> Génération…</> : <><Sparkles size={14} /> Générer</>}
                  </button>

                  {busy && (
                    <div className="progress-wrap">
                      <div className="progress-label"><span>Traitement</span><span>{progress}%</span></div>
                      <div className="progress-track"><div style={{ width: progress + "%" }} /></div>
                      <small>{tool.heavy ? "Analyse dans le cloud…" : "Traitement local…"}</small>
                    </div>
                  )}
                  {error && <div className="error-box">{error}</div>}
                </section>

                {/* Sortie */}
                <section className="panel output-panel">
                  <div className="output-top">
                    <div><span className="eyebrow">RÉSULTAT</span><h2>Sortie</h2></div>
                    {res && res.type === tool.key && (
                      <div className={"source-pill " + (isLocal(res.source) ? "local" : "cloud")}>
                        <span /> {isLocal(res.source) ? "Local · Gemini Nano" : "Cloud"}
                      </div>
                    )}
                  </div>

                  {busy ? (
                    <div className="loading-output"><div className="spinner dark" /> Génération en cours…</div>
                  ) : res && res.type === tool.key ? (
                    <div className="result-content">
                      <Markdown text={res.text} />
                      <button
                        className="secondary-button"
                        onClick={() => { navigator.clipboard.writeText(res.text); show("Copié dans le presse-papiers"); }}
                      >
                        <Copy size={11} style={{ verticalAlign: "-1px" }} /> Copier
                      </button>
                    </div>
                  ) : (
                    <div className="empty-output">
                      <div className="empty-art"><Sparkles size={26} /></div>
                      <h3>Aucun résultat pour l'instant</h3>
                      <p>Ajoute ton contenu puis clique sur « Générer ».</p>
                      <div className="output-tip"><Zap size={11} /> Astuce : coupe le Wi-Fi pour tester le mode local.</div>
                    </div>
                  )}
                </section>
              </div>
            </>
          )}

          <div className="footer">
            <span>SmartStudy AI · Firebase AI Logic Hybrid Inference</span>
            <span>Local : Gemini Nano · Cloud : {cfg("cloud_model").asString() || "Gemini"}</span>
          </div>
        </main>
      </div>

      {!online && (
        <div className="setup-banner">Hors ligne : seules les tâches locales (⚡) fonctionnent.</div>
      )}
      {toast && (
        <div className="toast">{toast}<button onClick={() => setToast("")}><X size={13} /></button></div>
      )}
    </div>
  );
}
