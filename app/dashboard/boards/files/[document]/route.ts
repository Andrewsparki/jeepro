import { createReadStream } from "node:fs";
import { readFile, stat } from "node:fs/promises";
import { join } from "node:path";
import { Readable } from "node:stream";
import { getAuthUser } from "@/lib/supabase/server";

const documents = {
  mathematics: { file: "mathematics.pdf", name: "Mathematics Question Bank.pdf" },
};

export async function GET(request: Request, { params }: { params: Promise<{ document: string }> }) {
  if (!await getAuthUser()) return new Response(null, { status: 401 });

  const { document } = await params;
  const question = new URL(request.url).searchParams.get("question");
  if (question !== null) {
    if (document !== "mathematics" || !/^[a-z0-9.\-]+\.webp$/.test(question)) {
      return new Response(null, { status: 404 });
    }
    const image = await readFile(join(process.cwd(), "features", "boards", "documents", "mathematics-questions", question)).catch(() => null);
    return image ? new Response(image, { headers: { "Content-Type": "image/webp", "Cache-Control": "private, max-age=3600" } }) : new Response(null, { status: 404 });
  }
  if (!Object.hasOwn(documents, document)) return new Response(null, { status: 404 });
  const { file, name } = documents[document as keyof typeof documents];
  const path = join(process.cwd(), "features", "boards", "documents", file);
  const details = await stat(path).catch(() => null);
  if (!details?.isFile()) return new Response(null, { status: 404 });

  const headers = new Headers({
    "Accept-Ranges": "bytes",
    "Cache-Control": "private, no-store",
    "Content-Disposition": `inline; filename="${name}"`,
    "Content-Type": "application/pdf",
    "X-Content-Type-Options": "nosniff",
  });

  let start = 0;
  let end = details.size - 1;
  const range = request.headers.get("range");
  if (range) {
    const match = /^bytes=(\d*)-(\d*)$/.exec(range);
    const first = match?.[1];
    const last = match?.[2];
    if (first) {
      start = Number(first);
      if (last) end = Math.min(end, Number(last));
    } else if (last) {
      start = Math.max(0, details.size - Number(last));
    }
    if ((!first && !last) || !Number.isSafeInteger(start) || !Number.isSafeInteger(end) || start > end) {
      headers.set("Content-Range", `bytes */${details.size}`);
      return new Response(null, { status: 416, headers });
    }
    headers.set("Content-Range", `bytes ${start}-${end}/${details.size}`);
  }

  headers.set("Content-Length", String(end - start + 1));
  const stream = Readable.toWeb(createReadStream(path, { start, end })) as ReadableStream<Uint8Array>;
  return new Response(stream, { status: range ? 206 : 200, headers });
}
