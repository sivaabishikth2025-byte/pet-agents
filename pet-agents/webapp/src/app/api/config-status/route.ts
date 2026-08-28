import { NextResponse } from "next/server";
import * as fs from "fs";
import * as path from "path";

function hasEnvKey(content: string, key: string) {
  return content.split("\n").some((line) => {
    const t = line.trim();
    return t.startsWith(`${key}=`) && t.length > key.length + 1;
  });
}

export async function GET() {
  try {
    const envPath = path.resolve(process.cwd(), "..", "adk-agents", ".env");
    if (!fs.existsSync(envPath)) {
      return NextResponse.json({ configured: false });
    }

    const content = fs.readFileSync(envPath, "utf-8");

    const hasGroq = hasEnvKey(content, "GROQ_API_KEY");
    const hasGoogle = hasEnvKey(content, "GOOGLE_API_KEY");
    const hasOpenAI = hasEnvKey(content, "OPENAI_API_KEY");

    const configured = hasGroq || hasGoogle || hasOpenAI;
    const backend = hasGroq ? "groq" : hasGoogle ? "google" : hasOpenAI ? "openai" : null;

    return NextResponse.json({ configured, backend });
  } catch {
    return NextResponse.json({ configured: false });
  }
}
