import Link from "next/link";

/** The four corner labels, for pages that scroll (project pages, index). */
export default function PageChrome({
  position,
  total,
  next,
}: {
  position?: number;
  total?: number;
  next?: { href: string; label: string };
}) {
  return (
    <>
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <div className="corner corner--tl">
        <Link href="/" style={{ color: "var(--fg)" }}>
          Ayaan Ahmad
        </Link>
      </div>
      <div className="corner corner--tr">
        <Link href="/#full">All work</Link>
      </div>
      <div className="corner corner--bl">
        {position && total ? (
          <span style={{ padding: "0 4px", color: "var(--dim)" }}>
            {String(position).padStart(2, "0")} / {String(total).padStart(2, "0")}
          </span>
        ) : (
          <Link href="/#profile">Profile</Link>
        )}
      </div>
      <div className="corner corner--br">
        {next ? (
          <Link href={next.href} aria-label={`Next project: ${next.label}`}>
            Next →
          </Link>
        ) : (
          <a href="mailto:ayaanzahmad@gmail.com">Let’s connect</a>
        )}
      </div>
    </>
  );
}
