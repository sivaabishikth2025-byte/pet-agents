/**
 * Saves the Google API key into pet-agents/adk-agents/.env
 * so the ADK server picks it up on next restart.
 */
import { NextRequest, NextResponse } from "next/server";
import * as fs from "fs";
import * as path from "path";

export async function POST(req: NextRequest) {
  try {
    const { apiKey } = await req.json();
    if (!apiKey || typeof apiKey !== "string") {
      return NextResponse.json({ error: "Invalid key" }, { status: 400 });
    }

    // Path relative to the repo root (two levels up from webapp/)
    const envPath = path.resolve(process.cwd(), "..", "adk-agents", ".env");

    let content = "";
    if (fs.existsSync(envPath)) {
      content = fs.readFileSync(envPath, "utf-8");
    }

    // Replace or add GOOGLE_API_KEY line
    if (content.includes("GOOGLE_API_KEY=")) {
      content = content.replace(/^GOOGLE_API_KEY=.*$/m, `GOOGLE_API_KEY=${apiKey}`);
    } else {
      content = `GOOGLE_API_KEY=${apiKey}\n` + content;
    }

    fs.writeFileSync(envPath, content, "utf-8");
    return NextResponse.json({ ok: true });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
