export const BENEFICIARY_CATEGORIES = [
  { value: "GENERAL", label: "General / Unreserved (UR)" },
  { value: "SC", label: "SC — Scheduled Castes" },
  { value: "ST", label: "ST — Scheduled Tribes" },
  { value: "OBC", label: "OBC — Other Backward Classes" },
  { value: "EWS", label: "EWS — Economically Weaker Sections" },
  { value: "PWD", label: "PwD / PwBD" },
  { value: "OFFICE", label: "Office" },
  { value: "OTHER", label: "Other" },
] as const;

export function formatIST(date: Date | string): string {
  const d = typeof date === "string" ? new Date(date) : date;
  return new Intl.DateTimeFormat("en-IN", {
    timeZone: "Asia/Kolkata",
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  }).format(d);
}

export function formatISTDateOnly(date: Date | string): string {
  const d = typeof date === "string" ? new Date(date) : date;
  return new Intl.DateTimeFormat("en-IN", {
    timeZone: "Asia/Kolkata",
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(d);
}

export function formatCategory(cat: string): string {
  switch (cat) {
    case "GENERAL":
      return "General / Unreserved (UR)";
    case "SC":
      return "SC — Scheduled Castes";
    case "ST":
      return "ST — Scheduled Tribes";
    case "OBC":
      return "OBC — Other Backward Classes";
    case "EWS":
      return "EWS — Economically Weaker Sections";
    case "PWD":
      return "PwD / PwBD";
    case "BACKWARD_CLASS":
      return "Backward Class";
    case "OFFICE":
      return "Office";
    case "OTHER":
      return "Other";
    default:
      return cat;
  }
}

export function deriveCmrfStatus(rec: {
  receivedLetterFileId: string | null;
  sanctionedAmount: number | null;
}): "PENDING" | "SANCTIONED" {
  if (rec.receivedLetterFileId || rec.sanctionedAmount !== null) {
    return "SANCTIONED";
  }
  return "PENDING";
}
