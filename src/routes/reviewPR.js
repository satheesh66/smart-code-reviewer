import { Router } from 'express';
import { parsePRUrl, fetchPRData } from '../github/fetchPR.js';
import { reviewPR } from '../services/reviewPR.js';

const router = Router();

const VALID_PROVIDERS = ['anthropic', 'openai', 'gemini'];

router.post('/', async (req, res, next) => {
  try {
    const { prUrl, githubToken, provider, apiKey, fullReview } = req.body;

    if (!prUrl || typeof prUrl !== 'string') {
      return res.status(400).json({ error: 'PR URL is required' });
    }

    try {
      parsePRUrl(prUrl);
    } catch (e) {
      return res.status(400).json({ error: e.message });
    }

    if (!VALID_PROVIDERS.includes(provider)) {
      return res.status(400).json({ error: `Provider must be one of: ${VALID_PROVIDERS.join(', ')}` });
    }
    if (!apiKey || typeof apiKey !== 'string') {
      return res.status(400).json({ error: 'API key is required' });
    }

    // Step 1: Fetch PR data from GitHub
    const prData = await fetchPRData(prUrl, githubToken || null, !!fullReview);

    // Step 2: Run AI review
    const review = await reviewPR({ prData, provider, apiKey });

    // Return combined response
    res.json({
      title: prData.title,
      description: prData.description,
      commits: prData.commits.length,
      totalFiles: prData.totalFiles,
      filesReviewed: prData.filesReviewed,
      ...review,
    });
  } catch (err) {
    const status = err.status || err.statusCode;
    if (status === 401 || status === 403) {
      return res.status(401).json({ error: 'Invalid API key. Please check your key and try again.' });
    }
    if (status === 404) {
      return res.status(404).json({ error: err.message });
    }
    if (status === 429) {
      return res.status(429).json({ error: 'Rate limit exceeded. Please wait a moment and try again.' });
    }
    // Check for auth errors buried in the message
    const msg = (err.message || '').toLowerCase();
    if (msg.includes('authentication') || msg.includes('invalid') && msg.includes('key')) {
      return res.status(401).json({ error: 'Invalid API key. Please check your key and try again.' });
    }
    next(err);
  }
});

export default router;
