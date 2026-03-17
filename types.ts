
export interface GeneratedImage {
  id: string;
  url: string; // This will hold the Base64 data string
  prompt: string;
  timestamp: number;
  aspectRatio?: string;
}

export interface ReferenceImage {
  id: string;
  data: string; // Base64
}

export interface Preset {
  id: string;
  data: string; // Base64
  timestamp: number;
}

export interface GenerationState {
  isLoading: boolean;
  error: string | null;
}
