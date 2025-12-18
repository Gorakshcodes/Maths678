
import { GoogleGenAI, Type, HarmCategory, HarmBlockThreshold } from "@google/genai";
import type { QuestionData } from '../types';
import { SKILL_LEVELS } from '../constants';

const apiKey = process.env.API_KEY || "";
const ai = new GoogleGenAI({ apiKey: apiKey });

// --- SECURITY & SAFETY CONFIGURATION ---

const safetySettings = [
  {
    category: HarmCategory.HARM_CATEGORY_HARASSMENT,
    threshold: HarmBlockThreshold.BLOCK_LOW_AND_ABOVE,
  },
  {
    category: HarmCategory.HARM_CATEGORY_HATE_SPEECH,
    threshold: HarmBlockThreshold.BLOCK_LOW_AND_ABOVE,
  },
  {
    category: HarmCategory.HARM_CATEGORY_SEXUALLY_EXPLICIT,
    threshold: HarmBlockThreshold.BLOCK_LOW_AND_ABOVE,
  },
  {
    category: HarmCategory.HARM_CATEGORY_DANGEROUS_CONTENT,
    threshold: HarmBlockThreshold.BLOCK_LOW_AND_ABOVE,
  },
];

const sanitizeInput = (input: string, maxLength: number = 2000): string => {
    if (!input) return "";
    return input.replace(/[<>]/g, "").trim().substring(0, maxLength);
};

// Schema for standard generation
const baseQuestionSchema = {
  type: Type.OBJECT,
  properties: {
    question: { type: Type.STRING, description: "The full math problem statement." },
    answer: { type: Type.STRING, description: "The correct option letter (A-D) or numerical answer." },
    solution: { type: Type.STRING, description: "Step-by-step simple explanation with pointers." },
    options: { 
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: "Options A, B, C, D (e.g., 'A. 42')"
    }
  },
  required: ["question", "answer", "solution"]
};

export const generateMathQuiz = async (grade: number, lesson: string, difficulty: string, questionType: string, studyMaterial: string = ""): Promise<QuestionData[]> => {
  const safeLesson = sanitizeInput(lesson, 150);
  const safeDifficulty = sanitizeInput(difficulty, 50);
  const safeMaterial = sanitizeInput(studyMaterial, 5000);
  
  const isMultipleChoice = questionType === 'Multiple Choice';
  const isElonMuskLevel = safeDifficulty === "Elon Musk Level (First Principles)";

  let prompt = "";
  
  if (isElonMuskLevel) {
    prompt = `
      Act as a visionary engineer and polymath (Elon Musk style).
      Create **TEN (10) First Principles Math Problems** for a Grade ${grade} student.
      
      **Topic Focus:** ${safeLesson}
      ${safeMaterial ? `**Reference Content:** Use this material as a primary source for context: "${safeMaterial}"` : ""}
      
      **Methodology:**
      1. **Real-World Context:** Connected to rockets, Tesla, SpaceX, Mars, or engineering.
      2. **First Principles Thinking:** Require breaking down problems to basic truths.
      
      **Strict Formatting for 'solution':**
      - Numbered steps (1., 2., 3.) separated by newlines.
      
      Output Format: JSON array of objects.
    `;
  } else {
    prompt = `
      Act as an expert mathematics teacher. Generate **10 unique problems** for **Grade ${grade}**.
      Topic: ${safeLesson}
      Difficulty: ${safeDifficulty}
      ${safeMaterial ? `Context Content: Generate problems based on this material: "${safeMaterial}"` : ""}

      Instructions:
      1. Ensure no two questions are identical.
      2. Provide solutions as numbered steps.
      ${isMultipleChoice ? `3. Include 4 options (A-D).` : ""}
      
      Output Format: JSON array.
    `;
  }
  
  const schema = {
      type: Type.ARRAY,
      items: { ...baseQuestionSchema },
  };

  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: schema,
        safetySettings: safetySettings,
      },
    });

    return JSON.parse(response.text);
  } catch (error) {
    console.error("Gemini API Error", error);
    throw new Error("Could not generate quiz.");
  }
};

export const generateSkillBatch = async (
    grade: number, 
    lesson: string, 
    skillLevel: number, 
    weakAreas: string[] = [],
    studyMaterial: string = ""
): Promise<QuestionData[]> => {
    
    const safeLesson = sanitizeInput(lesson, 150);
    const safeWeakAreas = weakAreas.slice(0, 5).map(area => sanitizeInput(area, 500));
    const safeMaterial = sanitizeInput(studyMaterial, 5000);
    const isRetry = safeWeakAreas.length > 0;

    const prompt = `
      Act as a personalized math tutor for Grade ${grade}.
      Skill Level: ${skillLevel}/5 - ${SKILL_LEVELS[skillLevel as keyof typeof SKILL_LEVELS]}
      Topic: ${safeLesson}
      ${safeMaterial ? `Reference Material: Use this to influence question context: "${safeMaterial}"` : ""}

      ${isRetry ? `
      **ADAPTIVE REMEDIATION MODE:**
      The student failed previously. Mistakes:
      ${safeWeakAreas.map(area => `- ${area}`).join('\n')}
      
      **Instruction:**
      Target the identified weak areas. Rephrase problems, change numbers, use different scenarios (e.g., if it was apples, now use robots). DO NOT repeat the original question text.
      ` : `
      Generate 10 unique questions for this skill level.
      `}

      Format: JSON Array of 10 objects. Each with: "question", "answer", "solution", "options".
      Options must be labels "A. ", "B. ", "C. ", "D. ".
      Answer must be the letter (e.g., "A").
      Solution must be a numbered list with newlines.
    `;

    try {
        const response = await ai.models.generateContent({
            model: "gemini-3-flash-preview",
            contents: prompt,
            config: {
                responseMimeType: "application/json",
                responseSchema: { 
                    type: Type.ARRAY,
                    items: { ...baseQuestionSchema, required: ["question", "answer", "solution", "options"] }
                },
                safetySettings: safetySettings
            }
        });

        return JSON.parse(response.text);
    } catch (error) {
        console.error("Skill Batch Error", error);
        throw new Error("Failed to generate skill questions.");
    }
}
