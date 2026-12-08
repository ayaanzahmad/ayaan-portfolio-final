"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent as ReactPointerEvent,
} from "react";
import Link from "next/link";
import { experience, projects } from "@/app/data";
import ProjectFace, { accentStyle } from "./ProjectFace";

type View = "featured" | "full" | "experience";

const N = projects.length;
const mod = (a: number, b: number) => ((a % b) + b) % b;

const VIEWS: { id: View; label: string; hash: string }[] = [
  { id: "featured", label: "Featured", hash: "" },
  { id: "full", label: "Full", hash: "#full" },
  { id: "experience", label: "Experience", hash: "#experience" },
];

function Arrow() {
  return (
    <svg className="arrow" viewBox="0 0 12 12" fill="none" aria-hidden="true">
      <path d="M3 9 9 3M4 3h5v5" stroke="currentColor" strokeWidth="1.2" />
    </svg>
  );
}

export default function Stage() {
  const [view, setView] = useState<View>("featured");
  const [active, setActive] = useState(0);
  const [exp, setExp] = useState(0);
  const [profileOpen, setProfileOpen] = useState(false);
  const [vw, setVw] = useState(1280);
  const [dragging, setDragging] = useState(false);

  const profileButton = useRef<HTMLButtonElement>(null);
  const closeButton = useRef<HTMLButtonElement>(null);
  const drag = useRef({ x: 0, active: false, moved: false, total: 0 });
  const wheel = useRef({ acc: 0, last: 0 });

  /* ── URL hash ↔ state ─────────────────────────────────── */

  useEffect(() => {
    const read = () => {
      const h = window.location.hash;
      if (h === "#profile") setProfileOpen(true);
      else if (h === "#full") setView("full");
      else if (h === "#experience") setView("experience");
      else if (h === "#work" || h === "") setView("featured");
    };
    read();
    window.addEventListener("hashchange", read);
    return () => window.removeEventListener("hashchange", read);
  }, []);

  const writeHash = useCallback((hash: string) => {
    try {
      const url = window.location.pathname + window.location.search + hash;
      window.history.replaceState(null, "", url);
    } catch {
      /* some embedded contexts forbid it; the view still changes */
    }
  }, []);

  const changeView = (next: View) => {
    setView(next);
    writeHash(VIEWS.find((v) => v.id === next)!.hash);
  };

  const openProfile = () => {
    setProfileOpen(true);
    writeHash("#profile");
  };
  const closeProfile = useCallback(() => {
    setProfileOpen(false);
    writeHash(VIEWS.find((x) => x.id === view)!.hash);
  }, [view, writeHash]);

  // Move focus into the sheet when it opens, and back to the trigger when it
  // closes (after `inert` has been lifted from the page behind it).
  const wasOpen = useRef(false);
  useEffect(() => {
    if (profileOpen) closeButton.current?.focus();
    else if (wasOpen.current) profileButton.current?.focus();
    wasOpen.current = profileOpen;
  }, [profileOpen]);

  /* ── Sizing ───────────────────────────────────────────── */

  useEffect(() => {
    const measure = () => setVw(window.innerWidth);
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, []);

  const mobile = vw < 760;
  const cw = mobile
    ? Math.round(vw * 0.66)
    : Math.round(Math.min(560, Math.max(360, vw * 0.4)));
  const ch = Math.round(mobile ? cw * 1.12 : cw * 0.64);
  const R = Math.round(cw * 2.2);
  const stepDeg = ((cw * 1.1) / R) * (180 / Math.PI);

  /* ── Gallery controls ─────────────────────────────────── */

  const step = useCallback((dir: 1 | -1) => {
    setActive((a) => mod(a + dir, N));
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (profileOpen) {
        if (e.key === "Escape") closeProfile();
        return;
      }
      if (view !== "featured") return;
      if (e.key === "ArrowRight") step(1);
      if (e.key === "ArrowLeft") step(-1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [profileOpen, view, step, closeProfile]);

  useEffect(() => {
    const move = (e: PointerEvent) => {
      const d = drag.current;
      if (!d.active) return;
      const dx = e.clientX - d.x;
      d.total += Math.abs(dx);
      if (d.total > 8) d.moved = true;
      if (Math.abs(dx) > 70) {
        step(dx < 0 ? 1 : -1);
        d.x = e.clientX;
      }
    };
    const up = () => {
      if (!drag.current.active) return;
      drag.current.active = false;
      setDragging(false);
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
    return () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
    };
  }, [step]);

  const onPointerDown = (e: ReactPointerEvent) => {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    drag.current = { x: e.clientX, active: true, moved: false, total: 0 };
    setDragging(true);
  };

  const onWheel = (e: React.WheelEvent) => {
    const w = wheel.current;
    const delta = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
    w.acc += delta;
    const now = Date.now();
    if (Math.abs(w.acc) > 60 && now - w.last > 450) {
      step(w.acc > 0 ? 1 : -1);
      w.acc = 0;
      w.last = now;
    }
  };

  const current = projects[active];
  const currentExp = experience[exp];

  return (
    <div className="stage">
      <a className="skip-link" href="#main">
        Skip to content
      </a>

      <div inert={profileOpen} style={{ display: "contents" }}>
        <div className="corner corner--tl">
          <button type="button" onClick={() => changeView("featured")} className="corner--solo" style={{ color: "var(--fg)" }}>
            Ayaan Ahmad
          </button>
        </div>
        <div className="corner corner--tr">
          <button type="button" ref={profileButton} onClick={openProfile}>
            Profile
          </button>
        </div>
        <nav className="corner corner--bl" aria-label="Views">
          {VIEWS.map((v, i) => (
            <span key={v.id} style={{ display: "contents" }}>
              {i > 0 && (
                <span className="sep" aria-hidden="true">
                  /
                </span>
              )}
              <button
                type="button"
                aria-pressed={view === v.id}
                onClick={() => changeView(v.id)}
              >
                {v.label}
              </button>
            </span>
          ))}
        </nav>
        <div className="corner corner--br">
          <a href="mailto:ayaanzahmad@gmail.com">Let’s connect</a>
        </div>

        <main id="main" tabIndex={-1} style={{ outline: "none" }}>
          <h1 style={srOnly}>
            Ayaan Ahmad — software, systems and operations. Computer science at
            Georgia State.
          </h1>

          {view === "featured" && (
            <section
              className="stage-view view-fade"
              aria-roledescription="carousel"
              aria-label="Selected work"
            >
              <div
                className={dragging ? "gallery is-dragging" : "gallery"}
                onPointerDown={onPointerDown}
                onWheel={onWheel}
              >
                <div className="gallery-floor" aria-hidden="true" />
                <div
                  className="gallery-ring"
                  style={{ transform: `translateZ(${R}px)` }}
                >
                  {projects.map((p, i) => {
                    const off = mod(i - active + N / 2, N) - N / 2;
                    const hidden = Math.abs(off) > 2;
                    const style: CSSProperties = {
                      ...accentStyle(p.id),
                      width: cw,
                      height: ch,
                      marginLeft: -cw / 2,
                      marginTop: -ch / 2,
                      transform: `rotateY(${-off * stepDeg}deg) translateZ(${-R}px)`,
                    };
                    return (
                      <Link
                        key={p.id}
                        href={`/projects/${p.id}`}
                        className="card"
                        style={style}
                        data-off={off}
                        data-hidden={hidden}
                        tabIndex={off === 0 ? 0 : -1}
                        aria-hidden={hidden || undefined}
                        aria-label={`${p.title} — ${p.subtitle}`}
                        draggable={false}
                        onClick={(e) => {
                          if (drag.current.moved) {
                            e.preventDefault();
                          } else if (off !== 0) {
                            e.preventDefault();
                            setActive(i);
                          }
                        }}
                      >
                        <ProjectFace project={p} />
                      </Link>
                    );
                  })}
                </div>
              </div>

              <div className="gallery-caption" aria-live="polite">
                <span className="count">
                  {String(active + 1).padStart(2, "0")} /{" "}
                  {String(N).padStart(2, "0")}
                </span>
                <span className="name">{current.title}</span>
                <span className="sub">{current.description}</span>
              </div>

              <div className="gallery-steps">
                <button
                  type="button"
                  className="step"
                  aria-label="Previous project"
                  onClick={() => step(-1)}
                >
                  ←
                </button>
                <button
                  type="button"
                  className="step"
                  aria-label="Next project"
                  onClick={() => step(1)}
                >
                  →
                </button>
              </div>
            </section>
          )}

          {view === "full" && (
            <section className="stage-view view-fade index" aria-label="All projects">
              <ul className="index-list">
                {projects.map((p) => (
                  <li key={p.id}>
                    <Link href={`/projects/${p.id}`}>{p.title}</Link>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {view === "experience" && (
            <section className="stage-view view-fade index" aria-label="Experience">
              <ul className="index-list">
                {experience.map((x, i) => (
                  <li key={x.company}>
                    <button
                      type="button"
                      aria-pressed={exp === i}
                      onMouseEnter={() => setExp(i)}
                      onFocus={() => setExp(i)}
                      onClick={() => setExp(i)}
                    >
                      {x.company}
                    </button>
                  </li>
                ))}
              </ul>
              <div className="exp-detail" aria-live="polite">
                <p className="when">
                  {currentExp.date} · {currentExp.tag}
                </p>
                <p className="role">{currentExp.role}</p>
                <p className="body">{currentExp.body}</p>
              </div>
            </section>
          )}
        </main>
      </div>

      {profileOpen && (
        <Profile closeRef={closeButton} onClose={closeProfile} />
      )}
    </div>
  );
}

const srOnly: CSSProperties = {
  position: "absolute",
  width: 1,
  height: 1,
  margin: -1,
  padding: 0,
  overflow: "hidden",
  clip: "rect(0 0 0 0)",
  whiteSpace: "nowrap",
  border: 0,
};

function Profile({
  onClose,
  closeRef,
}: {
  onClose: () => void;
  closeRef: React.RefObject<HTMLButtonElement | null>;
}) {
  return (
    <div className="sheet" role="dialog" aria-modal="true" aria-label="Profile">
      <div className="corner corner--tl" style={{ color: "var(--fg)" }}>
        Ayaan Ahmad
      </div>
      <div className="corner corner--tr">
        <button type="button" ref={closeRef} onClick={onClose}>
          Close
        </button>
      </div>

      <div className="sheet-inner">
        <p className="eyebrow">Profile · Atlanta, Georgia</p>
        <h2>Curiosity across disciplines. Care in the details.</h2>
        <p className="lede">
          I like understanding how things work, and making them work better.
          That takes me from writing software and administering a Cisco server to
          organizing business workflows and documenting complex requirements.
          <br />
          <br />
          I’m pursuing a <strong>B.S. in Computer Science with a minor in
          Economics at Georgia State University</strong>, graduating in May 2028
          (3.76 GPA, Dean’s List in Spring and Fall 2025). I’m also studying
          USPTO registration exam materials and exploring opportunities at the
          intersection of technology and intellectual property. Teaching at GIC
          and tutoring through Rooh Review have shaped how I explain ideas and
          stay patient with difficult problems.
        </p>

        <div className="pillars">
          <div className="pillar">
            <p className="eyebrow">01 / Build</p>
            <h3>Software &amp; AI</h3>
            <p>
              From a clear specification to a working product, with careful
              testing along the way.
            </p>
            <p className="stack">
              Python · TypeScript · Go · Java
              <br />
              React · Next.js · REST APIs · SQL
            </p>
          </div>
          <div className="pillar">
            <p className="eyebrow">02 / Operate</p>
            <h3>Systems &amp; infrastructure</h3>
            <p>
              Hands-on administration and troubleshooting in my own server
              environment.
            </p>
            <p className="stack">
              Linux · Windows · Active Directory
              <br />
              DNS · VMware ESXi / vCenter · Docker
            </p>
          </div>
          <div className="pillar">
            <p className="eyebrow">03 / Connect</p>
            <h3>Operations &amp; detail</h3>
            <p>
              Bringing structure to teams, documentation, and processes with
              real-world consequences.
            </p>
            <p className="stack">
              Compliance workflows · Documentation
              <br />
              Team coordination · Technology &amp; IP interests
            </p>
          </div>
        </div>

        <div className="links">
          <a href="/resume.pdf" target="_blank" rel="noreferrer">
            Résumé <Arrow />
          </a>
          <a href="https://github.com/ayaanzahmad" target="_blank" rel="noreferrer">
            GitHub <Arrow />
          </a>
          <a
            href="https://linkedin.com/in/ayaan-ahmad-071673321"
            target="_blank"
            rel="noreferrer"
          >
            LinkedIn <Arrow />
          </a>
          <a href="mailto:ayaanzahmad@gmail.com">
            ayaanzahmad@gmail.com <Arrow />
          </a>
        </div>
      </div>
    </div>
  );
}
