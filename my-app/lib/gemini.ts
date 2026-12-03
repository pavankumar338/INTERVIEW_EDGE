import { GoogleGenerativeAI, GenerationConfig } from "@google/generative-ai";
import { generateText, generateObject } from "ai";
import { createGoogleGenerativeAI } from "@ai-sdk/google";

/**
 * Prioritized Gemini models ordered by speed, reliability, and current availability.
 * Automatically falls back if a model encounters 503 (high demand), 429 (rate limit), or 404.
 */
export const GEMINI_FALLBACK_MODELS = [
  "gemini-3.5-flash-lite",
  "gemini-flash-lite-latest",
  "gemini-3-flash-preview",
  "gemini-3.1-flash-lite",
  "gemini-3.5-flash",
  "gemini-flash-latest",
] as const;

function isFallbackEligibleError(error: any): boolean {
  const status = error?.status || error?.statusCode || error?.cause?.status;
  if (status === 503 || status === 429 || status === 404 || status === 500 || status === 502 || status === 504) {
    return true;
  }

  const msg = String(error?.message || error || "").toLowerCase();
  return (
    msg.includes("503") ||
    msg.includes("429") ||
    msg.includes("404") ||
    msg.includes("high demand") ||
    msg.includes("service unavailable") ||
    msg.includes("no longer available") ||
    msg.includes("not found") ||
    msg.includes("resource_exhausted") ||
    msg.includes("rate limit") ||
    msg.includes("overloaded") ||
    msg.includes("timeout") ||
    msg.includes("aborted")
  );
}

async function withTimeout<T>(promise: Promise<T>, ms: number, label: string): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      promise,
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => reject(new Error(`${label} timed out after ${ms}ms`)), ms);
      }),
    ]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

/**
 * Calls @google/generative-ai generateContent with automatic model fallback and retry on 503/429/404.
 */
export async function generateContentWithFallback(
  apiKey: string,
  prompt: string,
  generationConfig?: GenerationConfig,
  timeoutMs = 45000
): Promise<string> {
  const genAI = new GoogleGenerativeAI(apiKey);
  let lastError: any;

  for (const modelName of GEMINI_FALLBACK_MODELS) {
    try {
      const model = genAI.getGenerativeModel({
        model: modelName,
        ...(generationConfig ? { generationConfig } : {}),
      });
      const result = await withTimeout(
        model.generateContent(prompt),
        timeoutMs,
        `Gemini (${modelName})`
      );
      return result.response.text();
    } catch (error: any) {
      lastError = error;
      console.warn(`[Gemini Fallback] ${modelName} failed: ${error?.message || error}`);
      if (!isFallbackEligibleError(error)) {
        throw error;
      }
    }
  }

  // Brief retry on the primary fast models if all experienced transient spikes
  await new Promise((resolve) => setTimeout(resolve, 1200));
  for (const modelName of GEMINI_FALLBACK_MODELS.slice(0, 2)) {
    try {
      const model = genAI.getGenerativeModel({
        model: modelName,
        ...(generationConfig ? { generationConfig } : {}),
      });
      const result = await withTimeout(
        model.generateContent(prompt),
        timeoutMs,
        `Gemini retry (${modelName})`
      );
      return result.response.text();
    } catch (error: any) {
      lastError = error;
      if (!isFallbackEligibleError(error)) {
        throw error;
      }
    }
  }

  throw lastError;
}

function getGoogleProvider(apiKey?: string) {
  return createGoogleGenerativeAI({
    apiKey: apiKey || process.env.GOOGLE_GENERATIVE_AI_API_KEY,
  });
}

/**
 * Calls Vercel AI SDK generateText with automatic Gemini model fallback on 503/429/404.
 */
export async function generateTextWithFallback(
  params: Omit<Parameters<typeof generateText>[0], "model"> & { apiKey?: string },
  timeoutMs = 45000
) {
  const { apiKey, ...rest } = params;
  const google = getGoogleProvider(apiKey);
  let lastError: any;

  for (const modelName of GEMINI_FALLBACK_MODELS) {
    try {
      return await generateText({
        ...(rest as any),
        model: google(modelName),
        abortSignal: AbortSignal.timeout(timeoutMs),
      });
    } catch (error: any) {
      lastError = error;
      console.warn(`[Gemini AI SDK] ${modelName} generateText failed: ${error?.message || error}`);
      if (!isFallbackEligibleError(error)) {
        throw error;
      }
    }
  }

  throw lastError;
}

/**
 * Calls Vercel AI SDK generateObject with automatic Gemini model fallback on 503/429/404.
 */
export async function generateObjectWithFallback<T>(
  params: {
    schema: any;
    system?: string;
    prompt: string;
    apiKey?: string;
  },
  timeoutMs = 45000
): Promise<{ object: T }> {
  const { apiKey, schema, system, prompt } = params;
  const google = getGoogleProvider(apiKey);
  let lastError: any;

  for (const modelName of GEMINI_FALLBACK_MODELS) {
    try {
      const result = await generateObject({
        model: google(modelName),
        schema,
        system,
        prompt,
        abortSignal: AbortSignal.timeout(timeoutMs),
      });
      return { object: result.object as T };
    } catch (error: any) {
      lastError = error;
      console.warn(`[Gemini AI SDK] ${modelName} generateObject failed: ${error?.message || error}`);
      if (!isFallbackEligibleError(error)) {
        throw error;
      }
    }
  }

  throw lastError;
}
