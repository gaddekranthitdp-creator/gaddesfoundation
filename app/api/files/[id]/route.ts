import { NextResponse } from "next/server";
import fs from "fs";
import path from "path";
import { prisma } from "@/lib/db";
import { requireAuth } from "@/lib/auth";

const UPLOAD_DIR = path.join(process.cwd(), "storage", "uploads");

function getSupabaseStorageConfig() {
  const url = process.env.SUPABASE_URL?.replace(/\/+$/, "");
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const bucket = process.env.SUPABASE_STORAGE_BUCKET || "uploads";
  if (url && serviceKey) {
    return { url, serviceKey, bucket };
  }
  return null;
}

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

  const safeName = asset.originalName.replace(/["\r\n]/g, "_");
  const supa = getSupabaseStorageConfig();

  if (supa) {
    const fileRes = await fetch(
      `${supa.url}/storage/v1/object/${encodeURIComponent(supa.bucket)}/${encodeURIComponent(path.basename(asset.storedName))}`,
      {
        headers: {
          Authorization: `Bearer ${supa.serviceKey}`,
          apikey: supa.serviceKey,
        },
        cache: "no-store",
      }
    );

    if (!fileRes.ok) {
      return NextResponse.json(
        { error: "File missing in cloud storage" },
        { status: 404 }
      );
    }

    const buffer = Buffer.from(await fileRes.arrayBuffer());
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

  const filePath = path.join(UPLOAD_DIR, path.basename(asset.storedName));
  if (!fs.existsSync(filePath)) {
    return NextResponse.json({ error: "File missing on disk" }, { status: 404 });
  }

  const buffer = fs.readFileSync(filePath);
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
