import Link from "next/link";

export const RESUME = "/resume.pdf";
export const RESUME_NAME = "Ayaan_Ahmad_Resume.pdf";

/** Reference-style corner labels, fixed to the screen. */
export default function Corners({ page }: { page: "work" | "about" | "project" }) {
  return (
    <>
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <div className="corner corner--tl label">
        <Link href="/">Ayaan Ahmad</Link>
      </div>
      <nav className="corner corner--tr label" aria-label="Pages">
        <Link href="/" aria-current={page === "work" ? "page" : undefined}>
          Work
        </Link>
        <Link href="/about" aria-current={page === "about" ? "page" : undefined}>
          About
        </Link>
        <a href={RESUME} download={RESUME_NAME}>
          Résumé ↓
        </a>
      </nav>
      <div className="corner corner--br label">
        <Link href="/about#contact">Let’s connect</Link>
      </div>
    </>
  );
}
