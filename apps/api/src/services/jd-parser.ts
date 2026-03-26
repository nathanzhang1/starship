import { z } from "zod";
import type { ParsedJD } from "@repo/types";

// ─── Output schema (shared) ───────────────────────────────────────────────────

export const parsedJDSchema = z.object({
  companyName: z.string(),
  positionName: z.string(),
  locations: z.array(z.string()),
  industry: z.string().nullable(),
  roleType: z.enum([
    "FRONTEND",
    "BACKEND",
    "FULLSTACK",
    "MOBILE",
    "PM",
    "AI_ML",
    "DATA",
    "DEVOPS",
    "OTHER",
  ]),
  sponsorshipStatus: z.enum(["STATED", "NOT_STATED", "UNCLEAR"]),
  sponsorshipNote: z.string().nullable(),
  importance: z.enum(["HIGH", "MEDIUM", "LOW"]),
  requiresCitizenshipOrGreenCard: z.boolean(),
  fullText: z.string(),
});

// ─── Mock chain ───────────────────────────────────────────────────────────────

function mockParseJD(input: string): ParsedJD {
  return {
    companyName: "Stripe",
    positionName: "Software Engineer, Payments Infrastructure",
    locations: ["San Francisco, CA", "Remote"],
    industry: "Fintech",
    roleType: "BACKEND",
    sponsorshipStatus: "NOT_STATED",
    sponsorshipNote: null,
    importance: "HIGH",
    requiresCitizenshipOrGreenCard: false,
    fullText: input,
  };
}

// ─── Real chain (activated in Phase 1.J) ─────────────────────────────────────

async function realParseJD(input: string): Promise<ParsedJD> {
  const { ChatAnthropic } = await import("@langchain/anthropic");

  const model = new ChatAnthropic({
    model: "claude-sonnet-4-5",
    temperature: 0,
  });

  const systemPrompt = `You are a job description parser. Extract structured data from the provided job posting text.
Return ONLY valid JSON matching the schema below. If a field cannot be determined, return null.

Schema:
{
  "companyName": string,
  "positionName": string,
  "locations": string[],
  "industry": string | null,
  "roleType": "FRONTEND" | "BACKEND" | "FULLSTACK" | "MOBILE" | "PM" | "AI_ML" | "DATA" | "DEVOPS" | "OTHER",
  "sponsorshipStatus": "STATED" | "NOT_STATED" | "UNCLEAR",
  "sponsorshipNote": string | null,
  "importance": "HIGH" | "MEDIUM" | "LOW",
  "requiresCitizenshipOrGreenCard": boolean,
  "fullText": string
}

Importance heuristics: HIGH for FAANG/top-tier (Google, Meta, Apple, Microsoft, Amazon, OpenAI, Anthropic, Stripe, Airbnb, etc.), MEDIUM for well-known mid-tier companies, LOW otherwise.

For requiresCitizenshipOrGreenCard: set true only if the posting explicitly requires US citizenship or permanent residence (green card).

For fullText: return the cleaned job description text as provided.`;

  const response = await model.invoke([
    { role: "system", content: systemPrompt },
    { role: "user", content: input },
  ]);

  const content =
    typeof response.content === "string"
      ? response.content
      : response.content
          .filter((c) => c.type === "text")
          .map((c) => (c as { type: "text"; text: string }).text)
          .join("");

  // Strip markdown code fences if present
  const jsonText = content.replace(/^```(?:json)?\s*/m, "").replace(/```\s*$/m, "").trim();

  const parsed = parsedJDSchema.parse(JSON.parse(jsonText));
  return parsed;
}

// ─── Entry point ──────────────────────────────────────────────────────────────

export async function parseJD(input: string): Promise<ParsedJD> {
  const useMock = process.env.ENABLE_MOCK_AI !== "false";

  if (useMock) {
    // Tiny simulated delay so loading states render correctly in dev
    await new Promise((r) => setTimeout(r, 300));
    return mockParseJD(input);
  }

  return realParseJD(input);
}
