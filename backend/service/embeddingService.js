import { GoogleGenAI } from '@google/genai';

import {
    EMBEDDING_MODEL,
    EMBEDDING_DIMENSIONS
} from '../config/embeddingConfig.js';

if (!process.env.GEMINI_API_KEY) {
    throw new Error('GEMINI_API_KEY is missing from .env');
}

const ai = new GoogleGenAI({
    apiKey: process.env.GEMINI_API_KEY
});

async function generateEmbedding(
    text,
    taskType = 'RETRIEVAL_DOCUMENT'
) {

    if (typeof text !== 'string' || !text.trim()) {
        throw new Error('Invalid text provided for embedding');
    }
    const response = await ai.models.embedContent({
        model: EMBEDDING_MODEL,
        contents: text,
        config: {
            taskType,
            outputDimensionality: EMBEDDING_DIMENSIONS
        }
    });
    const embedding = response.embeddings?.[0]?.values;

    if (!Array.isArray(embedding)) {
        throw new Error('Gemini did not return a valid embedding');
    }
    if (embedding.length !== EMBEDDING_DIMENSIONS) {
        throw new Error(
            `Expected ${EMBEDDING_DIMENSIONS} dimensions, received ${embedding.length}`
        );
    }

    if (!embedding.every(value =>
        typeof value === 'number' && Number.isFinite(value)
    )) {
        throw new Error('Embedding contains invalid numeric values');
    }

    return embedding;
}

export default generateEmbedding;
