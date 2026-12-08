import SiteHeader from "@/components/SiteHeader";
import Hero from "@/components/Hero";
import WorkGallery from "@/components/WorkGallery";
import Experience from "@/components/Experience";
import Crest from "@/components/Crest";
import { ArrowUpRight } from "@/components/Icons";

const pillars = [
  {
    n: "i.",
    title: "Software & AI",
    body: "From a clear specification to a working product, with careful testing along the way.",
    stack: "Python · TypeScript · Go · Java\nReact · Next.js · REST APIs · SQL",
  },
  {
    n: "ii.",
    title: "Systems & infrastructure",
    body: "Hands-on administration and troubleshooting in my own server environment.",
    stack: "Linux · Windows · Active Directory\nDNS · VMware ESXi / vCenter · Docker",
  },
  {
    n: "iii.",
    title: "Operations & detail",
    body: "Bringing structure to teams, documentation, and processes with real-world consequences.",
    stack: "Compliance workflows · Documentation\nTeam coordination · Technology & IP",
  },
];

export default function Home() {
  return (
    <div id="page">
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <SiteHeader />
      <main id="main">
        <Hero />

        <section className="section" id="profile" aria-labelledby="profile-title">
          <div className="wrap">
            <div className="profile-grid">
              <div>
                <p className="eyebrow" data-fade>
                  01 / The person behind the work
                </p>
                <h2 className="display" id="profile-title" data-reveal style={{ marginTop: 22 }}>
                  <span className="line">
                    <span style={{ ["--i" as string]: 0 }}>Curiosity across</span>
                  </span>
                  <span className="line">
                    <span style={{ ["--i" as string]: 1 }}>disciplines.</span>
                  </span>
                  <span className="line">
                    <span style={{ ["--i" as string]: 2 }}>
                      <em>Care in the details.</em>
                    </span>
                  </span>
                </h2>
              </div>
              <div className="profile-text" data-fade style={{ ["--i" as string]: 1 }}>
                <p>
                  <strong>I like understanding how things work, and making them work better.</strong>
                </p>
                <p>
                  That takes me from writing software and administering a Cisco server to organizing
                  business workflows and documenting complex requirements. I bring the same
                  practical, detail-oriented approach to each.
                </p>
                <p>
                  I’m also studying USPTO registration exam materials and exploring opportunities at
                  the intersection of technology and intellectual property. Teaching at GIC and
                  tutoring through Rooh Review have shaped how I explain ideas and stay patient with
                  difficult problems.
                </p>
                <div className="edu">
                  <img src="/brands/gsu.png" alt="" width={40} height={42} />
                  <div>
                    <strong>Georgia State University</strong>
                    <span>B.S. Computer Science · Minor in Economics · May 2028</span>
                    <span>3.76 GPA · Dean’s List, Spring &amp; Fall 2025</span>
                  </div>
                </div>
              </div>
            </div>

            <div className="pillars">
              {pillars.map((p, i) => (
                <article className="pillar" key={p.title} data-fade style={{ ["--i" as string]: i }}>
                  <span className="num">{p.n}</span>
                  <h3>{p.title}</h3>
                  <p>{p.body}</p>
                  <p className="stack" style={{ whiteSpace: "pre-line" }}>
                    {p.stack}
                  </p>
                </article>
              ))}
            </div>
          </div>
        </section>

        <WorkGallery />

        <Experience />

        <section className="section contact" id="contact" aria-labelledby="contact-title">
          <div className="wrap">
            <p className="eyebrow" data-fade>
              04 / What comes next
            </p>
            <h2 className="display" id="contact-title" data-reveal>
              <span className="line">
                <span style={{ ["--i" as string]: 0 }}>Good work starts</span>
              </span>
              <span className="line">
                <span style={{ ["--i" as string]: 1 }}>
                  with a <em>conversation.</em>
                </span>
              </span>
            </h2>
            <div data-fade style={{ ["--i" as string]: 2 }}>
              <a className="mail" href="mailto:ayaanzahmad@gmail.com">
                ayaanzahmad@gmail.com
              </a>
              <p className="lede">
                Exploring opportunities in software, systems administration, and technology-focused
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
        </section>
      </main>

      <footer className="footer">
        <div className="wrap">
          <span className="brand" aria-hidden="true">
            <Crest />
          </span>
          <span>Thoughtfully built in Atlanta.</span>
          <a className="ulink" href="#top">
            Back to top ↑
          </a>
        </div>
      </footer>
    </div>
  );
}
