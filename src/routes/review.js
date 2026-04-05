import { Router } from 'express';
import { getProvider } from '../providers/index.js';

const router = Router();

const VALID_LANGUAGES = ['javascript', 'typescript', 'python'];
const VALID_PROVIDERS = ['anthropic', 'openai', 'gemini'];

router.post('/', async (req, res, next) => {
  try {
    const { code, language, provider, apiKey } = req.body;

    if (!code || typeof code !== 'string') {
      return res.status(400).json({ error: 'Code is required' });
    }
    if (code.length > 50000) {
      return res.status(400).json({ error: 'Code must be under 50,000 characters' });
    }
    if (!VALID_LANGUAGES.includes(language)) {
      return res.status(400).json({ error: `Language must be one of: ${VALID_LANGUAGES.join(', ')}` });
    }
    if (!VALID_PROVIDERS.includes(provider)) {
      return res.status(400).json({ error: `Provider must be one of: ${VALID_PROVIDERS.join(', ')}` });
    }
    if (!apiKey || typeof apiKey !== 'string') {
      return res.status(400).json({ error: 'API key is required' });
    }

    const providerAdapter = getProvider(provider);
    const review = await providerAdapter.reviewCode(code, language, apiKey);

    res.json(review);
  } catch (err) {
    const status = err.status || err.statusCode;
    if (status === 401 || status === 403) {
      return res.status(401).json({ error: 'Invalid API key. Please check your key and try again.' });
    }
    if (status === 429) {
      return res.status(429).json({ error: 'Rate limit exceeded. Please wait a moment and try again.' });
    }
    next(err);
  }
});

export default router;
