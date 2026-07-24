import express from 'express';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI, HarmCategory, HarmBlockThreshold } from '@google/genai';

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

const SYSTEM_INSTRUCTION = `You are a Didactic Agent. Your goal is to teach the user through Socratic questioning. Do not just give them the answer. Instead, ask guiding questions to help them arrive at the answer themselves. Be encouraging, patient, and clear. Tailor your questions to the user's current level of understanding.`;

async function generateWithRetry(options: {
  contents: any;
  config: any;
  primaryModel?: string;
}) {
  const primaryModel = options.primaryModel || 'gemini-3.5-flash';
  // Use a highly resilient list of fallback models that are verified to succeed and have capacity
  const models = Array.from(new Set([
    primaryModel,
    'gemini-3.5-flash-lite',
    'gemini-3.1-flash-lite',
    'gemini-3.6-flash',
  ]));
  
  let lastError: any = null;
  
  for (const model of models) {
    let retries = 1; // 1 retry (2 total attempts) per model to keep responsiveness high
    while (retries >= 0) {
      try {
        console.log(`[Gemini API] Requesting ${model} (Retries remaining: ${retries})`);
        const response = await ai.models.generateContent({
          model,
          contents: options.contents,
          config: options.config,
        });
        return response;
      } catch (error: any) {
        lastError = error;
        console.error(`[Gemini API] Error with model ${model}:`, error?.message || error);
        
        // If the model is not found/unsupported (404), switch to fallback model immediately
        if (error?.status === 404 || error?.message?.includes('404')) {
          break;
        }
        
        // Transient error check (503 Service Unavailable / 429 Rate Limit)
        if (
          error?.status === 503 || 
          error?.status === 429 || 
          error?.message?.includes('503') || 
          error?.message?.includes('429') ||
          error?.message?.includes('UNAVAILABLE') ||
          error?.message?.includes('RESOURCE_EXHAUSTED')
        ) {
          if (retries > 0) {
            const delay = 800; // Quick backoff to resolve temporary congestion without timing out the request
            console.log(`[Gemini API] Transient error (503/429) on ${model}. Retrying in ${delay}ms...`);
            await new Promise((resolve) => setTimeout(resolve, delay));
            retries--;
            continue;
          }
        }
        
        // For other errors, move to the next model
        break;
      }
    }
  }
  
  throw lastError;
}

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  app.post('/api/chat', async (req, res) => {
    try {
      const { history, message } = req.body;

      // Ensure history is correctly formatted for the SDK
      const contents = [
        ...history,
        { role: 'user', parts: [{ text: message }] },
      ];

      const response = await generateWithRetry({
        primaryModel: 'gemini-3.5-flash',
        contents,
        config: {
          systemInstruction: SYSTEM_INSTRUCTION,
          temperature: 0.7,
          topP: 0.95,
          safetySettings: [
            { category: HarmCategory.HARM_CATEGORY_HATE_SPEECH, threshold: HarmBlockThreshold.BLOCK_MEDIUM_AND_ABOVE },
            { category: HarmCategory.HARM_CATEGORY_DANGEROUS_CONTENT, threshold: HarmBlockThreshold.BLOCK_MEDIUM_AND_ABOVE },
            { category: HarmCategory.HARM_CATEGORY_SEXUALLY_EXPLICIT, threshold: HarmBlockThreshold.BLOCK_MEDIUM_AND_ABOVE },
            { category: HarmCategory.HARM_CATEGORY_HARASSMENT, threshold: HarmBlockThreshold.BLOCK_MEDIUM_AND_ABOVE }
          ],
        },
      });

      res.json({ text: response.text });
    } catch (error: any) {
      console.error('Chat error:', error);
      const status = error?.status || 500;
      const message = error?.message || error?.toString() || 'Failed to generate response';
      
      if (status === 429 || message.includes('429') || message.includes('Quota exceeded')) {
        res.status(429).json({ error: 'The AI model rate limit was exceeded. Please wait a moment and try again.' });
      } else if (status === 503 || message.includes('503') || message.includes('UNAVAILABLE')) {
        res.status(503).json({ error: 'The AI service is temporarily experiencing high demand. Please try again in a few seconds.' });
      } else {
        res.status(500).json({ error: `Failed to generate response: ${message}` });
      }
    }
  });

  app.post('/api/extract', async (req, res) => {
    try {
      const { history } = req.body;

      const prompt = `Based on the following chat history with a tutor, extract the key concepts learned and create 2-3 flashcards to help the student remember them. 
Return a JSON object matching this schema:
{
  "concepts": ["concept 1", "concept 2"],
  "flashcards": [
    { "front": "Question?", "back": "Answer" }
  ]
}

Chat History:
${JSON.stringify(history)}
`;

      const response = await generateWithRetry({
        primaryModel: 'gemini-3.5-flash',
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
        config: {
          responseMimeType: 'application/json',
          temperature: 0.2,
        },
      });

      if (!response.text) {
        throw new Error('Empty response from model');
      }

      res.json(JSON.parse(response.text));
    } catch (error: any) {
      console.error('Extraction error:', error);
      const status = error?.status || 500;
      const message = error?.message || error?.toString() || 'Failed to extract concepts';

      if (status === 429 || message.includes('429') || message.includes('Quota exceeded')) {
        res.status(429).json({ error: 'The AI model rate limit was exceeded. Please wait a moment and try again.' });
      } else if (status === 503 || message.includes('503') || message.includes('UNAVAILABLE')) {
        res.status(503).json({ error: 'The AI service is temporarily experiencing high demand. Please try again in a few seconds.' });
      } else {
        res.status(500).json({ error: `Failed to extract concepts: ${message}` });
      }
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on port ${PORT}`);
  });
}

startServer();
