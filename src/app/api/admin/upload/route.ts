import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import fs from "fs";
import path from "path";
import { getSessionTokenFromCookies } from "@/lib/auth";
import { ensureFreshDb, getSessionUser, logAudit } from "@/lib/db";
import { getSupabaseConfig, uploadImageToSupabase } from "@/lib/supabase";

const MAX_UPLOAD_BYTES = 10 * 1024 * 1024; // 10 MB

const ALLOWED_IMAGE_TYPES: Record<string, string> = {
  "image/jpeg": ".jpg",
  "image/jpg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
  "image/gif": ".gif",
  "image/avif": ".avif",
};

const IS_SERVERLESS = Boolean(
  process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME
);

export async function POST(req: NextRequest) {
  try {
    await ensureFreshDb(false);
    const token = await getSessionTokenFromCookies();
    const user = getSessionUser(token);
    if (!user || user.role === "support") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
    }

    const formData = await req.formData();
    const file = formData.get("file") as File | null;
    if (!file) {
      return NextResponse.json({ error: "No file uploaded" }, { status: 400 });
    }

    const mime = (file.type || "").toLowerCase().trim();
    const ext = ALLOWED_IMAGE_TYPES[mime];
    if (!ext) {
      return NextResponse.json(
        { error: "Unsupported file format. Please upload a JPG, PNG, WebP, GIF, or AVIF image." },
        { status: 400 }
      );
    }

    if (file.size > MAX_UPLOAD_BYTES) {
      return NextResponse.json(
        { error: "Image exceeds the 10 MB size limit. Please compress or resize before uploading." },
        { status: 413 }
      );
    }

    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);
    if (buffer.length === 0 || buffer.length > MAX_UPLOAD_BYTES) {
      return NextResponse.json(
        { error: "Invalid or empty image file." },
        { status: 400 }
      );
    }

    const stem = path
      .basename(file.name || "image", path.extname(file.name || ""))
      .replace(/[^a-zA-Z0-9_-]/g, "_")
      .slice(0, 48) || "image";
    const shortRand = crypto.randomBytes(3).toString("hex");
    const filename = `${Date.now()}-${shortRand}-${stem}${ext}`;

    const supabaseCfg = getSupabaseConfig();

    // 1. Prefer Supabase Storage when SUPABASE_URL + SUPABASE_SECRET_KEY / SUPABASE_SERVICE_ROLE_KEY are configured
    if (supabaseCfg.enabled) {
      const supabaseUrl = await uploadImageToSupabase(filename, mime, buffer);
      if (supabaseUrl) {
        await ensureFreshDb(true);
        await logAudit(
          user,
          "upload_image",
          "supabase_storage",
          filename,
          `Uploaded ${supabaseUrl} (${buffer.length} bytes)`
        );
        return NextResponse.json({ url: supabaseUrl, storage: "supabase" });
      }

      if (IS_SERVERLESS) {
        return NextResponse.json(
          {
            error:
              "Supabase Storage rejected the image upload. Verify SUPABASE_URL and SUPABASE_SECRET_KEY permissions.",
          },
          { status: 502 }
        );
      }
    } else if (IS_SERVERLESS) {
      return NextResponse.json(
        {
          error:
            "Cloud storage is not configured on this deployment. Set SUPABASE_URL and SUPABASE_SECRET_KEY in your environment variables to upload images.",
        },
        { status: 503 }
      );
    }

    // 2. Local filesystem fallback for localhost / persistent Node server development
    const uploadDir = path.join(process.cwd(), "public", "uploads");
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    const fullPath = path.join(uploadDir, filename);
    fs.writeFileSync(fullPath, buffer);

    const publicUrl = `/uploads/${filename}`;
    await logAudit(user, "upload_image", "media", filename, `Uploaded ${publicUrl} (${buffer.length} bytes)`);

    return NextResponse.json({ url: publicUrl, storage: "local" });
  } catch (err) {
    console.error("POST /api/admin/upload error:", err);
    return NextResponse.json({ error: "Upload failed" }, { status: 500 });
  }
}
