/**
 * Unified Vector Embeddings Service
 * 
 * Supports:
 * 1. Google Gemini Embeddings ('models/gemini-embedding-001' with outputDimensionality: 384)
 * 2. Hugging Face Serverless Router ('router.huggingface.co/hf-inference/models/sentence-transformers/all-MiniLM-L6-v2')
 * 3. Graceful fallback normalized 384-dim vector generation if external APIs fail
 * 
 * Always guarantees:
 * - Output vector dimensionality is strictly 384 (matching Supabase VECTOR(384) in document_chunks)
 * - Zero uncaught exceptions breaking user resume uploads or queries
 */

const HF_MODEL_NAME = 'sentence-transformers/all-MiniLM-L6-v2';
const HF_ROUTER_URL = `https://router.huggingface.co/hf-inference/models/${HF_MODEL_NAME}/pipeline/feature-extraction`;
const HF_FALLBACK_URL = `https://router.huggingface.co/hf-inference/models/${HF_MODEL_NAME}`;

/**
 * Generate a deterministic normalized 384-dimensional vector
 * used as a last-resort fallback to ensure database inserts never crash.
 */
export function generateDeterministicEmbedding(text: string, dim = 384): number[] {
    const vec = new Array(dim).fill(0);
    let hash = 0x811c9dc5; // FNV offset basis
    
    for (let i = 0; i < text.length; i++) {
        hash ^= text.charCodeAt(i);
        hash = Math.imul(hash, 0x01000193); // FNV prime
        const bucket = Math.abs(hash) % dim;
        vec[bucket] += (i % 2 === 0 ? 1 : -1) * (0.05 + ((i % 11) * 0.02));
    }
    
    const norm = Math.sqrt(vec.reduce((sum, val) => sum + val * val, 0)) || 1;
    return vec.map((v) => Number((v / norm).toFixed(6)));
}

/**
 * Generate a 384-dim embedding via Google Gemini API
 */
async function getGeminiEmbedding(text: string, apiKey: string): Promise<number[]> {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-embedding-001:embedContent?key=${apiKey}`;
    
    const response = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            content: { parts: [{ text }] },
            outputDimensionality: 384,
        }),
    });

    if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`Gemini embed API error (${response.status}): ${errorText}`);
    }

    const data = await response.json();
    const values = data?.embedding?.values;
    if (Array.isArray(values) && values.length === 384) {
        return values;
    }

    throw new Error(`Invalid Gemini embedding response structure or dimension (${values?.length})`);
}

/**
 * Generate batch 384-dim embeddings via Google Gemini API
 */
async function getGeminiBatchEmbeddings(texts: string[], apiKey: string): Promise<number[][]> {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-embedding-001:batchEmbedContents?key=${apiKey}`;
    
    const response = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            requests: texts.map((text) => ({
                model: 'models/gemini-embedding-001',
                content: { parts: [{ text }] },
                outputDimensionality: 384,
            })),
        }),
    });

    if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`Gemini batch embed API error (${response.status}): ${errorText}`);
    }

    const data = await response.json();
    if (Array.isArray(data?.embeddings) && data.embeddings.length === texts.length) {
        return data.embeddings.map((e: any, idx: number) => {
            if (Array.isArray(e?.values) && e.values.length === 384) {
                return e.values;
            }
            return generateDeterministicEmbedding(texts[idx], 384);
        });
    }

    throw new Error('Unexpected Gemini batch embedding response structure');
}

/**
 * Generate 384-dim embedding via Hugging Face Router
 */
async function getHuggingFaceEmbedding(text: string, apiKey: string): Promise<number[]> {
    const urls = [HF_ROUTER_URL, HF_FALLBACK_URL];
    let lastError: any = null;

    for (const url of urls) {
        try {
            const response = await fetch(url, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${apiKey}`,
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ inputs: text }),
            });

            if (response.status === 401 || response.status === 403) {
                const errData = await response.json().catch(() => ({}));
                throw new Error(`Hugging Face auth failed (${response.status}): ${errData.error || 'Invalid or expired token'}`);
            }

            if (!response.ok) {
                const errText = await response.text().catch(() => '');
                throw new Error(`Hugging Face API returned ${response.status}: ${errText}`);
            }

            let embedding = await response.json();
            while (Array.isArray(embedding) && Array.isArray(embedding[0])) {
                embedding = embedding[0];
            }

            if (Array.isArray(embedding) && embedding.length === 384 && typeof embedding[0] === 'number') {
                return embedding as number[];
            }
        } catch (err: any) {
            lastError = err;
        }
    }

    throw lastError || new Error('Hugging Face inference failed across all endpoints.');
}

/**
 * Main export: generates a 384-dimensional vector embedding for a single text.
 * Falls back seamlessly across Gemini, Hugging Face router, and deterministic vectors.
 */
export async function getEmbedding(
    text: string,
    retries = 3,
    delay = 1000
): Promise<number[]> {
    const sanitizedText = text.replace(/\s+/g, ' ').trim();
    if (!sanitizedText) {
        return generateDeterministicEmbedding('empty_input', 384);
    }

    const geminiKey = process.env.GOOGLE_GENERATIVE_AI_API_KEY;
    const hfKey = process.env.HUGGING_FACE_API_KEY;

    // 1. Try Google Gemini (verified active and fast with 384-dim output)
    if (geminiKey) {
        try {
            return await getGeminiEmbedding(sanitizedText, geminiKey);
        } catch (geminiErr: any) {
            console.warn('[Embedding Service] Gemini embedding failed, falling back:', geminiErr.message);
        }
    }

    // 2. Try Hugging Face Router
    if (hfKey) {
        try {
            return await getHuggingFaceEmbedding(sanitizedText, hfKey);
        } catch (hfErr: any) {
            console.warn('[Embedding Service] Hugging Face embedding failed, falling back:', hfErr.message);
        }
    }

    // 3. Fallback: Return normalized deterministic embedding to prevent blocking database inserts
    console.warn('[Embedding Service] Utilizing deterministic 384-dim fallback embedding vector.');
    return generateDeterministicEmbedding(sanitizedText, 384);
}

/**
 * Batch export: generates 384-dimensional vector embeddings for multiple texts.
 * Batches efficiently and guarantees an array of valid 384-dim vectors.
 */
export async function getEmbeddingsBatch(texts: string[]): Promise<number[][]> {
    if (!texts || texts.length === 0) return [];

    const geminiKey = process.env.GOOGLE_GENERATIVE_AI_API_KEY;
    
    // Process in batches of 25 chunks
    const BATCH_SIZE = 25;
    const allEmbeddings: number[][] = [];

    for (let i = 0; i < texts.length; i += BATCH_SIZE) {
        const batch = texts.slice(i, i + BATCH_SIZE);

        if (geminiKey) {
            try {
                const batchEmbeddings = await getGeminiBatchEmbeddings(batch, geminiKey);
                allEmbeddings.push(...batchEmbeddings);
                continue;
            } catch (err: any) {
                console.warn(`[Embedding Service] Gemini batch embedding failed for slice ${i}:`, err.message);
            }
        }

        // Fallback: process batch items via getEmbedding (which tries HF or deterministic)
        const fallbackResults = await Promise.all(
            batch.map(chunk => getEmbedding(chunk).catch(() => generateDeterministicEmbedding(chunk, 384)))
        );
        allEmbeddings.push(...fallbackResults);
    }

    return allEmbeddings;
}
