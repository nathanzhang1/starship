import { prisma } from "../lib/prisma";

// ─── Mock embedder ────────────────────────────────────────────────────────────
// Returns a zero-vector so cosine similarity is always 0 — duplicates never fire
// in mock mode. Swapped out in Phase 1.J.

function mockEmbed(_text: string): number[] {
  return new Array(1536).fill(0);
}

// ─── Real embedder (activated in Phase 1.J) ───────────────────────────────────

async function realEmbed(text: string): Promise<number[]> {
  const { OpenAIEmbeddings } = await import("@langchain/openai");
  const embedder = new OpenAIEmbeddings({
    model: "text-embedding-3-small",
  });
  return embedder.embedQuery(text);
}

export async function embedText(text: string): Promise<number[]> {
  const useMock = process.env.ENABLE_MOCK_AI !== "false";
  if (useMock) return mockEmbed(text);
  return realEmbed(text);
}

// ─── pgvector raw SQL operations ──────────────────────────────────────────────

export async function upsertEmbedding(
  applicationId: string,
  vector: number[]
): Promise<void> {
  const vectorStr = `[${vector.join(",")}]`;
  await prisma.$executeRaw`
    UPDATE "Application"
    SET "jdEmbedding" = ${vectorStr}::vector
    WHERE id = ${applicationId}
  `;
}

export interface SimilarApplication {
  id: string;
  companyName: string;
  positionName: string;
  similarity: number;
  dateApplied: Date;
}

export async function similaritySearch(
  userId: string,
  vector: number[],
  threshold = 0.88,
  excludeId?: string
): Promise<SimilarApplication[]> {
  const vectorStr = `[${vector.join(",")}]`;

  // Only query when pgvector column exists and vector is non-zero
  const isZeroVector = vector.every((v) => v === 0);
  if (isZeroVector) return [];

  const results = await prisma.$queryRaw<SimilarApplication[]>`
    SELECT
      id,
      "companyName",
      "positionName",
      "dateApplied",
      1 - ("jdEmbedding" <=> ${vectorStr}::vector) AS similarity
    FROM "Application"
    WHERE
      "userId" = ${userId}
      AND "deletedAt" IS NULL
      AND "jdEmbedding" IS NOT NULL
      ${excludeId ? prisma.$queryRaw`AND id != ${excludeId}` : prisma.$queryRaw``}
    ORDER BY similarity DESC
    LIMIT 5
  `;

  return results.filter((r) => r.similarity >= threshold);
}
