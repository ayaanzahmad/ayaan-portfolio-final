import Link from "next/link";
import { projects } from "@/app/data";
import PageChrome from "@/components/PageChrome";

export const metadata = {
  title: "All work — Ayaan Ahmad",
  description: "Software, systems, and operations projects by Ayaan Ahmad.",
};

export default function Projects() {
  return (
    <>
      <PageChrome />
      <main
        id="main"
        className="stage"
        style={{ display: "grid", placeItems: "center", padding: "90px var(--pad)" }}
      >
        <h1 style={{ position: "absolute", width: 1, height: 1, overflow: "hidden", clip: "rect(0 0 0 0)" }}>
          All work
        </h1>
        <ul className="index-list">
          {projects.map((p) => (
            <li key={p.id}>
              <Link href={`/projects/${p.id}`}>{p.title}</Link>
            </li>
          ))}
        </ul>
      </main>
    </>
  );
}
