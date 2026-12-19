import { NextResponse } from "next/server";
import fs from "fs";
import path from "path";
import { prisma } from "@/lib/db";
import { requireAuth } from "@/lib/auth";

const UPLOAD_DIR = path.join(process.cwd(), "storage", "uploads");

export async function GET(
  _req: Request,
  { params }: { params: { id: string } }
) {
  const auth = await requireAuth();
  if (auth.error) return auth.error;

  const asset = await prisma.fileAsset.findUnique({
    where: { id: params.id },
  });

  if (!asset) {
    return NextResponse.json({ error: "File not found" }, { status: 404 });
  }

  const filePath = path.join(UPLOAD_DIR, path.basename(asset.storedName));
  if (!fs.existsSync(filePath)) {
    return NextResponse.json({ error: "File missing on disk" }, { status: 404 });
  }

  const buffer = fs.readFileSync(filePath);
  const safeName = asset.originalName.replace(/["\r\n]/g, "_");

  return new NextResponse(buffer, {
    status: 200,
    headers: {
      "Content-Type": asset.mime,
      "Content-Length": String(buffer.length),
      "X-Content-Type-Options": "nosniff",
      "Content-Disposition": `inline; filename="${safeName}"`,
      "Cache-Control": "private, max-age=300",
    },
  });
}
