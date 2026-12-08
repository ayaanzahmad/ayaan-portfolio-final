"use client";

import { useState } from "react";
import Crest from "./Crest";
import { ArrowUpRight } from "./Icons";

/** `base` is "" on the home page and "/" on project pages. */
export default function SiteHeader({ base = "" }: { base?: "" | "/" }) {
  const [open, setOpen] = useState(false);
  const links: [string, string][] = [
    ["Profile", "#profile"],
    ["Selected work", "#work"],
    ["Experience", "#experience"],
  ];
  return (
    <header className="site-header" id="site-header">
      <div className="wrap">
        <a className="brand" href={base ? "/" : "#top"} aria-label="Ayaan Ahmad, home">
          <Crest />
        </a>
        <nav
          aria-label="Main"
          className={open ? "nav is-open" : "nav"}
          id="main-nav"
          onClick={(e) => {
            if ((e.target as Element).closest("a")) setOpen(false);
          }}
        >
          {links.map(([label, hash]) => (
            <a key={hash} href={base + hash}>
              {label}
            </a>
          ))}
          <a className="nav-cta" href={base + "#contact"}>
            Let’s connect <ArrowUpRight />
          </a>
        </nav>
        <button
          type="button"
          className="menu-toggle"
          aria-expanded={open}
          aria-controls="main-nav"
          aria-label={open ? "Close menu" : "Open menu"}
          onClick={() => setOpen((o) => !o)}
        >
          <span />
        </button>
      </div>
    </header>
  );
}
