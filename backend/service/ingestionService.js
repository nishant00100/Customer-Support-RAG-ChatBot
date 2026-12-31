import fs from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';

import extractPDFText from './textExtractionService.js';
import createChunks from './chunkService.js';
import generateEmbedding from './embeddingService.js';

import {
    initializeVectorStore,
    replaceAndStoreDocChunks
} from './vectorStoreService.js';


const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const documentFolder = path.join(__dirname, '../Documents');


// Get all PDFs from Documents directory
async function getAllPDFs() {

    const files = await fs.readdir(documentFolder);

    return files
        .filter(file => file.toLowerCase().endsWith('.pdf'))
        .map(file => path.join(documentFolder, file));
}


// Process all PDF documents
async function processDocuments() {
    // 1. Initialize database before ingestion
    await initializeVectorStore();
    console.log('\nStarting document ingestion...\n');
    // 2. Get all PDF files
    const pdfFiles = await getAllPDFs();
    if (pdfFiles.length === 0) {
        console.log('No PDF documents found');
        return;
    }
    console.log(`Found ${pdfFiles.length} PDF documents`);

    let successfulDocuments = 0;
    let failedDocuments = 0;

    // 3. Process every PDF
    for (const pdfPath of pdfFiles) {
        const documentName = path.basename(pdfPath);
        console.log(`\nProcessing: ${documentName}`);
        try {
            // STEP 1: Extract PDF text
            const extractedText = await extractPDFText(pdfPath);
            if (!extractedText) {
                throw new Error('PDF contains no readable text');
            }
            console.log(
                `Extracted text length: ${extractedText.length}`
            );
            // STEP 2: Divide text into chunks
            const chunks = createChunks(extractedText);
            console.log(`Generated ${chunks.length} chunks`);
            if (chunks.length === 0) {
                throw new Error('No chunks generated');
            }
            // STEP 3: Generate embeddings
            const chunksWithEmbeddings = [];
            for (const [index, chunk] of chunks.entries()) {
                console.log(
                    `Generating embedding: ${index + 1}/${chunks.length}`
                );
                const chunkEmbedding = await generateEmbedding(
                    chunk,
                    'RETRIEVAL_DOCUMENT'
                );
                chunksWithEmbeddings.push({
                    content: chunk,
                    embedding: chunkEmbedding
                });
            }
            // STEP 4: Store chunks and embeddings
            const result = await replaceAndStoreDocChunks(
                documentName,
                chunksWithEmbeddings
            );
            console.log(
                `Completed ${documentName}: ${result.totalChunks} chunks stored`
            );
            successfulDocuments++;

        } catch (error) {
            console.error(
                `Failed to process ${documentName}:`,
                error.message
            );
            failedDocuments++;
        }
    }
    // 4. Final ingestion summary
    console.log('\n========== INGESTION SUMMARY ==========');
    console.log(`Total PDFs: ${pdfFiles.length}`);
    console.log(`Successful: ${successfulDocuments}`);
    console.log(`Failed: ${failedDocuments}`);
    console.log('=======================================\n');
    if (failedDocuments > 0) {
        throw new Error(
            `${failedDocuments} document(s) failed during ingestion`
        );
    }
    console.log('All PDF documents processed successfully');
}

export default processDocuments;
