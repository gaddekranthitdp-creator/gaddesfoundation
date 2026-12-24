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
    case "PWD":
      return "PwD";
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
