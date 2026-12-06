export interface DistrictCoord {
  id: string;
  nameEn: string;
  nameMr: string;
  lat: number;
  lon: number;
  regionEn: string;
  regionMr: string;
}

export const MAHARASHTRA_DISTRICTS: DistrictCoord[] = [
  { id: 'pune', nameEn: 'Pune', nameMr: 'पुणे', lat: 18.5204, lon: 73.8567, regionEn: 'Western Maharashtra', regionMr: 'पश्चिम महाराष्ट्र' },
  { id: 'nashik', nameEn: 'Nashik', nameMr: 'नाशिक', lat: 19.9975, lon: 73.7898, regionEn: 'North Maharashtra', regionMr: 'उत्तर महाराष्ट्र' },
  { id: 'nagpur', nameEn: 'Nagpur', nameMr: 'नागपूर', lat: 21.1458, lon: 79.0882, regionEn: 'Vidarbha', regionMr: 'विदर्भ' },
  { id: 'satara', nameEn: 'Satara', nameMr: 'सातारा', lat: 17.6805, lon: 74.0183, regionEn: 'Western Maharashtra', regionMr: 'पश्चिम महाराष्ट्र' },
  { id: 'kolhapur', nameEn: 'Kolhapur', nameMr: 'कोल्हापूर', lat: 16.7050, lon: 74.2433, regionEn: 'Western Maharashtra', regionMr: 'पश्चिम महाराष्ट्र' },
  { id: 'ahilyanagar', nameEn: 'Ahilyanagar (Ahmednagar)', nameMr: 'अहिल्यानगर', lat: 19.0948, lon: 74.7480, regionEn: 'Western Maharashtra', regionMr: 'पश्चिम महाराष्ट्र' },
  { id: 'solapur', nameEn: 'Solapur', nameMr: 'सोलापूर', lat: 17.6599, lon: 75.9064, regionEn: 'Western Maharashtra', regionMr: 'पश्चिम महाराष्ट्र' },
  { id: 'sambhajinagar', nameEn: 'Chh. Sambhajinagar', nameMr: 'छत्रपती संभाजीनगर', lat: 19.8762, lon: 75.3433, regionEn: 'Marathwada', regionMr: 'मराठवाडा' },
  { id: 'amravati', nameEn: 'Amravati', nameMr: 'अमरावती', lat: 20.9320, lon: 77.7523, regionEn: 'Vidarbha', regionMr: 'विदर्भ' },
  { id: 'jalgaon', nameEn: 'Jalgaon', nameMr: 'जळगाव', lat: 21.0077, lon: 75.5626, regionEn: 'North Maharashtra', regionMr: 'उत्तर महाराष्ट्र' },
  { id: 'sangli', nameEn: 'Sangli', nameMr: 'सांगली', lat: 16.8524, lon: 74.5815, regionEn: 'Western Maharashtra', regionMr: 'पश्चिम महाराष्ट्र' },
  { id: 'latur', nameEn: 'Latur', nameMr: 'लातूर', lat: 18.4088, lon: 76.5604, regionEn: 'Marathwada', regionMr: 'मराठवाडा' },
  { id: 'yavatmal', nameEn: 'Yavatmal', nameMr: 'यवतमाळ', lat: 20.3899, lon: 78.1307, regionEn: 'Vidarbha', regionMr: 'विदर्भ' },
  { id: 'ratnagiri', nameEn: 'Ratnagiri', nameMr: 'रत्नागिरी', lat: 16.9902, lon: 73.3120, regionEn: 'Konkan', regionMr: 'कोकण' },
];

export interface CropOption {
  id: string;
  nameEn: string;
  nameMr: string;
}

export const MAHARASHTRA_CROPS: CropOption[] = [
  { id: 'soybean', nameEn: 'Soybean', nameMr: 'सोयाबीन' },
  { id: 'cotton', nameEn: 'Cotton', nameMr: 'कापूस' },
  { id: 'sugarcane', nameEn: 'Sugarcane', nameMr: 'ऊस' },
  { id: 'onion', nameEn: 'Onion', nameMr: 'कांदा' },
  { id: 'rice', nameEn: 'Rice (Paddy)', nameMr: 'भात' },
  { id: 'wheat', nameEn: 'Wheat', nameMr: 'गहू' },
  { id: 'jowar', nameEn: 'Jowar (Sorghum)', nameMr: 'ज्वारी' },
  { id: 'bajra', nameEn: 'Bajra (Pearl Millet)', nameMr: 'बाजरी' },
  { id: 'tomato', nameEn: 'Tomato', nameMr: 'टोमॅटो' },
  { id: 'grapes', nameEn: 'Grapes', nameMr: 'द्राक्षे' },
  { id: 'pomegranate', nameEn: 'Pomegranate', nameMr: 'डाळिंब' },
  { id: 'maize', nameEn: 'Maize', nameMr: 'मका' },
  { id: 'tur', nameEn: 'Tur (Pigeon Pea)', nameMr: 'तूर' },
  { id: 'banana', nameEn: 'Banana', nameMr: 'केळी' },
];

export const SOIL_TYPES: CropOption[] = [
  { id: 'black_cotton', nameEn: 'Black Cotton Soil (Regur)', nameMr: 'काळी कसदार जमीन (रेगूर)' },
  { id: 'red_loam', nameEn: 'Red Loamy Soil', nameMr: 'तांबडी मध्यम जमीन' },
  { id: 'alluvial', nameEn: 'Alluvial Soil', nameMr: 'गाळाची सुपीक जमीन' },
  { id: 'laterite', nameEn: 'Laterite Soil', nameMr: 'जांभी जमीन (कोकण)' },
  { id: 'sandy_loam', nameEn: 'Sandy Loam Soil', nameMr: 'वालुकामय हलकी जमीन' },
];

export const GROWTH_STAGES: CropOption[] = [
  { id: 'basal', nameEn: 'Sowing / Basal Stage', nameMr: 'पेरणी / लागवड अवस्था' },
  { id: 'vegetative', nameEn: 'Vegetative Growth', nameMr: 'शाकीय वाढ अवस्था' },
  { id: 'flowering', nameEn: 'Flowering / Bud Initiation', nameMr: 'फुलोरा अवस्था' },
  { id: 'fruiting', nameEn: 'Grain Filling / Fruiting', nameMr: 'दाणे भरणे / फळधारणा अवस्था' },
];
