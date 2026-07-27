import express from 'express';
import path from 'path';
import dotenv from 'dotenv';
import { GoogleGenAI, Type } from '@google/genai';
import { createServer as createViteServer } from 'vite';

dotenv.config();

function getGenAI() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    console.warn('GEMINI_API_KEY is not set in environment variables.');
  }
  return new GoogleGenAI({
    apiKey: apiKey || '',
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json({ limit: '10mb' }));

  // Health check endpoint
  app.get('/api/health', (req, res) => {
    res.json({ status: 'ok', timestamp: new Date().toISOString() });
  });

  // AI Endpoint 1: Parse natural text or receipt image for expenses
  app.post('/api/ai/parse-expenses', async (req, res) => {
    try {
      const { textInput, base64Image, mimeType } = req.body;
      if (!textInput && !base64Image) {
        return res.status(400).json({ error: 'Text input or image required' });
      }

      const ai = getGenAI();
      const todayStr = new Date().toISOString().substring(0, 10);

      const promptText = `Act as an expert expense parser for a Bangladeshi expense tracker app.
Extract all expense line items mentioned in the text or receipt photo provided.
Today's date is: ${todayStr}.

For each expense item, determine:
- amount: (number in BDT)
- category: must be EXACTLY one of: "food", "transport", "bills", "shopping", "health", "entertainment", "education", "other"
- note: short description in Bengali (e.g. 'বাজার', 'রিকশা ভাড়া', 'ফার্মাসি')
- payment: EXACTLY one of: "ক্যাশ", "বিকাশ/নগদ", "কার্ড/ব্যাংক"
- date: YYYY-MM-DD string (if date not mentioned, use today's date ${todayStr})`;

      const parts: any[] = [{ text: promptText }];
      if (textInput) {
        parts.push({ text: `User natural text input: "${textInput}"` });
      }
      if (base64Image) {
        parts.push({
          inlineData: {
            mimeType: mimeType || 'image/png',
            data: base64Image,
          },
        });
      }

      const response = await ai.models.generateContent({
        model: 'gemini-3.6-flash',
        contents: { parts },
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                amount: { type: Type.NUMBER },
                category: { type: Type.STRING },
                note: { type: Type.STRING },
                payment: { type: Type.STRING },
                date: { type: Type.STRING },
              },
              required: ['amount', 'category', 'note', 'payment', 'date'],
            },
          },
        },
      });

      const resultText = response.text || '[]';
      const parsedItems = JSON.parse(resultText);

      res.json({ success: true, items: parsedItems });
    } catch (err: any) {
      console.error('API Error in /api/ai/parse-expenses:', err);
      res.status(500).json({ error: err.message || 'Error processing request' });
    }
  });

  // AI Endpoint 2: Financial Advisor Audit Report
  app.post('/api/ai/advisor', async (req, res) => {
    try {
      const { currentMonth, budget, totalSpent, categoryBreakdown } = req.body;

      const ai = getGenAI();

      const systemPrompt = `You are a warm, supportive, expert personal finance advisor for a Bangladeshi user. Provide clear, well-structured Bengali markdown responses. Highlight specific actionable advice in bullet points.`;

      const userPrompt = `এখানে আমার চলতি মাসের (${currentMonth}) বাজেটের তথ্য এবং ক্যাটাগরি অনুযায়ী খরচের বিবরণ রয়েছে:
- নির্ধারিত বাজেট: ৳${budget}
- মোট খরচ করা হয়েছে: ৳${totalSpent}
- অবশিষ্ট আছে: ৳${budget - totalSpent}
- ক্যাটাগরিভিত্তিক খরচ breakdown: ${JSON.stringify(categoryBreakdown)}

অনুগ্রহ করে আমাকে খুব সুন্দরভাবে বাংলায় একটি ৩-টি অংশে বিভক্ত পরামর্শ দিন:
১. **বাজেট ডায়াগনোসিস (Budget Overview)**: আমি বাজেটের তুলনায় কেমন খরচ করছি?
২. **অতিরিক্ত খরচের এরিয়া (Caution Areas)**: কোন ক্যাটাগরিতে সবচেয়ে বেশি খরচ হচ্ছে এবং সতর্কতা।
৩. **৩টি বাস্তবসম্মত সেভিংস টিপস (Actionable Saving Tips)**: টাকা বাঁচানোর জন্য ৩টি দরকারি আইডিয়া।`;

      const response = await ai.models.generateContent({
        model: 'gemini-3.6-flash',
        contents: userPrompt,
        config: {
          systemInstruction: systemPrompt,
        },
      });

      res.json({ success: true, advice: response.text });
    } catch (err: any) {
      console.error('API Error in /api/ai/advisor:', err);
      res.status(500).json({ error: err.message || 'Error generating advice' });
    }
  });

  // AI Endpoint 3: Custom Financial Question Q&A
  app.post('/api/ai/custom-question', async (req, res) => {
    try {
      const { question, currentMonth, budget, totalSpent } = req.body;
      if (!question) {
        return res.status(400).json({ error: 'Question is required' });
      }

      const ai = getGenAI();

      const promptText = `User Question: "${question}"
User's Financial Context for ${currentMonth}:
- Total Budget: ৳${budget}
- Spent so far: ৳${totalSpent}

Answer the user concisely in fluent Bengali with a warm financial expert tone. Use markdown bolding and bullet points if helpful.`;

      const response = await ai.models.generateContent({
        model: 'gemini-3.6-flash',
        contents: promptText,
      });

      res.json({ success: true, answer: response.text });
    } catch (err: any) {
      console.error('API Error in /api/ai/custom-question:', err);
      res.status(500).json({ error: err.message || 'Error processing question' });
    }
  });

  // Vite middleware in dev or static files in production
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
    console.log(`Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
