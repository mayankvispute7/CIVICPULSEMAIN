"use client";

import { useState, useRef, useEffect } from "react";
import {
  Camera,
  Upload,
  CheckCircle2,
  XCircle,
  Trash2,
  RefreshCw,
  ShieldCheck,
  AlertTriangle,
  MapPin,
  FileImage,
  ArrowRight,
  Loader2,
  Info,
  ScanEye,
} from "lucide-react";
import {
  FieldEvidenceResponse,
  TaskResponse,
  VerificationResponse,
  WorkOrderResponse,
} from "@/types/api";
import { executionApi } from "@/services/api/execution";
import { ProvenanceBadge } from "./CasePrimitives";

function resolveMediaUrl(url?: string) {
  if (!url) return "";
  if (url.startsWith("http://") || url.startsWith("https://") || url.startsWith("data:")) {
    return url;
  }
  const apiBase = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000/api/v1";
  const origin = apiBase.replace(/\/api\/v1\/?$/, "");
  return `${origin}${url.startsWith("/") ? "" : "/"}${url}`;
}

export function VerifyView({
  workOrder,
  tasks = [],
  evidenceList = [],
  verification,
  onRefresh,
  onNavigateExecute,
  onNavigateOutcome,
}: {
  workOrder?: WorkOrderResponse;
  tasks: TaskResponse[];
  evidenceList: FieldEvidenceResponse[];
  verification?: VerificationResponse;
  onRefresh: () => Promise<void> | void;
  onNavigateExecute?: () => void;
  onNavigateOutcome?: () => void;
}) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const cameraInputRef = useRef<HTMLInputElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [taskId, setTaskId] = useState<string>(tasks[0]?.task_id || "");
  const [phase, setPhase] = useState<"BEFORE" | "DURING" | "AFTER">("AFTER");
  const [notes, setNotes] = useState<string>("");
  const [coords, setCoords] = useState<{ lat: number; lon: number } | null>(null);
  const [gpsStatus, setGpsStatus] = useState<string>("Not attached (optional)");
  const [cameraOpen, setCameraOpen] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);

  const [uploading, setUploading] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [reviewing, setReviewing] = useState(false);
  const [reviewNotes, setReviewNotes] = useState<string>(
    "Field photographs reviewed against active Aundh-Baner work order scope."
  );
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; text: string } | null>(
    null
  );

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
      }
    };
  }, [previewUrl]);

  const handleSelectFile = (file: File | null) => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    if (!file) {
      setSelectedFile(null);
      setPreviewUrl(null);
      return;
    }
    setSelectedFile(file);
    setPreviewUrl(URL.createObjectURL(file));
    setFeedback(null);
  };

  const handleAttachDeviceGps = () => {
    if (!navigator.geolocation) {
      setGpsStatus("Geolocation API unavailable in this browser.");
      return;
    }
    setGpsStatus("Requesting browser location...");
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setCoords({
          lat: Number(pos.coords.latitude.toFixed(6)),
          lon: Number(pos.coords.longitude.toFixed(6)),
        });
        setGpsStatus(`Device GPS attached (±${Math.round(pos.coords.accuracy)}m)`);
      },
      (err) => {
        setGpsStatus(`Location unavailable: ${err.message}`);
      },
      { timeout: 6000 }
    );
  };

  const startLiveCamera = async () => {
    setCameraError(null);
    if (!navigator.mediaDevices?.getUserMedia) {
      cameraInputRef.current?.click();
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "environment" },
      });
      streamRef.current = stream;
      setCameraOpen(true);
      setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
      }, 50);
    } catch (err) {
      setCameraError(
        err instanceof Error
          ? `Camera access unavailable (${err.message}). Use Upload Image from Device below.`
          : "Camera access unavailable. Use Upload Image from Device."
      );
    }
  };

  const captureFromCamera = () => {
    if (!videoRef.current) return;
    const video = videoRef.current;
    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth || 1280;
    canvas.height = video.videoHeight || 720;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    canvas.toBlob((blob) => {
      if (blob) {
        const captured = new File([blob], `camera_capture_${Date.now()}.jpg`, {
          type: "image/jpeg",
        });
        handleSelectFile(captured);
      }
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
        streamRef.current = null;
      }
      setCameraOpen(false);
    }, "image/jpeg", 0.9);
  };

  const handleUploadEvidence = async () => {
    if (!workOrder || !selectedFile) return;
    setUploading(true);
    setFeedback(null);
    try {
      const fd = new FormData();
      fd.append("work_order_id", workOrder.work_order_id);
      if (taskId) fd.append("task_id", taskId);
      fd.append(
        "evidence_type",
        phase === "BEFORE" ? "PRE_EXECUTION_IMAGE" : phase === "AFTER" ? "POST_EXECUTION_IMAGE" : "PROGRESS_IMAGE"
      );
      fd.append("notes", notes || `${phase} inspection photo uploaded`);
      fd.append("source", "Device Upload");
      fd.append("comparison_phase", phase);
      if (coords) {
        fd.append("latitude", String(coords.lat));
        fd.append("longitude", String(coords.lon));
        fd.append("gps_provided", "true");
      } else {
        fd.append("gps_provided", "false");
      }
      fd.append("captured_at", new Date(selectedFile.lastModified || Date.now()).toISOString());
      fd.append("file", selectedFile);

      await executionApi.uploadEvidenceFile(fd);
      handleSelectFile(null);
      setNotes("");
      await onRefresh();
      setFeedback({
        type: "success",
        text: "Original image uploaded, heuristic checks computed, and linked to active work order.",
      });
    } catch (err) {
      setFeedback({
        type: "error",
        text: err instanceof Error ? err.message : "Failed to upload evidence file.",
      });
    } finally {
      setUploading(false);
    }
  };

  const handleDeleteEvidence = async (evidenceId: string) => {
    try {
      await executionApi.deleteEvidence(evidenceId);
      await onRefresh();
      setFeedback({ type: "success", text: "Evidence item removed from work order." });
    } catch (err) {
      setFeedback({
        type: "error",
        text: err instanceof Error ? err.message : "Failed to delete evidence item.",
      });
    }
  };

  const handleRunVerification = async () => {
    if (!workOrder) return;
    setVerifying(true);
    setFeedback(null);
    try {
      await executionApi.runVerification(workOrder.work_order_id, "municipal_field_engineer");
      await onRefresh();
      setFeedback({
        type: "success",
        text: "Automated consistency screening completed. Complete human review sign-off below.",
      });
    } catch (err) {
      setFeedback({
        type: "error",
        text: err instanceof Error ? err.message : "Verification screening failed.",
      });
    } finally {
      setVerifying(false);
    }
  };

  const handleHumanReview = async (decision: "APPROVE" | "REJECT") => {
    if (!verification) return;
    setReviewing(true);
    setFeedback(null);
    try {
      await executionApi.reviewVerification(
        verification.verification_id,
        decision,
        reviewNotes,
        "chief_municipal_engineer"
      );
      await onRefresh();
      setFeedback({
        type: "success",
        text:
          decision === "APPROVE"
            ? "Human review APPROVED. Work order verification status is now VERIFIED."
            : "Verification marked FLAGGED / REJECTED pending replacement field photos.",
      });
    } catch (err) {
      setFeedback({
        type: "error",
        text: err instanceof Error ? err.message : "Failed to submit human verification review.",
      });
    } finally {
      setReviewing(false);
    }
  };

  if (!workOrder) {
    return (
      <div className="rounded-2xl border border-[#DDE2DA] bg-white p-10 text-center space-y-4 shadow-xs">
        <div className="mx-auto w-12 h-12 rounded-2xl border border-[#DDE2DA] bg-[#F6F7F4] flex items-center justify-center">
          <Camera className="w-6 h-6 text-[#0F766E]" aria-hidden="true" />
        </div>
        <div className="max-w-lg mx-auto space-y-1.5">
          <h2 className="text-lg font-bold text-[#111827]">Work Order Required for Verification</h2>
          <p className="text-sm text-[#4B5563]">
            Field evidence uploads must link to a persisted Work Order and Task. Generate an active work order in Stage 5 and inspect tasks in Stage 6 first.
          </p>
        </div>
        {onNavigateExecute && (
          <button
            type="button"
            onClick={onNavigateExecute}
            className="inline-flex items-center gap-2 rounded-xl bg-[#111827] hover:bg-[#1F2937] px-5 py-2.5 text-xs font-semibold text-white cursor-pointer"
          >
            Return to Execution Roadmap
            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        )}
      </div>
    );
  }

  const beforePhotos = evidenceList.filter(
    (e) =>
      e.metadata_info?.comparison_phase === "BEFORE" ||
      e.evidence_type?.toUpperCase().includes("PRE")
  );
  const afterPhotos = evidenceList.filter(
    (e) =>
      e.metadata_info?.comparison_phase === "AFTER" ||
      e.evidence_type?.toUpperCase().includes("POST")
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#0F766E]">
            <span>Stage 7 · Field Evidence &amp; Verification</span>
            <ProvenanceBadge truth={verification?.status === "VERIFIED" ? "VERIFIED" : "EVIDENCE"} />
          </div>
          <h2 className="text-xl font-bold text-[#111827] mt-1 tracking-tight">
            Photographic Proof, Heuristic Audit &amp; Human Review
          </h2>
          <p className="text-sm text-[#4B5563] mt-0.5 max-w-3xl">
            Upload or capture inspection images linked to Work Order{" "}
            <span className="font-mono font-semibold text-[#111827]">
              {workOrder.work_order_id.slice(0, 10)}…
            </span>
            . Originals are preserved verbatim and gated on human engineering sign-off.
          </p>
        </div>

        {onNavigateOutcome && (
          <button
            type="button"
            onClick={onNavigateOutcome}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#111827] hover:bg-[#1F2937] px-4 py-2 text-xs font-semibold text-white shadow-xs transition-colors cursor-pointer"
          >
            Proceed to Impact &amp; Outcome
            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        )}
      </div>

      {/* Explicit Probabilistic Detector Disclaimer */}
      <div className="rounded-xl border border-[#FDE68A] bg-[#FFFBEB] px-4 py-3 text-xs text-[#92400E] flex items-start gap-2.5">
        <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
        <div>
          <strong className="text-[#78350F]">Probabilistic Screening Notice: </strong>
          Automated quality, entropy, and AI-generation heuristics are probabilistic signals only—they never definitively prove or disprove photo authenticity and never auto-reject evidence. Human review is mandatory.
        </div>
      </div>

      {feedback && (
        <div
          className={`rounded-xl border px-4 py-3 text-xs flex items-center gap-2 ${
            feedback.type === "success"
              ? "border-[#A7F3D0] bg-[#ECFDF5] text-[#047857]"
              : "border-[#FECACA] bg-[#FEF2F2] text-[#B91C1C]"
          }`}
        >
          <Info className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{feedback.text}</span>
        </div>
      )}

      {/* Upload + Live Verification Panel */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Upload & Capture Form */}
        <section className="lg:col-span-6 rounded-2xl border border-[#DDE2DA] bg-white p-6 shadow-xs space-y-4">
          <div className="flex items-center justify-between border-b border-[#EEF1EC] pb-3">
            <h3 className="text-sm font-bold uppercase tracking-wider text-[#111827]">
              Submit Field Photo Evidence
            </h3>
            <span className="font-mono text-[10px] text-[#64748B]">Preserves original file</span>
          </div>

          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={(e) => handleSelectFile(e.target.files?.[0] || null)}
            className="hidden"
          />
          <input
            ref={cameraInputRef}
            type="file"
            accept="image/*"
            capture="environment"
            onChange={(e) => handleSelectFile(e.target.files?.[0] || null)}
            className="hidden"
          />

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#DDE2DA] bg-[#F6F7F4] hover:bg-[#EEF1EC] px-3.5 py-2 text-xs font-semibold text-[#111827] cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5 text-[#1D4ED8]" aria-hidden="true" />
              {selectedFile ? "Replace Image" : "Upload Image from Device"}
            </button>

            <button
              type="button"
              onClick={startLiveCamera}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#DDE2DA] bg-[#F6F7F4] hover:bg-[#EEF1EC] px-3.5 py-2 text-xs font-semibold text-[#111827] cursor-pointer"
            >
              <Camera className="w-3.5 h-3.5 text-[#0F766E]" aria-hidden="true" />
              Capture from Camera
            </button>

            <button
              type="button"
              onClick={handleAttachDeviceGps}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#DDE2DA] bg-white hover:bg-[#F6F7F4] px-3 py-2 text-xs font-medium text-[#4B5563] cursor-pointer"
            >
              <MapPin className="w-3.5 h-3.5 text-[#B45309]" aria-hidden="true" />
              Attach Device GPS
            </button>
          </div>

          <div className="text-[11px] font-mono text-[#64748B]">
            GPS Status: <span className="text-[#111827]">{coords ? `${coords.lat}, ${coords.lon} (${gpsStatus})` : gpsStatus}</span>
          </div>

          {cameraError && (
            <div className="rounded-lg border border-[#FDE68A] bg-[#FFFBEB] px-3 py-2 text-xs text-[#92400E]">
              {cameraError}
            </div>
          )}

          {cameraOpen && (
            <div className="rounded-xl border border-[#DDE2DA] bg-[#111827] p-3 space-y-2">
              <video ref={videoRef} autoPlay playsInline className="w-full rounded-lg max-h-56 object-cover" />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => {
                    streamRef.current?.getTracks().forEach((t) => t.stop());
                    setCameraOpen(false);
                  }}
                  className="rounded-lg bg-white/15 px-3 py-1.5 text-xs font-semibold text-white cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={captureFromCamera}
                  className="rounded-lg bg-[#0F766E] px-3 py-1.5 text-xs font-semibold text-white cursor-pointer"
                >
                  Capture Snapshot
                </button>
              </div>
            </div>
          )}

          {previewUrl && selectedFile && (
            <div className="rounded-xl border border-[#BFDBFE] bg-[#EFF4FF]/40 p-3 space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-[#111827] truncate">
                  {selectedFile.name} ({Math.round(selectedFile.size / 1024)} KB)
                </span>
                <button
                  type="button"
                  onClick={() => handleSelectFile(null)}
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#B91C1C] hover:underline cursor-pointer"
                >
                  <Trash2 className="w-3 h-3" aria-hidden="true" />
                  Remove
                </button>
              </div>
              <img
                src={previewUrl}
                alt="Selected field inspection preview"
                className="w-full max-h-52 object-contain rounded-lg bg-white border border-[#DDE2DA]"
              />
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <label className="block space-y-1">
              <span className="font-semibold text-[#374151]">Associated Task</span>
              <select
                value={taskId}
                onChange={(e) => setTaskId(e.target.value)}
                className="w-full rounded-xl border border-[#DDE2DA] bg-[#F6F7F4] px-3 py-2 text-xs text-[#111827] focus:border-[#1D4ED8] focus:outline-none"
              >
                {tasks.map((t) => (
                  <option key={t.task_id} value={t.task_id}>
                    #{t.sequence} — {t.title}
                  </option>
                ))}
              </select>
            </label>

            <label className="block space-y-1">
              <span className="font-semibold text-[#374151]">Comparison Phase</span>
              <select
                value={phase}
                onChange={(e) => setPhase(e.target.value as "BEFORE" | "DURING" | "AFTER")}
                className="w-full rounded-xl border border-[#DDE2DA] bg-[#F6F7F4] px-3 py-2 text-xs text-[#111827] focus:border-[#1D4ED8] focus:outline-none"
              >
                <option value="BEFORE">Before Intervention</option>
                <option value="DURING">During Execution</option>
                <option value="AFTER">After Intervention</option>
              </select>
            </label>
          </div>

          <label className="block space-y-1 text-xs">
            <span className="font-semibold text-[#374151]">Inspector Notes</span>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Describe visible drain inlet clearance, grating alignment, or remaining ponding..."
              className="w-full rounded-xl border border-[#DDE2DA] bg-[#F6F7F4] px-3 py-2 text-xs text-[#111827] placeholder-[#94A3B8] focus:border-[#1D4ED8] focus:outline-none"
            />
          </label>

          <button
            type="button"
            disabled={!selectedFile || uploading}
            onClick={handleUploadEvidence}
            className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#0F766E] hover:bg-[#0D9488] disabled:opacity-50 px-4 py-2.5 text-xs font-semibold text-white transition-colors cursor-pointer"
          >
            {uploading ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
            ) : (
              <Upload className="w-3.5 h-3.5" aria-hidden="true" />
            )}
            Upload &amp; Run Heuristic Screening
          </button>
        </section>

        {/* Automated Screening & Mandatory Human Sign-Off */}
        <section className="lg:col-span-6 rounded-2xl border border-[#DDE2DA] bg-white p-6 shadow-xs space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#EEF1EC] pb-3">
            <h3 className="text-sm font-bold uppercase tracking-wider text-[#111827] flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-[#1D4ED8]" aria-hidden="true" />
              Verification Status &amp; Human Sign-Off
            </h3>
            {verification && (
              <span
                className={`rounded-md border px-2 py-0.5 font-mono text-[10px] font-bold uppercase ${
                  verification.status === "VERIFIED"
                    ? "border-[#A7F3D0] bg-[#ECFDF5] text-[#047857]"
                    : verification.status === "REJECTED" || verification.status === "FLAGGED"
                    ? "border-[#FECACA] bg-[#FEF2F2] text-[#B91C1C]"
                    : "border-[#FDE68A] bg-[#FFFBEB] text-[#B45309]"
                }`}
              >
                {verification.status}
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#DDE2DA] bg-[#F6F7F4] p-4 text-xs">
            <div>
              <div className="font-bold text-[#111827]">
                Submitted Evidence Files: {evidenceList.length}
              </div>
              <div className="text-[#4B5563] mt-0.5">
                Before photos: {beforePhotos.length} · After/Progress photos: {evidenceList.length - beforePhotos.length}
              </div>
            </div>
            <button
              type="button"
              disabled={verifying || evidenceList.length === 0}
              onClick={handleRunVerification}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#1D4ED8] hover:bg-[#1E40AF] disabled:opacity-50 px-3.5 py-2 text-xs font-semibold text-white cursor-pointer"
            >
              {verifying ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
              ) : (
                <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
              )}
              Run Consistency Screening
            </button>
          </div>

          {verification ? (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="rounded-xl border border-[#DDE2DA] bg-[#FBFCFA] p-3">
                  <div className="text-[10px] font-bold uppercase text-[#64748B]">
                    Screening Consistency
                  </div>
                  <div className="font-bold text-[#111827] mt-0.5">
                    {verification.overall_consistency}
                  </div>
                </div>
                <div className="rounded-xl border border-[#DDE2DA] bg-[#FBFCFA] p-3">
                  <div className="text-[10px] font-bold uppercase text-[#64748B]">
                    Confidence Score
                  </div>
                  <div className="font-mono font-bold text-[#1D4ED8] mt-0.5">
                    {Math.round((verification.confidence || 0) * 100)}%
                  </div>
                </div>
              </div>

              {verification.checks && verification.checks.length > 0 && (
                <div className="space-y-1.5">
                  {verification.checks.map((chk: Record<string, unknown>, idx: number) => (
                    <div
                      key={idx}
                      className="rounded-lg border border-[#DDE2DA] bg-[#F6F7F4] px-3 py-2 text-xs flex items-center justify-between gap-2"
                    >
                      <span className="font-semibold text-[#111827]">
                        {String(chk.name || chk.check || `Check #${idx + 1}`)}
                      </span>
                      <span className="font-mono text-[11px] text-[#0F766E] font-bold">
                        {String(chk.status || chk.result || "CHECKED")}
                      </span>
                    </div>
                  ))}
                </div>
              )}

              <div className="border-t border-[#EEF1EC] pt-4 space-y-3">
                <label className="block space-y-1 text-xs">
                  <span className="font-bold uppercase tracking-wider text-[#374151] text-[10px]">
                    Human Verification Decision Note
                  </span>
                  <textarea
                    rows={2}
                    value={reviewNotes}
                    onChange={(e) => setReviewNotes(e.target.value)}
                    className="w-full rounded-xl border border-[#DDE2DA] bg-[#F6F7F4] px-3 py-2 text-xs text-[#111827] focus:border-[#1D4ED8] focus:outline-none"
                  />
                </label>

                <div className="flex flex-wrap gap-3 justify-end">
                  <button
                    type="button"
                    disabled={reviewing}
                    onClick={() => handleHumanReview("REJECT")}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-[#FECACA] bg-white hover:bg-[#FEF2F2] px-4 py-2 text-xs font-semibold text-[#B91C1C] cursor-pointer"
                  >
                    <XCircle className="w-3.5 h-3.5" aria-hidden="true" />
                    Flag / Request Retake
                  </button>
                  <button
                    type="button"
                    disabled={reviewing}
                    onClick={() => handleHumanReview("APPROVE")}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#0F766E] hover:bg-[#0D9488] px-4 py-2 text-xs font-semibold text-white cursor-pointer"
                  >
                    {reviewing ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                    ) : (
                      <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                    )}
                    Approve Verification
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <div className="rounded-xl border border-dashed border-[#DDE2DA] bg-[#F6F7F4] p-5 text-xs text-[#64748B] text-center">
              Upload at least one field photo and click <strong>Run Consistency Screening</strong> to enable final human verification review.
            </div>
          )}
        </section>
      </div>

      {/* Submitted Evidence Gallery + Before/After Comparison */}
      <section className="rounded-2xl border border-[#DDE2DA] bg-white p-6 shadow-xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#EEF1EC] pb-3">
          <h3 className="text-sm font-bold uppercase tracking-wider text-[#111827] flex items-center gap-2">
            <FileImage className="w-4 h-4 text-[#0F766E]" aria-hidden="true" />
            Evidence Repository &amp; Heuristic Analysis ({evidenceList.length} files)
          </h3>
          {beforePhotos.length > 0 && afterPhotos.length > 0 && (
            <span className="rounded-md bg-[#F0FDFA] border border-[#99F6E4] px-2.5 py-0.5 text-[11px] font-semibold text-[#0F766E]">
              Before &amp; After Pair Ready
            </span>
          )}
        </div>

        {evidenceList.length === 0 ? (
          <div className="rounded-xl border border-dashed border-[#DDE2DA] bg-[#F6F7F4] p-6 text-center text-xs text-[#64748B]">
            No photographic field evidence uploaded for this work order yet.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {evidenceList.map((ev) => {
              const meta = ev.metadata_info || {};
              const quality = (meta.image_quality || {}) as Record<string, unknown>;
              const aiHeuristic = (meta.ai_generation_heuristic || {}) as Record<string, unknown>;
              const imgSrc = resolveMediaUrl(ev.image_url);

              return (
                <article
                  key={ev.evidence_id}
                  className="rounded-xl border border-[#DDE2DA] bg-[#FBFCFA] overflow-hidden flex flex-col justify-between"
                >
                  {imgSrc ? (
                    <img
                      src={imgSrc}
                      alt={String(meta.original_filename || ev.evidence_type)}
                      className="w-full h-44 object-cover bg-[#EEF1EC] border-b border-[#DDE2DA]"
                    />
                  ) : (
                    <div className="w-full h-44 bg-[#EEF1EC] flex items-center justify-center text-xs text-[#64748B]">
                      Image preview unavailable
                    </div>
                  )}

                  <div className="p-4 space-y-2.5 text-xs flex-1 flex flex-col justify-between">
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="rounded bg-[#EFF4FF] border border-[#BFDBFE] px-2 py-0.5 font-mono text-[10px] font-bold text-[#1D4ED8] uppercase">
                          {String(meta.comparison_phase || ev.evidence_type)}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleDeleteEvidence(ev.evidence_id)}
                          className="text-[#94A3B8] hover:text-[#B91C1C] transition-colors cursor-pointer"
                          title="Delete uploaded evidence"
                        >
                          <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                      </div>

                      <div className="font-semibold text-[#111827] truncate">
                        {String(meta.original_filename || "Uploaded inspection file")}
                      </div>
                      {meta.notes && <p className="text-[#4B5563] line-clamp-2">{String(meta.notes)}</p>}

                      <div className="font-mono text-[10px] text-[#64748B] space-y-0.5 pt-1">
                        <div>
                          Captured:{" "}
                          {ev.captured_at
                            ? new Date(ev.captured_at).toLocaleString("en-IN", { dateStyle: "short", timeStyle: "short" })
                            : "Not available"}
                        </div>
                        <div>
                          GPS:{" "}
                          {ev.location_consistency === "NOT_PROVIDED"
                            ? "Not provided by device"
                            : `${ev.latitude?.toFixed(4)}, ${ev.longitude?.toFixed(4)} (${ev.location_consistency || "RECORDED"})`}
                        </div>
                      </div>
                    </div>

                    {/* Heuristic Audit Box */}
                    <div className="rounded-lg border border-[#DDE2DA] bg-white p-2.5 space-y-1 text-[11px]">
                      <div className="flex items-center gap-1 font-bold text-[#374151] uppercase tracking-wider text-[10px]">
                        <ScanEye className="w-3 h-3 text-[#1D4ED8]" aria-hidden="true" />
                        Probabilistic Image Checks
                      </div>
                      <div className="text-[#4B5563]">
                        Quality:{" "}
                        <span className="font-mono font-semibold text-[#111827]">
                          {String(quality.status || ev.overall_consistency)}
                          {quality.width && quality.height ? ` (${quality.width}×${quality.height})` : ""}
                        </span>
                      </div>
                      <div className="text-[#4B5563]">
                        AI-Synthesis Heuristic:{" "}
                        <span className="font-mono font-semibold text-[#B45309]">
                          {aiHeuristic.ai_probability_estimate !== undefined
                            ? `${Math.round(Number(aiHeuristic.ai_probability_estimate) * 100)}% (Non-conclusive)`
                            : ev.manipulation_indicators?.length
                            ? `${ev.manipulation_indicators.length} indicator(s)`
                            : "Nominal / Human review needed"}
                        </span>
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
