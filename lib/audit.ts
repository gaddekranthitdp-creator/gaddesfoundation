import { prisma } from "./db";
import type { Prisma } from "@prisma/client";
import { maskAadhaar, maskVoterId } from "./aadhaar";

export interface AuditChange {
  field: string;
  from: string;
  to: string;
}

export function sanitizeAuditValue(field: string, value: unknown): string {
  if (value === null || value === undefined || value === "") return "—";
  const str = String(value);
  const lower = field.toLowerCase();
  if (lower.includes("aadhaar") && !lower.includes("doc")) {
    return maskAadhaar(str);
  }
  if (lower.includes("voter")) {
    return maskVoterId(str);
  }
  return str;
}

export async function logAudit(
  params: {
    actorId: string;
    actorRole: string;
    action: "EDIT" | "DELETE" | "REPLACE";
    entity: string;
    entityId: string;
    changes: AuditChange[];
  },
  tx?: Prisma.TransactionClient
) {
  const client = tx ?? prisma;
  const sanitized = params.changes.map((c) => ({
    field: c.field,
    from: sanitizeAuditValue(c.field, c.from),
    to: sanitizeAuditValue(c.field, c.to),
  }));

  await client.auditLog.create({
    data: {
      actorId: params.actorId,
      actorRole: params.actorRole,
      action: params.action,
      entity: params.entity,
      entityId: params.entityId,
      changes: JSON.stringify(sanitized),
    },
  });
}
