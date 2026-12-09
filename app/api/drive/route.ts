import { NextResponse, type NextRequest } from "next/server";
export const runtime = "nodejs";

/** Fetch a PUBLIC Google Drive file by link. Only the file id is taken from the link; the host is fixed (no SSRF). */
export async function GET(req: NextRequest) {
  const link = req.nextUrl.searchParams.get("url") ?? "";
  const id = link.match(/\/d\/([\w-]{10,})/)?.[1] ?? link.match(/[?&]id=([\w-]{10,})/)?.[1];
  if (!id || !/^https:\/\/drive\.google\.com\//.test(link)) return NextResponse.json({ error: "Paste a public drive.google.com file link." }, { status: 400 });
  const r = await fetch(`https://drive.google.com/uc?export=download&id=${id}`, { redirect: "follow" });
  const type = r.headers.get("content-type") ?? "";
  if (!r.ok || type.includes("text/html")) return NextResponse.json({ error: "Could not download. Is the file shared as 'Anyone with the link'?" }, { status: 422 });
  const buf = await r.arrayBuffer();
  if (buf.byteLength > 25 * 1024 * 1024) return NextResponse.json({ error: "File over 25 MB." }, { status: 413 });
  return new Response(buf, { headers: { "content-type": type || "application/pdf", "x-file-id": id } });
}
