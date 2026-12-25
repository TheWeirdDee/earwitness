import { handleUpload, type HandleUploadBody } from "@vercel/blob/client";
import { MAX_BYTES } from "@/lib/api";
import { hasBudget, takeUpload } from "@/lib/server/budget";
import { fail, failWith, ok } from "@/lib/server/respond";

const PATH = /^s\/[0-9a-f]{32}\/original-[17]d\.(mp3|m4a|wav|ogg|webm|flac)$/;

/** Says whether there is room left today, so the page can tell a full day from a dropped connection. */
export async function GET() {
  try {
    return (await hasBudget()) ? ok({ open: true }) : fail({ error: "over_budget" });
  } catch (error) {
    return failWith(error);
  }
}

/** Hands the browser a one-file upload token. The audio itself never passes through here. */
export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as HandleUploadBody | null;
  if (!body) return fail({ error: "bad_request" });
  if (body.type === "blob.generate-client-token") {
    if (!PATH.test(body.payload?.pathname)) return fail({ error: "bad_request" });
    try {
      if (!(await hasBudget()) || !(await takeUpload())) return fail({ error: "over_budget" });
    } catch (error) {
      return failWith(error);
    }
  }
  try {
    return ok(await handleUpload({
      body, request,
      onBeforeGenerateToken: async (pathname) => {
        if (!PATH.test(pathname)) throw new Error("Unexpected upload path");
        return { allowedContentTypes: ["audio/*"], maximumSizeInBytes: MAX_BYTES, addRandomSuffix: true, validUntil: Date.now() + 2 * 3_600_000 };
      },
    }));
  } catch {
    return fail({ error: "bad_request" });
  }
}
