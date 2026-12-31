import pool from "../config/db.js";
import { EMBEDDING_DIMENSIONS } from "../config/embeddingConfig.js";



async function retrieveRelevantChunks(queryEmbedding, topK = 3) {
    try {
        // 1. Validate query embedding
        if (!Array.isArray(queryEmbedding)) {
            throw new Error('Query embedding must be an array');
        }

        if (queryEmbedding.length !== EMBEDDING_DIMENSIONS) {
            throw new Error(
                `Expected ${EMBEDDING_DIMENSIONS} dimensions, received ${queryEmbedding.length}`
            );
        }

        if (!queryEmbedding.every(
            value => typeof value === 'number' && Number.isFinite(value)
        )) {
            throw new Error('Query embedding contains invalid values');
        }
        // 2. convert into pg vector format queryembedding
        const vector = `[${queryEmbedding.join(',')}]`;

        // 3. searhcing for most relevant document chunks
        const result = await pool.query(
            `select id, document_name, chunk_index, content, embedding <=> $1::vector as distance
        from document_chunks
        order by embedding <=> $1::vector
        Limit $2`,
            [vector, topK]
        );

        return result.rows.map((row) => ({
            id: row.id,
            documentName: row.document_name,
            chunkIndex: row.chunk_index,
            content: row.content,
            similarity: 1 - Number(row.distance)
        }));
    }
    catch(error){
        console.error('Vector retrieval failed:', error.message);
        throw error;
    }
}

export default retrieveRelevantChunks;