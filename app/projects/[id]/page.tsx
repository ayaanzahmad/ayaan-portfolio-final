import { getProject, projects } from "@/app/data";
import { caseStudies } from "@/app/case-studies";
import { notFound } from "next/navigation";
import Link from "next/link";
import PageChrome from "@/components/PageChrome";
import ProjectFace, { accentStyle } from "@/components/ProjectFace";

export function generateStaticParams() {
  return projects.map((p) => ({ id: p.id }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const p = getProject((await params).id);
  return {
    title: p ? `${p.title} — Ayaan Ahmad` : "Project not found",
    description: p?.description,
  };
}

function ArrowUpRight() {
  return (
    <svg className="arrow" viewBox="0 0 12 12" fill="none" aria-hidden="true">
      <path d="M3 9 9 3M4 3h5v5" stroke="currentColor" strokeWidth="1.2" />
    </svg>
  );
}

export default async function Detail({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const p = getProject((await params).id);
  if (!p) notFound();
  const c = caseStudies[p.id];
  const index = projects.indexOf(p);
  const next = projects[(index + 1) % projects.length];

  return (
    <div style={accentStyle(p.id)}>
      <PageChrome
        position={index + 1}
        total={projects.length}
        next={{ href: `/projects/${next.id}`, label: next.title }}
      />
      <main id="main" className="page">
        <div className="page-inner">
          <p className="eyebrow">
            {p.number} — {p.subtitle}
          </p>
          <h1>{p.title}</h1>
          <p className="intro">{p.description}</p>

          <figure
            className="page-hero"
            role="img"
            aria-label={c.caption}
            style={{ display: "block" }}
          >
            <ProjectFace project={p} large />
          </figure>

          <div className="meta">
            <div>
              <p className="eyebrow">My role</p>
              <p>{c.role}</p>
            </div>
            <div>
              <p className="eyebrow">Timeline</p>
              <p>{c.period}</p>
            </div>
            <div>
              <p className="eyebrow">Focus</p>
              <p>{p.tech.join(" · ")}</p>
            </div>
          </div>

          <section className="story" aria-label="Behind the work">
            <aside>
              <p className="eyebrow">Behind the work</p>
              <h2>{c.lead}</h2>
            </aside>
            <div>
              {c.sections.map((s, i) => (
                <article key={s.title}>
                  <span className="n">0{i + 1}</span>
                  <div>
                    <h3>{s.title}</h3>
                    <p>{s.body}</p>
                  </div>
                </article>
              ))}
            </div>
          </section>

          <section className="facts" aria-label="Project highlights">
            {c.facts.map((f) => (
              <div key={f.label}>
                <strong>{f.value}</strong>
                <span>{f.label}</span>
              </div>
            ))}
          </section>

          {c.link && (
            <div className="visit">
              <a
                className="pill"
                href={c.link}
                target="_blank"
                rel="noreferrer"
              >
                {c.linkLabel} <ArrowUpRight />
              </a>
            </div>
          )}

          <Link className="next" href={`/projects/${next.id}`}>
            <p className="eyebrow">Up next — {next.subtitle}</p>
            <h2>{next.title}</h2>
            <p>{next.description}</p>
          </Link>
        </div>
      </main>
    </div>
  );
}
