"use client";

import { useState } from "react";
import { experience } from "@/app/data";
import { ArrowUpRight } from "./Icons";

export default function Experience() {
  const [open, setOpen] = useState<Set<number>>(() => new Set([0]));
  const toggle = (i: number) =>
    setOpen((prev) => {
      const next = new Set(prev);
      if (next.has(i)) next.delete(i);
      else next.add(i);
      return next;
    });

  return (
    <section className="section" id="experience" aria-labelledby="xp-title">
      <div className="wrap">
        <div className="section-head">
          <p className="eyebrow" data-fade>
            03 / Experience
          </p>
          <h2 className="display" id="xp-title" data-reveal>
            <span className="line">
              <span style={{ ["--i" as string]: 0 }}>Different roles.</span>
            </span>
            <span className="line">
              <span style={{ ["--i" as string]: 1 }}>
                <em>A consistent approach.</em>
              </span>
            </span>
          </h2>
          <p className="lede" data-fade style={{ ["--i" as string]: 2 }}>
            Building, coordinating, and learning across technology, healthcare operations, and
            community leadership.
          </p>
        </div>

        <ul className="xp-list">
          {experience.map((x, i) => {
            const isOpen = open.has(i);
            const bodyId = `xp-body-${i}`;
            return (
              <li
                key={x.company}
                className={isOpen ? "xp is-open" : "xp"}
                data-fade
                style={{ ["--i" as string]: i % 3 }}
              >
                <button
                  type="button"
                  className="xp-head"
                  aria-expanded={isOpen}
                  aria-controls={bodyId}
                  onClick={() => toggle(i)}
                >
                  <span className="xp-date">{x.date}</span>
                  <span className="xp-main">
                    <span
                      className={
                        "xp-logo" + (x.logo ? (x.logo.kind === "tile" ? " is-tile" : " is-wordmark") : "")
                      }
                      style={x.logo?.background ? { background: x.logo.background } : undefined}
                      aria-hidden="true"
                    >
                      {x.logo ? <img src={x.logo.src} alt="" /> : x.monogram}
                    </span>
                    <span style={{ minWidth: 0 }}>
                      <span className="xp-company">{x.company}</span>
                      <span className="xp-role">{x.role}</span>
                    </span>
                  </span>
                  <span className="xp-tag">{x.tag}</span>
                  <span className="xp-toggle" aria-hidden="true" />
                </button>
                <div className="xp-body" id={bodyId} role="region" aria-label={`${x.company}: what I did`}>
                  <div>
                    <div className="xp-body-inner">
                      <div className="xp-bullets">
                        <ul>
                          {x.bullets.map((b) => (
                            <li key={b}>{b}</li>
                          ))}
                        </ul>
                        {x.projectId && (
                          <button
                            type="button"
                            className="ulink xp-link"
                            tabIndex={isOpen ? 0 : -1}
                            onClick={() =>
                              window.dispatchEvent(new CustomEvent("open-project", { detail: x.projectId }))
                            }
                          >
                            See the project <ArrowUpRight />
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
