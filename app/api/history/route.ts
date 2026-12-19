import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireAuth } from "@/lib/auth";
import { formatRupees } from "@/lib/stock";

export async function GET(req: Request) {
  const auth = await requireAuth();
  if (auth.error) return auth.error;

  const { searchParams } = new URL(req.url);
  const typeFilter = searchParams.get("type") || "ALL"; // ALL | DISTRIBUTION | LETTER | TTD | AUDIT
  const entityFilter = searchParams.get("entity") || "ALL";
  const dateFrom = searchParams.get("dateFrom");
  const dateTo = searchParams.get("dateTo");
  const q = (searchParams.get("q") || "").trim().toLowerCase();

  const fromDate = dateFrom ? new Date(`${dateFrom}T00:00:00+05:30`) : null;
  const toDate = dateTo ? new Date(`${dateTo}T23:59:59+05:30`) : null;

  const [distributions, letters, ttdBookings, auditLogs] = await Promise.all([
    typeFilter === "ALL" || typeFilter === "DISTRIBUTION"
      ? prisma.distribution.findMany({
          take: 100,
          orderBy: { createdAt: "desc" },
          include: {
            beneficiary: { select: { id: true, name: true } },
            createdBy: { select: { name: true } },
            items: {
              include: {
                item: { select: { name: true, isFinancial: true } },
              },
            },
          },
        })
      : Promise.resolve([]),
    typeFilter === "ALL" || typeFilter === "LETTER"
      ? prisma.referralLetter.findMany({
          take: 100,
          orderBy: { issuedAt: "desc" },
          include: {
            beneficiary: { select: { id: true, name: true } },
            reference: { select: { name: true } },
            issuedBy: { select: { name: true } },
          },
        })
      : Promise.resolve([]),
    typeFilter === "ALL" || typeFilter === "TTD"
      ? prisma.ttdBooking.findMany({
          take: 100,
          orderBy: { createdAt: "desc" },
          include: {
            beneficiary: { select: { id: true, name: true } },
            reference: { select: { name: true } },
            createdBy: { select: { name: true } },
          },
        })
      : Promise.resolve([]),
    typeFilter === "ALL" || typeFilter === "AUDIT"
      ? prisma.auditLog.findMany({
          take: 100,
          where:
            entityFilter !== "ALL" ? { entity: entityFilter } : undefined,
          orderBy: { createdAt: "desc" },
          include: {
            actor: { select: { name: true } },
          },
        })
      : Promise.resolve([]),
  ]);

  const events = [
    ...distributions.map((d) => ({
      id: `dist-${d.id}`,
      type: "DISTRIBUTION",
      entity: "Distribution",
      title: `${d.receiptNo} — ${d.beneficiary?.name || "Unnamed"}`,
      detail: d.items
        .map((i) =>
          i.item.isFinancial && i.amountPaise
            ? `${i.item.name} (${formatRupees(i.amountPaise)})`
            : `${i.item.name} × ${i.quantity}`
        )
        .join(", "),
      actorName: d.createdBy.name,
      timestamp: d.createdAt.toISOString(),
      href: `/distribute/receipt/${d.id}`,
      changes: null,
    })),
    ...letters.map((l) => ({
      id: `let-${l.id}`,
      type: "LETTER",
      entity: "ReferralLetter",
      title: `${l.letterNo} — ${l.beneficiary?.name || "Unnamed"}`,
      detail: `To: ${l.to || "—"}${l.reference?.name ? ` • Ref: ${l.reference.name}` : ""}`,
      actorName: l.issuedBy.name,
      timestamp: l.issuedAt.toISOString(),
      href: `/recommendation-letters`,
      changes: null,
    })),
    ...ttdBookings.map((t) => ({
      id: `ttd-${t.id}`,
      type: "TTD",
      entity: "TtdBooking",
      title: `TTD ${t.kind === "BREAK" ? "Break" : "Suprabhatam"} — ${t.beneficiary?.name || "Unnamed"}`,
      detail: `Darshan: ${t.date} • Ref: ${t.reference?.name || "—"}`,
      actorName: t.createdBy.name,
      timestamp: t.createdAt.toISOString(),
      href: t.kind === "BREAK" ? "/ttd/break" : "/ttd/suprabhatam",
      changes: null,
    })),
    ...auditLogs.map((a) => {
      let parsedChanges: Array<{ field: string; from: string; to: string }> = [];
      try {
        parsedChanges = JSON.parse(a.changes);
      } catch {
        parsedChanges = [];
      }
      const sentence =
        parsedChanges
          .map((c) => `${a.actor.name} changed ${c.field}: ${c.from} → ${c.to}`)
          .join("; ") || `${a.actor.name} performed ${a.action} on ${a.entity}`;
      return {
        id: `aud-${a.id}`,
        type: "AUDIT",
        entity: a.entity,
        title: `${a.entity} ${a.action}`,
        detail: sentence,
        actorName: a.actor.name,
        timestamp: a.createdAt.toISOString(),
        href: "/history?type=AUDIT",
        changes: parsedChanges,
      };
    }),
  ].filter((ev) => {
    const t = new Date(ev.timestamp);
    if (fromDate && t < fromDate) return false;
    if (toDate && t > toDate) return false;
    if (q) {
      const hay = `${ev.title} ${ev.detail} ${ev.actorName}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  events.sort(
    (a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
  );

  return NextResponse.json({
    events: events.slice(0, 150),
  });
}
