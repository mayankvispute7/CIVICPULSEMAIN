import { Metadata } from "next";
import { CinematicOverview } from "@/components/overview/CinematicOverview";

export const metadata: Metadata = {
  title: "Overview | Civic Pulse",
  description:
    "Urban Infrastructure Intelligence & Coordination Platform for city planners, civil engineers, and municipal operations.",
};

export default function HomePage() {
  return <CinematicOverview />;
}
