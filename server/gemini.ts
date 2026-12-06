import { GoogleGenAI, Type } from '@google/genai';

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    throw new Error('GEMINI_API_KEY is not configured in server secrets.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

export interface FertilizerInput {
  crop: string;
  district: string;
  soilType: string;
  growthStage: string;
  nitrogen: number;
  phosphorus: number;
  potassium: number;
  soilPh: number;
  moisture: number;
  areaAcres: number;
  language: 'en' | 'mr';
}

export interface FertilizerRecommendationResult {
  title: string;
  nutrientBalanceStatus: string;
  summary: string;
  npkTargetKgPerHectare: {
    nitrogen: number;
    phosphorus: number;
    potassium: number;
  };
  commercialFertilizers: {
    name: string;
    totalKgForFarm: number;
    timing: string;
    notes: string;
  }[];
  soilCorrectionAdvice: string;
  micronutrients: string[];
  organicAlternatives: string;
  actionSteps: string[];
}

export async function generateFertilizerRecommendation(
  input: FertilizerInput
): Promise<FertilizerRecommendationResult> {
  const ai = getGeminiClient();
  const isMarathi = input.language === 'mr';
  const langInstruction = isMarathi
    ? 'Write EVERY text field (title, nutrientBalanceStatus, summary, fertilizer names/timing/notes, soilCorrectionAdvice, micronutrients, organicAlternatives, actionSteps) in clear, natural, farmer-friendly Marathi (मराठी देवनागरी लिपी).'
    : 'Write all text fields in clear, practical, farmer-friendly English.';

  const prompt = `
You are an expert Indian agricultural scientist specializing in Maharashtra precision agronomy (MPKV Rahuri / ICAR guidelines).
Analyze the following soil test and farm parameters and provide a precise, actionable fertilizer recommendation scaled accurately for ${input.areaAcres} acres (${(input.areaAcres * 0.4047).toFixed(2)} hectares):

- Crop: ${input.crop}
- District: ${input.district}, Maharashtra
- Soil Type: ${input.soilType}
- Growth Stage: ${input.growthStage}
- Current Soil Nitrogen (N): ${input.nitrogen} kg/ha
- Current Soil Phosphorus (P): ${input.phosphorus} kg/ha
- Current Soil Potassium (K): ${input.potassium} kg/ha
- Soil pH: ${input.soilPh}
- Soil Moisture: ${input.moisture}%
- Farm Area: ${input.areaAcres} acres

${langInstruction}
Ensure totalKgForFarm values are realistic for ${input.areaAcres} acres and account for existing soil NPK levels and growth stage. Keep summary under 1200 characters and actionSteps to 4-6 concise steps.
`;

  const response = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: prompt,
    config: {
      systemInstruction:
        'You are a precision agronomy decision support engine. Return strictly valid JSON matching the requested schema.',
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          title: { type: Type.STRING, description: 'Concise title of the fertilizer plan' },
          nutrientBalanceStatus: {
            type: Type.STRING,
            description: 'Short nutrient status label such as Optimal, Moderate Deficit, or Critical Deficit (in target language)',
          },
          summary: { type: Type.STRING, description: 'Agronomic interpretation of soil test and crop demand' },
          npkTargetKgPerHectare: {
            type: Type.OBJECT,
            properties: {
              nitrogen: { type: Type.NUMBER },
              phosphorus: { type: Type.NUMBER },
              potassium: { type: Type.NUMBER },
            },
            required: ['nitrogen', 'phosphorus', 'potassium'],
          },
          commercialFertilizers: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                name: { type: Type.STRING },
                totalKgForFarm: { type: Type.NUMBER },
                timing: { type: Type.STRING },
                notes: { type: Type.STRING },
              },
              required: ['name', 'totalKgForFarm', 'timing', 'notes'],
            },
          },
          soilCorrectionAdvice: { type: Type.STRING },
          micronutrients: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
          },
          organicAlternatives: { type: Type.STRING },
          actionSteps: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
          },
        },
        required: [
          'title',
          'nutrientBalanceStatus',
          'summary',
          'npkTargetKgPerHectare',
          'commercialFertilizers',
          'soilCorrectionAdvice',
          'micronutrients',
          'organicAlternatives',
          'actionSteps',
        ],
      },
    },
  });

  const text = (response.text ?? '').trim();
  if (!text) {
    throw new Error('Empty response from Gemini model.');
  }
  return JSON.parse(text) as FertilizerRecommendationResult;
}

