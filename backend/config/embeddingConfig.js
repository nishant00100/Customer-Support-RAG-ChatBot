import 'dotenv/config';

export const EMBEDDING_MODEL =
    process.env.EMBEDDING_MODEL || 'gemini-embedding-001';

export const EMBEDDING_DIMENSIONS = Number(
    process.env.EMBEDDING_DIMENSIONS || 1536
);

if (!Number.isInteger(EMBEDDING_DIMENSIONS) ||
    EMBEDDING_DIMENSIONS < 1 ||
    EMBEDDING_DIMENSIONS > 2000) {
    throw new Error(
        'EMBEDDING_DIMENSIONS must be an integer between 1 and 2000'
    );
}
