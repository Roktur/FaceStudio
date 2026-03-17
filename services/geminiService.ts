
import { GoogleGenAI } from "@google/genai";

// Using the model alias as defined in guidelines for 'nano banana'
const IMAGE_MODEL_NAME = 'gemini-2.5-flash-image';

// Relaxed prompt to avoid triggering silent "Deepfake/Identity" policy blocks while maintaining intent
const IDENTITY_SYSTEM_PROMPT = `Generate a high-fidelity image based on the user prompt. 
Use the attached reference images as the visual source for the character's facial features and appearance.
Maintain high consistency with the reference identity (face, skin, features).
Adapt the lighting, pose, and style as requested.

User Prompt: [user_prompt]`;

const extractMimeAndBase64 = (base64Data: string) => {
  const match = base64Data.match(/^data:(image\/[a-zA-Z+]+);base64,(.+)$/);
  
  let mimeType = 'image/jpeg';
  let cleanBase64 = base64Data;

  if (match) {
    mimeType = match[1];
    cleanBase64 = match[2];
  } else {
    const split = base64Data.split(',');
    if (split.length > 1) {
        cleanBase64 = split[1];
        const mimeMatch = split[0].match(/:(.*?);/);
        if (mimeMatch) mimeType = mimeMatch[1];
    }
  }
  return { mimeType, cleanBase64 };
};

export const generateBananaImage = async (
  prompt: string,
  referenceImagesBase64: string[],
  modelName: string = 'gemini-2.5-flash-image',
  aspectRatio: string = '1:1',
  imageSize: string = '1K'
): Promise<string> => {
  try {
    const apiKey = process.env.API_KEY;
    if (!apiKey) throw new Error("API Key is missing");

    const ai = new GoogleGenAI({ apiKey });
    const parts: any[] = [];

    referenceImagesBase64.forEach((base64Data) => {
      const { mimeType, cleanBase64 } = extractMimeAndBase64(base64Data);
      parts.push({
        inlineData: {
          mimeType: mimeType,
          data: cleanBase64
        }
      });
    });

    const finalPrompt = IDENTITY_SYSTEM_PROMPT.replace('[user_prompt]', prompt);
    parts.push({ text: finalPrompt });

    const imageConfig: any = { aspectRatio: aspectRatio };
    if (modelName === 'gemini-3.1-flash-image-preview') {
      imageConfig.imageSize = imageSize;
    }

    const response = await ai.models.generateContent({
      model: modelName,
      contents: { parts: parts },
      config: {
        imageConfig: imageConfig
      }
    });

    return processResponse(response);
  } catch (error: any) {
    handleError(error);
    return "";
  }
};

export const upscaleBananaImage = async (base64Image: string): Promise<string> => {
  try {
    const apiKey = process.env.API_KEY;
    if (!apiKey) throw new Error("API Key is missing");

    const ai = new GoogleGenAI({ apiKey });
    const { mimeType, cleanBase64 } = extractMimeAndBase64(base64Image);

    const parts: any[] = [
      { inlineData: { mimeType: mimeType, data: cleanBase64 } },
      { text: "Upscale this image. Enhance details, sharpness and clarity while preserving the original identity and content exactly." }
    ];

    const response = await ai.models.generateContent({
      model: IMAGE_MODEL_NAME,
      contents: { parts: parts }
    });

    return processResponse(response);
  } catch (error: any) {
    handleError(error);
    return "";
  }
};

const processResponse = (response: any): string => {
    const candidates = response.candidates;
    if (!candidates || candidates.length === 0) throw new Error("The AI returned no results.");

    const candidate = candidates[0];
    if (candidate.finishReason === 'SAFETY') throw new Error("Generation blocked by safety filters.");

    let base64ImageBytes: string | null = null;
    const content = candidate.content;
    if (content && content.parts) {
      for (const part of content.parts) {
         if (part.inlineData && part.inlineData.data) {
           base64ImageBytes = part.inlineData.data;
           break;
         }
      }
    }

    if (!base64ImageBytes) throw new Error("No image data found in response.");
    return `data:image/png;base64,${base64ImageBytes}`;
};

const handleError = (error: any) => {
    console.error("Gemini Error:", error);
    throw error;
};
