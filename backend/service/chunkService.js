
function createChunks(text, chunkSize = 1000, overlap = 150) {
    if (typeof text !== 'string' || !text.trim()) {
        throw new Error('Invalid or empty text provided for chunking');
    }
    if (!Number.isInteger(chunkSize) || chunkSize <= 0) {
        throw new Error('chunkSize must be a positive integer');
    }
    if (!Number.isInteger(overlap) || overlap < 0 || overlap >= chunkSize) {
        throw new Error('overlap must be smaller than chunkSize');
    }

    const chunks = [];
    let start = 0;

    while (start < text.length) {
        let end = Math.min(start + chunkSize, text.length);
        // Avoid cutting words in the middle
        if (end < text.length) {
            const lastSpace = text.lastIndexOf(' ', end);
            // Only move boundary if a reasonable word boundary exists
            if (lastSpace > start) {
                end = lastSpace;
            }
        }

        const chunk = text.slice(start, end).trim();
        if (chunk) {
            chunks.push(chunk);
        }
        if (end >= text.length) {
            break;
        }
        const nextStart = end - overlap;
        if (nextStart <= start) {
            throw new Error('Chunking failed to make progress');
        }
        start = nextStart;
    }

    return chunks;
}

export default createChunks;
