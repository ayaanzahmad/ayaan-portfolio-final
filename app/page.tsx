import Corners from "@/components/Corners";
import WorkGallery from "@/components/WorkGallery";

// The landing page is only the work.
export default function Home() {
  return (
    <div id="page">
      <Corners page="work" />
      <main id="main">
        <WorkGallery />
      </main>
    </div>
  );
}
