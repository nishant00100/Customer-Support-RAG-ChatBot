import fs from 'fs/promises';
import { PDFParse } from 'pdf-parse';

function cleanPdfText(rawText) {
    if (typeof rawText !== 'string') {
        throw new Error('PDF extraction did not return valid text');
    }
    return rawText
        .replace(/\r\n/g, '\n')
        // Fix words split across lines
        .replace(/([a-zA-Z])-\n([a-zA-Z])/g, '$1$2')
        // Remove standalone page numbers
        .replace(/^\s*(Page\s*)?\d+(\s*of\s*\d+)?\s*$/gim, '')
        // Convert single line breaks into spaces
        .replace(/([^\n])\n([^\n])/g, '$1 $2')
        // Collapse multiple spaces
        .replace(/[ \t]+/g, ' ')
        // Normalize paragraph spacing
        .replace(/\n{3,}/g, '\n\n')
        .trim();
}

async function extractPDFText(filePath) {
    const buffer = await fs.readFile(filePath);
    const parser = new PDFParse({
        data: buffer
    });
    try {
        const extractedData = await parser.getText();
        const cleanText = cleanPdfText(extractedData.text);
        if (!cleanText) {
            throw new Error(
                `No readable text extracted from PDF: ${filePath}`
            );
        }
        console.log(`PDF extraction completed: ${filePath}`);
        return cleanText;
    } finally {
        await parser.destroy();
    }
}

export default extractPDFText;
