import { embedText, similaritySearch, type SimilarApplication } from "./embeddings";

export interface DuplicateResult {
  isDuplicate: boolean;
  matches: Array<{
    applicationId: string;
    companyName: string;
    positionName: string;
    similarity: number;
    dateApplied: string;
  }>;
}

export async function checkDuplicate(
  userId: string,
  jobDescriptionText: string,
  excludeApplicationId?: string
): Promise<DuplicateResult> {
  const vector = await embedText(jobDescriptionText);
  const matches = await similaritySearch(userId, vector, 0.88, excludeApplicationId);

  return {
    isDuplicate: matches.length > 0,
    matches: matches.map((m: SimilarApplication) => ({
      applicationId: m.id,
      companyName: m.companyName,
      positionName: m.positionName,
      similarity: Number(m.similarity),
      dateApplied: m.dateApplied.toISOString(),
    })),
  };
}
