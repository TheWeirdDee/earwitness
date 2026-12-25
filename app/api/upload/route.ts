import { handleUpload, type HandleUploadBody } from "@vercel/blob/client";
import { MAX_BYTES } from "@/lib/api";
import { hasBudget, takeUpload } from "@/lib/server/budget";
import { fail, ok } from "@/lib/server/respond";

const PATH = /^s\/[0-9a-f]{32}\/original-[17]d\.(mp3|m4a|wav|ogg|webm|flac)$/;

/** Says whether there is room left today, so the page can tell a full day from a dropped connection. */
export async function GET() {
  return (await hasBudget()) ? ok({ open: true }) : fail({ error: "over_budget" });
}

/** Hands the browser a one-file upload token. The audio itself never passes through here. */
export async function POST(request: Request) {
  try {
    const body = (await request.json()) as HandleUploadBody;
    if (body.type === "blob.generate-client-token") {
      if (!PATH.test(body.payload.pathname)) return fail({ error: "bad_request" });
      if (!(await hasBudget()) || !(await takeUpload())) return fail({ error: "over_budget" });
    }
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
