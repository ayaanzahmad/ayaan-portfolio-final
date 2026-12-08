/** The reference-style corner labels, fixed to the screen. */
export default function Corners({ home = true }: { home?: boolean }) {
  const base = home ? "" : "/";
  return (
    <>
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <div className="corner corner--tl label">
        <a href={home ? "#top" : "/"}>Ayaan Ahmad</a>
      </div>
      <nav className="corner corner--tr label" aria-label="Sections">
        <a href={base + "#profile"}>Profile</a>
        <a href={base + "#experience"}>Experience</a>
      </nav>
      <div className="corner corner--br label">
        <a href={base + "#contact"}>Let’s connect</a>
      </div>
    </>
  );
}
