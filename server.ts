import 'dotenv/config';
import express, { Request, Response } from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import {
  detectCropDisease,
  generateFertilizerRecommendation,
} from './server/gemini.ts';
import { fetchAgriculturalWeather } from './server/weather.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer() {
  const app = express();
  const PORT = Number(process.env.PORT) || 3000;

  app.use(express.json({ limit: '8mb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ status: 'ok', timestamp: new Date().toISOString() });
  });

  app.get('/api/weather', async (req: Request, res: Response) => {
    try {
      const districtId =
        typeof req.query.district === 'string' ? req.query.district.trim() : undefined;
      const query =
        typeof req.query.q === 'string' ? req.query.q.trim() : undefined;

      const weather = await fetchAgriculturalWeather({ districtId, query });
      res.json(weather);
    } catch (error: unknown) {
      const message =
        error instanceof Error ? error.message : 'Unable to fetch weather forecast.';
      console.error('Weather API error:', error);
      res.status(400).json({ error: message });
    }
  });

  app.post('/api/agriculture/fertilizer', async (req: Request, res: Response) => {
    try {
      const body = req.body ?? {};
      const crop = typeof body.crop === 'string' ? body.crop.trim().slice(0, 80) : '';
      const district =
        typeof body.district === 'string' ? body.district.trim().slice(0, 80) : '';
      const soilType =
        typeof body.soilType === 'string' ? body.soilType.trim().slice(0, 80) : '';
      const growthStage =
        typeof body.growthStage === 'string' ? body.growthStage.trim().slice(0, 80) : '';
      const language = body.language === 'mr' ? 'mr' : 'en';

      const nitrogen = Number(body.nitrogen);
      const phosphorus = Number(body.phosphorus);
      const potassium = Number(body.potassium);
      const soilPh = Number(body.soilPh);
      const moisture = Number(body.moisture);
      const areaAcres = Number(body.areaAcres);

      if (!crop || !district || !soilType || !growthStage) {
        return res.status(400).json({
          error: 'Crop, district, soil type, and growth stage are required.',
        });
      }

      if (
        !Number.isFinite(nitrogen) ||
        nitrogen < 0 ||
        nitrogen > 1000 ||
        !Number.isFinite(phosphorus) ||
        phosphorus < 0 ||
        phosphorus > 1000 ||
        !Number.isFinite(potassium) ||
        potassium < 0 ||
        potassium > 1000 ||
        !Number.isFinite(soilPh) ||
        soilPh < 0 ||
        soilPh > 14 ||
        !Number.isFinite(moisture) ||
        moisture < 0 ||
        moisture > 100 ||
        !Number.isFinite(areaAcres) ||
        areaAcres < 0.1 ||
        areaAcres > 10000
      ) {
        return res.status(400).json({
          error: 'Soil NPK, pH, moisture, or area values are out of valid bounds.',
        });
      }

      const result = await generateFertilizerRecommendation({
        crop,
        district,
        soilType,
        growthStage,
        nitrogen,
        phosphorus,
        potassium,
        soilPh,
        moisture,
        areaAcres,
        language,
      });

      return res.json(result);
    } catch (error: unknown) {
      const message =
        error instanceof Error
          ? error.message
          : 'Failed to generate fertilizer recommendation.';
      console.error('Fertilizer recommendation error:', error);
      return res.status(500).json({ error: message });
    }
  });

  app.post('/api/agriculture/disease', async (req: Request, res: Response) => {
    try {
      const body = req.body ?? {};
      const crop = typeof body.crop === 'string' ? body.crop.trim().slice(0, 80) : '';
      const district =
        typeof body.district === 'string' ? body.district.trim().slice(0, 80) : '';
      const symptomsNotes =
        typeof body.symptomsNotes === 'string'
          ? body.symptomsNotes.trim().slice(0, 500)
          : '';
      const language = body.language === 'mr' ? 'mr' : 'en';
      const mimeType = body.mimeType;
      const imageBase64 = typeof body.imageBase64 === 'string' ? body.imageBase64.trim() : '';

      if (!crop || !district) {
        return res.status(400).json({ error: 'Crop and district are required.' });
      }

      if (
        mimeType !== 'image/jpeg' &&
        mimeType !== 'image/png' &&
        mimeType !== 'image/webp'
      ) {
        return res
          .status(400)
          .json({ error: 'Image format must be JPEG, PNG, or WebP.' });
      }

      if (!imageBase64 || imageBase64.length > 7_000_000) {
        return res
          .status(400)
          .json({ error: 'Valid leaf image data (under 5MB) is required.' });
      }

      const result = await detectCropDisease({
        imageBase64,
        mimeType,
        crop,
        district,
        symptomsNotes,
        language,
      });

      return res.json(result);
    } catch (error: unknown) {
      const message =
        error instanceof Error ? error.message : 'Failed to analyze crop image.';
      console.error('Crop disease detection error:', error);
      return res.status(500).json({ error: message });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('/{*splat}', (_req: Request, res: Response) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`KrishiDrishti server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