export interface DiseaseInput {
  imageBase64: string;
  mimeType: 'image/jpeg' | 'image/png' | 'image/webp';
  crop: string;
  district: string;
  symptomsNotes: string;
  language: 'en' | 'mr';
}

export interface DiseaseDetectionResult {
  isPlantLeaf: boolean;
  diseaseName: string;
  causalAgent: string;
  severity: 'Healthy' | 'Low' | 'Moderate' | 'High' | 'Critical';
  confidencePercent: number;
  summary: string;
  observedSymptoms: string[];
  chemicalTreatment: string;
  organicRemedy: string;
  preventiveSteps: string[];
}

export async function detectCropDisease(
  input: DiseaseInput
): Promise<DiseaseDetectionResult> {
  const ai = getGeminiClient();
  const isMarathi = input.language === 'mr';
  const langInstruction = isMarathi
    ? 'Write diseaseName, causalAgent, summary, observedSymptoms, chemicalTreatment, organicRemedy, and preventiveSteps in clear, practical Marathi (मराठी देवनागरी लिपी). Keep the severity field strictly as one of the exact English enum strings: Healthy, Low, Moderate, High, Critical.'
    : 'Write all descriptive fields in clear, practical English. Keep severity strictly as one of: Healthy, Low, Moderate, High, Critical.';

  const imagePart = {
    inlineData: {
      mimeType: input.mimeType,
      data: input.imageBase64,
    },
  };

  const textPart = {
    text: `
Inspect this plant/crop leaf image carefully as an agricultural plant pathologist.
Reported crop: ${input.crop}
District: ${input.district}, Maharashtra
Farmer notes: ${input.symptomsNotes || 'None provided'}

Identify if the image shows a plant/crop leaf or stem. If it does, diagnose any visible fungal, bacterial, viral, pest damage, or nutrient deficiency (or confirm if Healthy). Provide exact chemical spray active ingredients with dosage per liter of water, plus organic bio-control options and preventive measures.
${langInstruction}
Keep summary under 1200 characters and preventiveSteps to 4-6 concise steps.
`,
  };

  const response = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: { parts: [imagePart, textPart] },
    config: {
      systemInstruction:
        'You are an expert crop plant pathologist for Indian agriculture. Return strictly valid JSON matching the requested schema.',
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          isPlantLeaf: { type: Type.BOOLEAN },
          diseaseName: { type: Type.STRING },
          causalAgent: { type: Type.STRING },
          severity: {
            type: Type.STRING,
            enum: ['Healthy', 'Low', 'Moderate', 'High', 'Critical'],
          },
          confidencePercent: { type: Type.NUMBER },
          summary: { type: Type.STRING },
          observedSymptoms: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
          },
          chemicalTreatment: { type: Type.STRING },
          organicRemedy: { type: Type.STRING },
          preventiveSteps: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
          },
        },
        required: [
          'isPlantLeaf',
          'diseaseName',
          'causalAgent',
          'severity',
          'confidencePercent',
          'summary',
          'observedSymptoms',
          'chemicalTreatment',
          'organicRemedy',
          'preventiveSteps',
        ],
      },
    },
  });

  const text = (response.text ?? '').trim();
  if (!text) {
    throw new Error('Empty response from Gemini vision model.');
  }
  return JSON.parse(text) as DiseaseDetectionResult;
}
