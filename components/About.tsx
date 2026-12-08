import Link from "next/link";
import Experience from "./Experience";
import { ArrowUpRight } from "./Icons";
import { RESUME, RESUME_NAME } from "./Corners";

/** Everything about me, on its own page so the landing page is only the work. */
export default function About() {
  return (
    <>
      <section className="block" id="profile" aria-labelledby="profile-title">
        <div className="wrap block-grid">
          <p className="block-label label" data-fade>
            About
          </p>
          <div>
            <h1 className="statement" id="profile-title" data-reveal>
              <span className="line">
                <span style={{ ["--i" as string]: 0 }}>
                  I’m Ayaan, a software engineer and computer science student in Atlanta.
                </span>
              </span>
              <span className="line">
                <span style={{ ["--i" as string]: 2 }} className="muted">
                  I build AI and workflow automation, run my own infrastructure, and bring structure to operations.
                </span>
              </span>
            </h1>

            <div className="about-actions" data-fade style={{ ["--i" as string]: 3 }}>
              <a className="pill-light" href={RESUME} download={RESUME_NAME}>
                Download résumé ↓
              </a>
              <a className="ulink" href={RESUME} target="_blank" rel="noreferrer">
                View résumé <ArrowUpRight />
              </a>
              <Link className="ulink" href="/">
                See the work <ArrowUpRight />
              </Link>
            </div>

            <div className="cols">
              <div className="col" data-fade style={{ ["--i" as string]: 0 }}>
                <h3>Education</h3>
                <div className="edu-row">
                  <img src="/brands/gsu.png" alt="" width={30} height={32} />
                  <p className="big" style={{ marginTop: 0 }}>
                    Georgia State University
                  </p>
                </div>
                <p>B.S. Computer Science, minor in Economics. Expected May 2028.</p>
                <p>3.78 GPA. Coursework in data structures, database systems, discrete math, logic and computation, and econometrics.</p>
              </div>
              <div className="col" data-fade style={{ ["--i" as string]: 1 }}>
                <h3>What I work with</h3>
                <ul>
                  <li>Python, JavaScript, TypeScript, Java, Go, SQL</li>
                  <li>React, Next.js, Node.js, FastAPI, Flask, n8n</li>
                  <li>Firebase, Google Cloud, Docker, Linux, Windows</li>
                  <li>VMware ESXi / vCenter, Cisco UCS / CIMC, DNS</li>
                  <li>Microsoft 365, Entra ID, Intune, Power Automate</li>
                </ul>
              </div>
              <div className="col" data-fade style={{ ["--i" as string]: 2 }}>
                <h3>Beyond the work</h3>
                <p>
                  I’m studying for the USPTO registration exam and exploring where technology meets
                  intellectual property law.
                </p>
                <p>Teaching at GIC and tutoring through Rooh Review taught me to explain ideas clearly.</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <Experience />

      <section className="block" id="contact" aria-labelledby="contact-title">
        <div className="wrap block-grid">
          <p className="block-label label" data-fade>
            Contact
          </p>
          <div>
            <h2 className="statement" id="contact-title" data-reveal>
              <span className="line">
                <span style={{ ["--i" as string]: 0 }}>Good work starts</span>
              </span>
              <span className="line">
                <span style={{ ["--i" as string]: 1 }} className="muted">
                  with a conversation.
                </span>
              </span>
            </h2>
            <div data-fade style={{ ["--i" as string]: 2, marginTop: "clamp(32px, 5vw, 56px)" }}>
              <a className="contact-mail" href="mailto:ayaanzahmad@gmail.com">
                ayaanzahmad@gmail.com
              </a>
              <p className="contact-note">
                Open to opportunities in software engineering, AI and workflow automation, and enterprise IT.
              </p>
              <div className="contact-links">
                <a className="ulink" href={RESUME} download={RESUME_NAME}>
                  Download résumé ↓
                </a>
                <a className="ulink" href="https://github.com/ayaanzahmad" target="_blank" rel="noreferrer">
                  GitHub <ArrowUpRight />
                </a>
                <a
                  className="ulink"
                  href="https://linkedin.com/in/ayaan-ahmad-071673321"
                  target="_blank"
                  rel="noreferrer"
                >
                  LinkedIn <ArrowUpRight />
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
