import { getProvider } from '../providers/index.js';
import { createBatches } from '../github/batchFiles.js';
import { buildBatchPrompt, buildSynthesisPrompt } from '../prompt/buildPRPrompt.js';

/**
 * Review a PR by batching files, running parallel AI calls, and synthesizing.
 */
export async function reviewPR({ prData, provider, apiKey }) {
  const providerAdapter = getProvider(provider);
  const prContext = {
    title: prData.title,
    description: prData.description,
    commits: prData.commits,
    totalFiles: prData.totalFiles,
  };

  // Create intelligent batches
  const batches = createBatches(prData.files);

  if (batches.length === 0) {
    return {
      overallScore: 5,
      summary: 'No reviewable files found in this PR.',
      designVerdict: 'N/A',
      groups: [],
    };
  }

  // Step 1: Review each batch in parallel
  const batchResults = await Promise.all(
    batches.map(async (batch, i) => {
      const { systemPrompt, userPrompt } = buildBatchPrompt(batch, prContext);
      try {
        return await providerAdapter.reviewWithPrompt(systemPrompt, userPrompt, apiKey);
      } catch (err) {
        // Propagate auth/rate errors immediately — don't swallow them
        const status = err.status || err.statusCode;
        if (status === 401 || status === 403 || status === 429) throw err;
        console.error(`Batch ${i + 1}/${batches.length} failed:`, err.message);
        return { findings: [] };
      }
    })
  );

  // Step 2: Synthesize into themed groups
  const { systemPrompt, userPrompt } = buildSynthesisPrompt(batchResults, prContext);
  const synthesized = await providerAdapter.reviewWithPrompt(systemPrompt, userPrompt, apiKey);

  return {
    ...synthesized,
    batchCount: batches.length,
  };
}
