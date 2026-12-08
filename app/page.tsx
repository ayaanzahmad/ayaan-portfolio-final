import Corners from "@/components/Corners";
import WorkGallery from "@/components/WorkGallery";
import Experience from "@/components/Experience";
import { ArrowUpRight } from "@/components/Icons";

export default function Home() {
  return (
    <div id="page">
      <Corners />
      <main id="main">
        {/* The work comes first. */}
        <WorkGallery />

        {/* Then the person behind it. */}
        <div className="about">
          <section className="block" id="profile" aria-labelledby="profile-title">
            <div className="wrap block-grid">
              <p className="block-label label" data-fade>
                Profile
              </p>
              <div>
                <h2 className="statement" id="profile-title" data-reveal>
                  <span className="line">
                    <span style={{ ["--i" as string]: 0 }}>
                      I’m Ayaan, a computer science student in Atlanta.
                    </span>
                  </span>
                  <span className="line">
                    <span style={{ ["--i" as string]: 1 }} className="muted">
                      I build software, run my own systems, and bring structure to operations.
                    </span>
                  </span>
                </h2>

                <div className="cols">
                  <div className="col" data-fade style={{ ["--i" as string]: 0 }}>
                    <h3>Education</h3>
                    <div className="edu-row">
                      <img src="/brands/gsu.png" alt="" width={30} height={32} />
                      <p className="big" style={{ marginTop: 0 }}>
                        Georgia State University
                      </p>
                    </div>
                    <p>B.S. Computer Science, minor in Economics. Graduating May 2028.</p>
                    <p>3.76 GPA · Dean’s List, Spring and Fall 2025.</p>
                  </div>
                  <div className="col" data-fade style={{ ["--i" as string]: 1 }}>
                    <h3>What I work with</h3>
                    <ul>
                      <li>Python, TypeScript, Go, Java, SQL</li>
                      <li>React, Next.js, REST APIs</li>
                      <li>Linux, Windows, Active Directory, DNS</li>
                      <li>VMware ESXi / vCenter, Cisco CIMC, Docker</li>
                      <li>Compliance workflows and documentation</li>
                    </ul>
                  </div>
                  <div className="col" data-fade style={{ ["--i" as string]: 2 }}>
                    <h3>Beyond the work</h3>
                    <p>
                      I’m studying for the USPTO registration exam and exploring where technology
                      meets intellectual property law.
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
                    Open to opportunities in software, systems administration, and technology-focused
                    legal and operations work.
                  </p>
                  <div className="contact-links">
                    <a className="ulink" href="/resume.pdf" target="_blank" rel="noreferrer">
                      Résumé <ArrowUpRight />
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
        </div>
      </main>

      <footer className="footer label">
        <div className="wrap">
          <span>Ayaan Ahmad · Atlanta, Georgia</span>
          <a href="#top">Back to the work ↑</a>
        </div>
      </footer>
    </div>
  );
}
