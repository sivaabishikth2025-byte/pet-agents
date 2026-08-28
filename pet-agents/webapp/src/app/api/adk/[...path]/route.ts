/**
 * Server-side proxy to the ADK API server.
 * All browser requests go to /api/adk/... and this forwards them to localhost:8000.
 * This avoids CORS entirely since the request is server→server.
 */
import { NextRequest, NextResponse } from "next/server";

const ADK_BASE = process.env.ADK_URL ?? "http://localhost:8000";

async function proxy(req: NextRequest, path: string[]) {
  const adkPath = path.join("/");
  const url = `${ADK_BASE}/${adkPath}`;

  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };

  let body: string | undefined;
  if (req.method !== "GET" && req.method !== "DELETE") {
    try {
      body = await req.text();
    } catch {
      body = undefined;
    }
  }

  try {
    const resp = await fetch(url, {
      method: req.method,
      headers,
      body,
      // @ts-expect-error - Node 18+ fetch duplex
      duplex: "half",
    });

    const contentType = resp.headers.get("content-type") ?? "application/json";

    // Stream SSE responses straight through
    if (contentType.includes("text/event-stream")) {
      return new NextResponse(resp.body, {
        status: resp.status,
        headers: {
          "Content-Type": "text/event-stream",
          "Cache-Control": "no-cache",
          Connection: "keep-alive",
          "Access-Control-Allow-Origin": "*",
        },
      });
    }

    const data = await resp.text();
    return new NextResponse(data, {
      status: resp.status,
      headers: {
        "Content-Type": contentType,
        "Access-Control-Allow-Origin": "*",
      },
    });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    return NextResponse.json(
      { error: `ADK proxy error: ${msg}` },
      { status: 502 }
    );
  }
}

export async function GET(req: NextRequest, { params }: { params: { path: string[] } }) {
  return proxy(req, params.path);
}
export async function POST(req: NextRequest, { params }: { params: { path: string[] } }) {
  return proxy(req, params.path);
}
export async function DELETE(req: NextRequest, { params }: { params: { path: string[] } }) {
  return proxy(req, params.path);
}
export async function PATCH(req: NextRequest, { params }: { params: { path: string[] } }) {
  return proxy(req, params.path);
}
