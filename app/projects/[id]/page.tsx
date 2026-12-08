import { getProject, projects } from "@/app/data";
import { caseStudies } from "@/app/case-studies";
import { notFound } from "next/navigation";
import Link from "next/link";
import Corners from "@/components/Corners";
import ProjectBody from "@/components/ProjectBody";
import { ArrowLeft } from "@/components/Icons";

export function generateStaticParams() {
  return projects.map((p) => ({ id: p.id }));
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const p = getProject((await params).id);
  return {
    title: p ? `${p.title} — Ayaan Ahmad` : "Project not found",
    description: p?.description,
  };
}

export default async function ProjectPage({ params }: { params: Promise<{ id: string }> }) {
  const p = getProject((await params).id);
  if (!p) notFound();
  const i = projects.indexOf(p);
  const prev = projects[(i - 1 + projects.length) % projects.length];
  const next = projects[(i + 1) % projects.length];

  return (
    <div id="page">
      <Corners page="project" />
      <main id="main" className="project-page">
        <article className="project-sheet">
          <ProjectBody
            project={p}
            study={caseStudies[p.id]}
            asPage
            nav={
              <div className="pb-next">
                <Link href={`/projects/${prev.id}`}>
                  <small>← Previous</small>
                  <strong>{prev.title}</strong>
                </Link>
                <Link className="r" href={`/projects/${next.id}`}>
                  <small>Next →</small>
                  <strong>{next.title}</strong>
                </Link>
              </div>
            }
          />
          <div className="pb-back">
            <Link className="button" href="/">
              <ArrowLeft /> Back to all work
            </Link>
          </div>
        </article>
      </main>
    </div>
  );
}
