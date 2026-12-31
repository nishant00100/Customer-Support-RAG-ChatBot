import express from 'express';
import generateEmbedding from '../service/embeddingService.js';
import retrieveRelevantChunks from '../service/retrievalService.js';
import generateResponse from '../service/geminiService.js';

const router = express.Router();

router.post('/chat', async (req, res) => {
    try {
        const { userMsg, history = [] } = req.body ?? {};

        if (typeof userMsg !== 'string' || !userMsg.trim()) {
            return res.status(400).json({ error: 'userMsg must be a non-empty string.' });
        }

        if (!Array.isArray(history)) {
            return res.status(400).json({ error: 'history must be an array.' });
        }

        const embedding = await generateEmbedding(userMsg.trim(), 'RETRIEVAL_QUERY');
        const relevantChunks = await retrieveRelevantChunks(embedding, 4);

        const context = relevantChunks
            .map((chunk, index) =>
                `Source ${index + 1}: ${chunk.documentName}\n${chunk.content}`
            )
            .join('\n\n');

        const answer = await generateResponse(userMsg.trim(), context, history);

        return res.status(200).json({
            answer,
            sources: relevantChunks.map(chunk => ({
                documentName: chunk.documentName,
                chunkIndex: chunk.chunkIndex,
                similarity: chunk.similarity
            }))
        });
    } catch (error) {
        console.error('Chat request failed:', error);
        return res.status(500).json({
            error: 'The assistant could not process your request. Please try again.'
        });
    }
});

export default router;
