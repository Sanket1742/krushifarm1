export type AppLanguage = 'en' | 'mr';

export type NavSection =
  | 'overview'
  | 'fertilizer'
  | 'disease'
  | 'weather'
  | 'history'
  | 'admin';

export interface UserProfile {
  uid: string;
  email: string;
  displayName: string;
  district: string;
  taluka?: string;
  farmAreaAcres: number;
  primaryCrop: string;
  soilType: string;
  preferredLanguage: AppLanguage;
  role: 'farmer' | 'admin';
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface PredictionRecord {
  id: string;
  userId: string;
  farmerName: string;
  district: string;
  type: 'fertilizer' | 'disease';
  crop: string;
  language: AppLanguage;
  title: string;
  summary: string;
  severityOrStatus: string;
  nitrogen?: number;
  phosphorus?: number;
  potassium?: number;
  soilPh?: number;
  areaAcres?: number;
  dosageSummary?: string;
  organicAdvice?: string;
  actionSteps?: string[];
  status: 'active' | 'archived';
  createdAt?: { seconds: number; nanoseconds: number } | Date | null;
}

export interface FertilizerRecommendationResponse {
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

export interface DiseaseDetectionResponse {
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

export interface WeatherForecastData {
  location: {
    name: string;
    lat: number;
    lon: number;
  };
  current: {
    temperatureC: number;
    apparentTempC: number;
    humidityPercent: number;
    precipitationMm: number;
    windSpeedKmh: number;
    pressureHpa: number;
    weatherCode: number;
    soilTempC: number | null;
    soilMoisture: number | null;
  };
  advisory: {
    sprayWindow: 'favorable' | 'caution' | 'avoid';
    irrigationNeed: 'low' | 'moderate' | 'high';
    heatStressRisk: boolean;
  };
  daily: {
    date: string;
    weatherCode: number;
    tempMaxC: number;
    tempMinC: number;
    precipMm: number;
    precipProbPercent: number;
    windMaxKmh: number;
    evapotranspirationMm: number;
    uvMax: number;
  }[];
}
