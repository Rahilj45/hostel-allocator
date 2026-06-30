"use client";

import { useRef, useState, type ReactNode } from "react";
import {
  Building2,
  CheckCircle2,
  Download,
  Loader2,
  Upload,
  Users,
} from "lucide-react";
import { allocateRooms } from "@/lib/allocator";
import { generateExcel, parseExcel } from "@/lib/excel-utils";

type UploadStatus = "idle" | "loading" | "success" | "error";

type Gender = "Male" | "Female";

type Hostel = {
  name: string;
  roomNumber: string;
  capacity: number;
  type: Gender;
};

type Participant = {
  name: string;
  gender: Gender;
};

function getString(row: Record<string, unknown>, ...keys: string[]): string {
  for (const key of keys) {
    const value = row[key];
    if (value != null && String(value).trim() !== "") {
      return String(value).trim();
    }
  }
  return "";
}

function parseGender(value: unknown): Gender | null {
  if (value == null) return null;
  const normalized = String(value).trim().toLowerCase();
  if (normalized === "male" || normalized === "m") return "Male";
  if (normalized === "female" || normalized === "f") return "Female";
  return null;
}

function mapHostels(rows: Record<string, unknown>[]): Hostel[] {
  return rows
    .map((row) => {
      const name = getString(row, "name", "hostelname", "hostel");
      const roomNumber = getString(row, "roomnumber", "roomno", "room");
      const capacity = Number(row.capacity);
      const type = parseGender(row.type ?? row.gender ?? row.hosteltype);

      if (!name || !roomNumber || !type || !Number.isFinite(capacity) || capacity < 1) {
        return null;
      }

      return { name, roomNumber, capacity, type };
    })
    .filter((hostel): hostel is Hostel => hostel !== null);
}

function mapParticipants(rows: Record<string, unknown>[]): Participant[] {
  return rows
    .map((row) => {
      const name = getString(row, "name", "participantname", "participant");
      const gender = parseGender(row.gender ?? row.sex);

      if (!name || !gender) {
        return null;
      }

      return { name, gender };
    })
    .filter((participant): participant is Participant => participant !== null);
}

type FileUploadZoneProps = {
  id: string;
  label: string;
  description: string;
  icon: ReactNode;
  accent: "blue" | "violet";
  status: UploadStatus;
  fileName: string | null;
  errorMessage: string | null;
  onFileSelect: (file: File) => void;
};

function FileUploadZone({
  id,
  label,
  description,
  icon,
  accent,
  status,
  fileName,
  errorMessage,
  onFileSelect,
}: FileUploadZoneProps) {
  const inputRef = useRef<HTMLInputElement>(null);

  const accentStyles = {
    blue: {
      idle: "border-slate-200 hover:border-blue-300 hover:bg-blue-50/50",
      loading: "border-blue-300 bg-blue-50/60",
      success: "border-emerald-400 bg-emerald-50/70",
      error: "border-red-300 bg-red-50/60",
      icon: "bg-blue-100 text-blue-600",
    },
    violet: {
      idle: "border-slate-200 hover:border-violet-300 hover:bg-violet-50/50",
      loading: "border-violet-300 bg-violet-50/60",
      success: "border-emerald-400 bg-emerald-50/70",
      error: "border-red-300 bg-red-50/60",
      icon: "bg-violet-100 text-violet-600",
    },
  }[accent];

  const stateStyles = accentStyles[status === "idle" ? "idle" : status];

  return (
    <div
      className={`rounded-xl border-2 border-dashed p-6 transition-colors ${stateStyles}`}
    >
      <input
        ref={inputRef}
        id={id}
        type="file"
        accept=".xlsx,.xls"
        className="hidden"
        onChange={(event) => {
          const file = event.target.files?.[0];
          if (file) {
            onFileSelect(file);
          }
        }}
      />

      <label htmlFor={id} className="flex cursor-pointer flex-col items-center gap-3 text-center">
        <div
          className={`flex h-12 w-12 items-center justify-center rounded-full ${accentStyles.icon}`}
        >
          {status === "loading" ? (
            <Loader2 className="h-6 w-6 animate-spin" />
          ) : status === "success" ? (
            <CheckCircle2 className="h-6 w-6 text-emerald-600" />
          ) : (
            icon
          )}
        </div>

        <div>
          <p className="text-sm font-semibold text-slate-900">{label}</p>
          <p className="mt-1 text-xs text-slate-500">{description}</p>
        </div>

        {status === "success" && fileName ? (
          <p className="rounded-full bg-emerald-100 px-3 py-1 text-xs font-medium text-emerald-700">
            Loaded: {fileName}
          </p>
        ) : status === "error" && errorMessage ? (
          <p className="text-xs font-medium text-red-600">{errorMessage}</p>
        ) : status === "loading" ? (
          <p className="text-xs font-medium text-slate-600">Parsing file...</p>
        ) : (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1.5 text-xs font-medium text-slate-700 shadow-sm ring-1 ring-slate-200">
            <Upload className="h-3.5 w-3.5" />
            Choose Excel file
          </span>
        )}
      </label>
    </div>
  );
}

