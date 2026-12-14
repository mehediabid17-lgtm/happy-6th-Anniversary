import express from 'express';
import { createServer as createViteServer } from 'vite';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';
import dotenv from 'dotenv';

dotenv.config();

const __dirname = path.dirname(fileURLToPath(import.meta.url));

async function startServer() {
  const app = express();
  app.use(express.json());

  // Initialize Gemini AI client for server-side calls
  const ai = new GoogleGenAI({
    apiKey: process.env.GEMINI_API_KEY || '',
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });

  // API endpoint to generate custom AI anniversary poem / love note
  app.post('/api/generate-poem', async (req, res) => {
    try {
      const { tone = 'romantic', customNote = '' } = req.body;

      if (!process.env.GEMINI_API_KEY) {
        return res.status(400).json({
          error: 'Gemini API key is not configured. Please check your Settings > Secrets.',
        });
      }

      const prompt = `Write a deeply romantic, beautiful 6th-anniversary poem and love message from Abid to his beloved wife Era. 
      Anniversary Date: December 18, 2026 (18/12/2026).
      Tone: ${tone}.
      Additional context/note from Abid: ${customNote || '6 years of pure love, unforgettable memories, standing by each other through everything.'}
      Include a mix of English and a touch of sweet poetic Banglish/Bengali emotion if appropriate, making it feel deeply personal, emotional, and heartfelt.`;

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: prompt,
        config: {
          systemInstruction: 'You are an expert romantic poet and writer crafting anniversary love notes for a devoted husband named Abid to his wife Era.',
        },
      });

      res.json({ poem: response.text || 'Era, my love, you are my everything...' });
    } catch (error: any) {
      console.error('Error generating poem:', error);
      res.status(500).json({ error: error.message || 'Failed to generate poem' });
    }
  });

  // Vite dev server middleware
  const isProduction = process.env.NODE_ENV === 'production';
  if (!isProduction) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(path.resolve(__dirname, 'dist')));
    app.get('*', (_, res) => {
      res.sendFile(path.resolve(__dirname, 'dist', 'index.html'));
    });
  }

  const port = Number(process.env.PORT || 3000);
  app.listen(port, '0.0.0.0', () => {
    console.log(`Server running on http://localhost:${port}`);
  });
}

startServer();
