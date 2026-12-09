import { Metadata } from "next";
import { SituationWorkspace } from "@/components/situation/SituationWorkspace";

export const metadata: Metadata = {
  title: "Situation | Civic Pulse",
  description:
    "City-wide infrastructure failure map with hybrid satellite and OpenStreetMap vector labels.",
};

export default function SituationPage() {
  return <SituationWorkspace />;
}
