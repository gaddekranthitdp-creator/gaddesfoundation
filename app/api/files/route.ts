import { NextResponse } from "next/server";
import fs from "fs";
import path from "path";
import crypto from "crypto";
import { prisma } from "@/lib/db";
import { requireAuth } from "@/lib/auth";

const MAX_BYTES = 5 * 1024 * 1024; // 5 MB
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

function detectMimeByMagicBytes(
  buf: Buffer
): { mime: string; ext: string } | null {
  if (buf.length < 12) return null;

  // PDF: %PDF-
  if (
    buf[0] === 0x25 &&
    buf[1] === 0x50 &&
    buf[2] === 0x44 &&
    buf[3] === 0x46 &&
    buf[4] === 0x2d
  ) {
    return { mime: "application/pdf", ext: ".pdf" };
  }

  // JPEG: FF D8 FF
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) {
    return { mime: "image/jpeg", ext: ".jpg" };
  }

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buf[0] === 0x89 &&
    buf[1] === 0x50 &&
    buf[2] === 0x4e &&
    buf[3] === 0x47 &&
    buf[4] === 0x0d &&
    buf[5] === 0x0a &&
    buf[6] === 0x1a &&
    buf[7] === 0x0a
  ) {
    return { mime: "image/png", ext: ".png" };
  }

  // WebP: RIFF....WEBP
  if (
    buf[0] === 0x52 &&
    buf[1] === 0x49 &&
    buf[2] === 0x46 &&
    buf[3] === 0x46 &&
    buf[8] === 0x57 &&
    buf[9] === 0x45 &&
    buf[10] === 0x42 &&
    buf[11] === 0x50
  ) {
    return { mime: "image/webp", ext: ".webp" };
  }

  return null;
}

export async function POST(req: Request) {
  const auth = await requireAuth();
  if (auth.error) return auth.error;

  try {
    const formData = await req.formData();
    const file = formData.get("file");

    if (!(file instanceof File)) {
      return NextResponse.json({ error: "No file provided" }, { status: 400 });
    }

    if (file.size === 0) {
      return NextResponse.json({ error: "Empty file" }, { status: 400 });
    }

    if (file.size > MAX_BYTES) {
      return NextResponse.json(
        { error: "File exceeds maximum size of 5 MB" },
        { status: 400 }
      );
    }

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    const detected = detectMimeByMagicBytes(buffer);
    if (!detected) {
      return NextResponse.json(
        {
          error:
            "Unsupported or invalid file content. Only PDF, JPG, PNG, and WebP are allowed.",
        },
        { status: 400 }
      );
    }

    const storedName = `${crypto.randomUUID()}${detected.ext}`;
    const supa = getSupabaseStorageConfig();

    if (supa) {
      const uploadRes = await fetch(
        `${supa.url}/storage/v1/object/${encodeURIComponent(supa.bucket)}/${encodeURIComponent(storedName)}`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${supa.serviceKey}`,
            apikey: supa.serviceKey,
            "Content-Type": detected.mime,
            "x-upsert": "false",
          },
          body: buffer,
        }
      );

      if (!uploadRes.ok) {
        return NextResponse.json(
          { error: "Failed to upload file to cloud storage" },
          { status: 500 }
        );
      }
    } else {
      fs.mkdirSync(UPLOAD_DIR, { recursive: true });
      fs.writeFileSync(path.join(UPLOAD_DIR, storedName), buffer);
    }

    const asset = await prisma.fileAsset.create({
      data: {
        storedName,
        originalName: file.name || `upload${detected.ext}`,
        mime: detected.mime,
        size: buffer.length,
        uploadedById: auth.user.id,
      },
      select: {
        id: true,
        originalName: true,
        mime: true,
        size: true,
        createdAt: true,
      },
    });

    return NextResponse.json({ file: asset }, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "Failed to upload file" },
      { status: 500 }
    );
  }
}
