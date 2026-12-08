import type { CSSProperties } from "react";
import type { Project } from "@/app/data";

// One hue per project. Everything else on the site is monochrome,
// so the colour does the work of telling the pieces apart.
const ACCENTS: Record<string, string> = {
  "00": "#ff6a3d",
  "04": "#3da9ff",
  dynamo: "#a78bfa",
  meticulous: "#34d399",
  "03": "#fbbf24",
  "05": "#f472b6",
};

export function accentFor(id: string) {
  return ACCENTS[id] ?? "#9ca3af";
}

export function accentStyle(id: string): CSSProperties {
  return { ["--accent" as string]: accentFor(id) };
}

/** The artwork for a project: a typographic panel, no images to load. */
export default function ProjectFace({
  project,
  large = false,
}: {
  project: Project;
  large?: boolean;
}) {
  return (
    <div className={large ? "card-face card-face--large" : "card-face"}>
      <div className="card-row">
        <span>{project.number}</span>
        <span>{project.category}</span>
      </div>
      <div className="card-title">{project.title}</div>
      <div className="card-row">
        <span>{project.subtitle}</span>
        <span>{project.keyAchievement ? project.keyAchievement.split(" · ")[0] : ""}</span>
      </div>
    </div>
  );
}
