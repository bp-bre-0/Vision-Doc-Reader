import { GoogleGenAI } from "@google/genai";

const apiKey = process.env.GEMINI_API_KEY;

export async function analyzeFile(fileData: string, mimeType: string, prompt: string = "Descreva o conteúdo deste arquivo em detalhes. Se for um documento, extraia as informações principais.") {
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY is not set");
  }

  const ai = new GoogleGenAI({ apiKey });
  const model = ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: [
      {
        parts: [
          {
            inlineData: {
              data: fileData.split(",")[1], // Remove the data:mime/type;base64, prefix
              mimeType: mimeType,
            },
          },
          { text: prompt },
        ],
      },
    ],
  });

  const response = await model;
  return response.text;
}
