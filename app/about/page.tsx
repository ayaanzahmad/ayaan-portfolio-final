import Corners from "@/components/Corners";
import About from "@/components/About";

export const metadata = {
  title: "About — Ayaan Ahmad",
  description:
    "Ayaan Ahmad: software engineer and computer science student at Georgia State. Experience, skills, résumé, and contact.",
};

export default function AboutPage() {
  return (
    <div id="page">
      <Corners page="about" />
      <main id="main" className="about-page">
        <About />
      </main>
      <footer className="footer label">
        <div className="wrap">
          <span>Ayaan Ahmad · Atlanta, Georgia</span>
          <a href="#main">Back to top ↑</a>
        </div>
      </footer>
    </div>
  );
}
