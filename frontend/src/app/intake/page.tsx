import { CSVUpload } from "@/components/intake/CSVUpload";
import { Metadata } from "next";

export const metadata: Metadata = {
  title: "Intake | Civic Pulse",
  description: "Upload complaint datasets for spatial clustering and failure analysis",
};

export default function IntakePage() {
  return (
    <div className="min-h-[calc(100vh-4rem)] bg-[#F6F7F4] text-[#111827] px-4 sm:px-6 lg:px-8 py-10">
      <CSVUpload />
    </div>
  );
}
