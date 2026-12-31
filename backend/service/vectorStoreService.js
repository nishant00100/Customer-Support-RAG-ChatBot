import pool from '../config/db.js';

import {
    EMBEDDING_DIMENSIONS
} from '../config/embeddingConfig.js';

async function initializeVectorStore() {
    try {
        // 1. Enable pgvector extension
        await pool.query(`
            CREATE EXTENSION IF NOT EXISTS vector;
        `);
        console.log('pgvector extension enabled');

        // 2. Create document chunks table
        await pool.query(`
            CREATE TABLE IF NOT EXISTS document_chunks (
                id BIGSERIAL PRIMARY KEY,
                document_name TEXT NOT NULL,
                chunk_index INTEGER NOT NULL,
                content TEXT NOT NULL,
                embedding VECTOR(${EMBEDDING_DIMENSIONS}) NOT NULL,
                created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
                UNIQUE(document_name, chunk_index)
            );
        `);
        console.log('Document chunks table created');

        // 3. Verify existing embedding column dimensions
        const result = await pool.query(`
            SELECT format_type(a.atttypid, a.atttypmod) AS embedding_type
            FROM pg_attribute a
            JOIN pg_class c ON c.oid = a.attrelid
            WHERE c.relname = 'document_chunks'
              AND a.attname = 'embedding'
              AND NOT a.attisdropped;
        `);

        const expectedType = `vector(${EMBEDDING_DIMENSIONS})`;

        if (result.rows.length === 0 ||
            result.rows[0].embedding_type !== expectedType) {

            throw new Error(
                `Database embedding column mismatch. Expected ${expectedType}, received ${result.rows[0]?.embedding_type}`
            );
        }

        // 4. Create HNSW vector index
        await pool.query(`
            CREATE INDEX IF NOT EXISTS
            document_chunks_embedding_idx
            ON document_chunks
            USING hnsw (embedding vector_cosine_ops);
        `);

        console.log('HNSW vector index created');

    } catch (error) {
        console.error('Vector store initialization failed:', error);
        throw error;
    }
}


// Convert JavaScript array into PostgreSQL vector format
function convertEmbeddingToVector(embedding) {
    if (!Array.isArray(embedding)) {
        throw new Error('Embedding must be an array');
    }
    if (embedding.length !== EMBEDDING_DIMENSIONS) {
        throw new Error(
            `Expected ${EMBEDDING_DIMENSIONS} dimensions, received ${embedding.length}`
        );
    }
    if (!embedding.every(value =>
        typeof value === 'number' && Number.isFinite(value)
    )) {
        throw new Error('Embedding contains invalid values');
    }
    return `[${embedding.join(',')}]`;
}


// Store or replace chunks belonging to a particular PDF
async function replaceAndStoreDocChunks(documentName, chunks) {
    if (!documentName || typeof documentName !== 'string') {
        throw new Error('Valid document name is required');
    }
    if (!Array.isArray(chunks) || chunks.length === 0) {
        throw new Error('No chunks provided for storage');
    }
    // Validate all records before modifying the database
    const records = chunks.map((chunk, index) => {
        if (
            typeof chunk?.content !== 'string' ||
            !chunk.content.trim()
        ) {
            throw new Error(
                `Invalid content at chunk ${index}`
            );
        }

        return {
            chunkIndex: index,
            content: chunk.content,
            embedding: convertEmbeddingToVector(chunk.embedding)
        };
    });

    const client = await pool.connect();

    try {
        await client.query('BEGIN');
        // Remove previous chunks for this document
        await client.query(
            `
            DELETE FROM document_chunks
            WHERE document_name = $1
            `,
            [documentName]
        );

        // Insert new chunks
        for (const record of records) {
            await client.query(
                `
                INSERT INTO document_chunks
                (
                    document_name,
                    chunk_index,
                    content,
                    embedding
                )
                VALUES ($1, $2, $3, $4::vector)
                `,
                [
                    documentName,
                    record.chunkIndex,
                    record.content,
                    record.embedding
                ]
            );
        }

        await client.query('COMMIT');
        console.log(
            `Successfully stored ${records.length} chunks for ${documentName}`
        );
        return {
            documentName,
            totalChunks: records.length
        };

    } catch (error) {
        try {
            await client.query('ROLLBACK');
        } catch (rollbackError) {
            console.error('Transaction rollback failed:', rollbackError);
        }

        console.error('Error storing document chunks:', error);

        throw error;

    } finally {
        client.release();
    }
}

export {
    initializeVectorStore,
    replaceAndStoreDocChunks
};