export default function AllotmentDashboard() {
  const [hostelsData, setHostelsData] = useState<Record<string, unknown>[] | null>(
    null,
  );
  const [participantsData, setParticipantsData] = useState<
    Record<string, unknown>[] | null
  >(null);
  const [hostelStatus, setHostelStatus] = useState<UploadStatus>("idle");
  const [participantsStatus, setParticipantsStatus] = useState<UploadStatus>("idle");
  const [hostelFileName, setHostelFileName] = useState<string | null>(null);
  const [participantsFileName, setParticipantsFileName] = useState<string | null>(null);
  const [hostelError, setHostelError] = useState<string | null>(null);
  const [participantsError, setParticipantsError] = useState<string | null>(null);
  const [processing, setProcessing] = useState(false);

  const bothFilesReady =
    hostelStatus === "success" &&
    participantsStatus === "success" &&
    hostelsData !== null &&
    participantsData !== null;

  const handleHostelUpload = async (file: File) => {
    setHostelStatus("loading");
    setHostelError(null);
    setHostelFileName(file.name);

    try {
      const parsed = await parseExcel(file);

      if (parsed.length === 0) {
        throw new Error("The hostel file is empty or has no readable rows.");
      }

      const mapped = mapHostels(parsed);
      if (mapped.length === 0) {
        throw new Error(
          "No valid hostel rows found. Check columns: name, room number, capacity, type.",
        );
      }

      setHostelsData(parsed);
      setHostelStatus("success");
    } catch (error) {
      setHostelsData(null);
      setHostelStatus("error");
      setHostelError(
        error instanceof Error ? error.message : "Failed to parse hostel file.",
      );
    }
  };

  const handleParticipantsUpload = async (file: File) => {
    setParticipantsStatus("loading");
    setParticipantsError(null);
    setParticipantsFileName(file.name);

    try {
      const parsed = await parseExcel(file);

      if (parsed.length === 0) {
        throw new Error("The participants file is empty or has no readable rows.");
      }

      const mapped = mapParticipants(parsed);
      if (mapped.length === 0) {
        throw new Error(
          "No valid participant rows found. Check columns: name, gender.",
        );
      }

      setParticipantsData(parsed);
      setParticipantsStatus("success");
    } catch (error) {
      setParticipantsData(null);
      setParticipantsStatus("error");
      setParticipantsError(
        error instanceof Error
          ? error.message
          : "Failed to parse participants file.",
      );
    }
  };

  const handleRunAllocation = async () => {
    if (!hostelsData || !participantsData || processing) {
      return;
    }

    setProcessing(true);

    try {
      await new Promise((resolve) => setTimeout(resolve, 0));

      const hostels = mapHostels(hostelsData);
      const participants = mapParticipants(participantsData);
      const results = allocateRooms(hostels, participants);

      generateExcel(results, "hostel-allotment-results");
    } finally {
      setProcessing(false);
    }
  };

  return (
    <div className="w-full max-w-2xl rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
        <header className="mb-8 text-center">
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Hackathon Hostel Allotment System
          </h1>
          <p className="mt-2 text-sm text-slate-500">
            Upload hostel availability and participant lists, then run allocation
            to download results.
          </p>
        </header>

        <div className="grid gap-4 sm:grid-cols-2">
          <FileUploadZone
            id="hostel-upload"
            label="Hostel Availability Excel"
            description="Rooms with name, room number, capacity, and type"
            icon={<Building2 className="h-6 w-6" />}
            accent="blue"
            status={hostelStatus}
            fileName={hostelFileName}
            errorMessage={hostelError}
            onFileSelect={handleHostelUpload}
          />

          <FileUploadZone
            id="participants-upload"
            label="Participants List Excel"
            description="Participants with name and gender"
            icon={<Users className="h-6 w-6" />}
            accent="violet"
            status={participantsStatus}
            fileName={participantsFileName}
            errorMessage={participantsError}
            onFileSelect={handleParticipantsUpload}
          />
        </div>

        <button
          type="button"
          disabled={!bothFilesReady || processing}
          onClick={handleRunAllocation}
          className="mt-8 flex w-full items-center justify-center gap-2 rounded-xl bg-slate-900 px-6 py-3.5 text-sm font-semibold text-white transition-colors hover:bg-slate-800 disabled:cursor-not-allowed disabled:bg-slate-300"
        >
          {processing ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Processing...
            </>
          ) : (
            <>
              <Download className="h-4 w-4" />
              Run Allocation &amp; Download
            </>
          )}
        </button>
    </div>
  );
}
