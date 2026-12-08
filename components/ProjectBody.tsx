import type { ReactNode } from "react";
import type { Project } from "@/app/data";
import type { CaseStudy } from "@/app/case-studies";
import { ArrowUpRight } from "./Icons";

/**
 * Everything about one project: what I did first, then the story.
 * Used inside the gallery's panel and on /projects/[id].
 */
export default function ProjectBody({
  project: p,
  study: c,
  titleId,
  asPage = false,
  nav,
}: {
  project: Project;
  study: CaseStudy;
  titleId?: string;
  asPage?: boolean;
  nav?: ReactNode;
}) {
  const Title = asPage ? "h1" : "h2";
  return (
    <div className="pb">
      <div className="pb-side">
        <p className="eyebrow label">
          Project {p.number} · {p.category}
        </p>
        <Title className="pb-title" id={titleId}>
          {p.title}
        </Title>
        <p className="pb-role">
          {p.role}
          <span>{p.period}</span>
        </p>
        <p className="pb-desc">{p.description}</p>

        <div className="pb-did">
          <h3>What I did</h3>
          <ol>
            {p.highlights.map((h) => (
              <li key={h}>{h}</li>
            ))}
          </ol>
        </div>

        <ul className="chips" aria-label="Focus areas">
          {p.tech.map((t) => (
            <li key={t}>{t}</li>
          ))}
        </ul>

        {p.link && (
          <div className="pb-actions">
            <a className="button" href={p.link} target="_blank" rel="noreferrer">
              {p.linkLabel ?? "Visit"} <ArrowUpRight />
            </a>
          </div>
        )}
      </div>

      <div className="pb-main">
        <figure
          className={p.artKind === "logo" ? "pb-art is-logo" : "pb-art"}
          style={p.artBackground ? { background: p.artBackground } : undefined}
        >
          <img src={p.art} alt={c.caption} />
        </figure>

        <div className="pb-facts">
          {c.facts.map((f) => (
            <div key={f.label}>
              <strong>{f.value}</strong>
              <span>{f.label}</span>
            </div>
          ))}
        </div>

        <p className="pb-lead">{c.lead}</p>
        <div className="pb-story">
          {c.sections.map((s) => (
            <article key={s.title}>
              <h4>{s.title}</h4>
              <p>{s.body}</p>
            </article>
          ))}
        </div>

        {nav}
      </div>
    </div>
  );
}
