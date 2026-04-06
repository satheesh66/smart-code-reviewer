import express from 'express';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import reviewRouter from './src/routes/review.js';
import reviewPRRouter from './src/routes/reviewPR.js';

const __dirname = dirname(fileURLToPath(import.meta.url));
const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json({ limit: '100kb' }));
app.use(express.static(join(__dirname, 'public')));

app.use('/api/review', reviewRouter);
app.use('/api/review-pr', reviewPRRouter);

app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ error: err.message || 'Internal server error' });
});

app.listen(PORT, () => {
  console.log(`Smart Code Reviewer running on http://localhost:${PORT}`);
});
