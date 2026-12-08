import { redirect } from "next/navigation";

// The project collection lives in the gallery on the home page.
export default function Projects() {
  redirect("/#work");
}
