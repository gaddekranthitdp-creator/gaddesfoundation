export function cleanAadhaar(input: string): string {
  return input.replace(/\D/g, "");
}

export function formatAadhaarGrouped(aadhaar12: string): string {
  const clean = cleanAadhaar(aadhaar12).slice(0, 12);
  if (clean.length !== 12) return clean;
  return `${clean.slice(0, 4)} ${clean.slice(4, 8)} ${clean.slice(8, 12)}`;
}

export function maskAadhaar(aadhaarOrLast4: string): string {
  const clean = cleanAadhaar(aadhaarOrLast4);
  const last4 = clean.slice(-4).padStart(4, "0");
  return `XXXX XXXX ${last4}`;
}

export function maskVoterId(voterId: string | null | undefined): string {
  if (!voterId) return "";
  const clean = voterId.trim().toUpperCase();
  if (clean.length <= 4) return "XXXX";
  return `${"X".repeat(clean.length - 4)}${clean.slice(-4)}`;
}

export function normalizePhone(input: string): string {
  let digits = input.replace(/\D/g, "");
  if (digits.startsWith("91") && digits.length === 12) {
    digits = digits.slice(2);
  }
  if (digits.startsWith("0") && digits.length === 11) {
    digits = digits.slice(1);
  }
  return digits;
}

export function maskPhone(phone: string): string {
  const clean = phone.replace(/\D/g, "");
  if (clean.length < 4) return clean;
  return `${clean.slice(0, 2)}xxxx${clean.slice(-2)}`;
}
