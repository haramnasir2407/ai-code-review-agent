import 'dotenv/config';
import express, { Request, Response, NextFunction } from 'express';
import cors from 'cors';
import { reviewCode } from './reviewAgent';
import { ReviewRequest, ApiError } from './types';

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(express.json({ limit: '1mb' }));

app.post('/api/review', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { code, language, filename } = req.body as ReviewRequest;

    if (!code || typeof code !== 'string' || code.trim().length === 0) {
      res.status(400).json({ error: 'Missing required field: code must be a non-empty string' } as ApiError);
      return;
    }

    if (!language || typeof language !== 'string') {
      res.status(400).json({ error: 'Missing required field: language' } as ApiError);
      return;
    }

    if (code.length > 50000) {
      res.status(400).json({ error: 'Code exceeds maximum length of 50,000 characters' } as ApiError);
      return;
    }

    const result = await reviewCode({ code: code.trim(), language, filename });
    res.json(result);
  } catch (err) {
    next(err);
  }
});

app.get('/api/health', (_req: Request, res: Response) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

app.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
  console.error('[Error]', err.message);
  const apiError: ApiError = {
    error: 'An unexpected error occurred',
    details: process.env.NODE_ENV !== 'production' ? err.message : undefined,
  };
  res.status(500).json(apiError);
});

app.listen(PORT, () => {
  console.log(`AI Code Review server running on http://localhost:${PORT}`);
});
