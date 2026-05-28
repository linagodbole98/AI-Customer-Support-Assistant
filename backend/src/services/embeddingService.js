/**
 * Embedding Service
 * Handles document chunking, OpenAI embedding generation,
 * and vector storage in Pinecone
 */

const { OpenAIEmbeddings } = require("@langchain/openai");
const { RecursiveCharacterTextSplitter } = require("langchain/text_splitter");
const pdfParse = require("pdf-parse");
const fs = require("fs");
const { getPineconeIndex } = require("../config/pinecone");

// Initialize OpenAI Embeddings
const embeddings = new OpenAIEmbeddings({
  openAIApiKey: process.env.OPENAI_API_KEY,
  modelName: "text-embedding-ada-002", // 1536 dimensions
  batchSize: 512, // Process embeddings in batches
});

/**
 * Extract text content from a file (PDF or TXT)
 * @param {string} filePath - Path to the file
 * @param {string} fileType - MIME type of the file
 * @returns {Promise<string>} Extracted text content
 */
const extractTextFromFile = async (filePath, fileType) => {
  try {
    const fileBuffer = fs.readFileSync(filePath);

    if (fileType === "application/pdf" || filePath.endsWith(".pdf")) {
      const pdfData = await pdfParse(fileBuffer);
      return pdfData.text;
    } else {
      // Plain text file
      return fileBuffer.toString("utf-8");
    }
  } catch (error) {
    console.error("Text extraction error:", error);
    throw new Error(`Failed to extract text from file: ${error.message}`);
  }
};

/**
 * Split document text into overlapping chunks using LangChain
 * @param {string} text - Raw document text
 * @returns {Promise<Array>} Array of Document chunks
 */
const splitTextIntoChunks = async (text) => {
  const splitter = new RecursiveCharacterTextSplitter({
    chunkSize: 1000, // ~1000 characters per chunk
    chunkOverlap: 200, // 200 char overlap for context continuity
    separators: ["\n\n", "\n", ". ", " ", ""],
  });

  const chunks = await splitter.createDocuments([text]);
  return chunks;
};

/**
 * Generate and store embeddings for a document in Pinecone
 * @param {string} documentId - MongoDB document ID
 * @param {string} userId - User ID (for namespacing)
 * @param {Array} chunks - LangChain Document chunks
 * @returns {Promise<number>} Number of vectors stored
 */
const storeEmbeddings = async (documentId, userId, chunks) => {
  try {
    const index = await getPineconeIndex();
    const namespace = `user_${userId}`; // Namespace by user for isolation

    // Generate embeddings for all chunks
    const chunkTexts = chunks.map((chunk) => chunk.pageContent);
    const embeddingVectors = await embeddings.embedDocuments(chunkTexts);

    // Prepare vectors for Pinecone upsert
    const vectors = embeddingVectors.map((vector, i) => ({
      id: `${documentId}_chunk_${i}`,
      values: vector,
      metadata: {
        documentId: documentId.toString(),
        userId: userId.toString(),
        chunkIndex: i,
        text: chunkTexts[i].substring(0, 1000), // Store truncated text in metadata
        totalChunks: chunks.length,
      },
    }));

    // Upsert in batches of 100 (Pinecone limit)
    const batchSize = 100;
    for (let i = 0; i < vectors.length; i += batchSize) {
      const batch = vectors.slice(i, i + batchSize);
      await index.namespace(namespace).upsert(batch);
    }

    console.log(`✅ Stored ${vectors.length} vectors for document ${documentId}`);
    return vectors.length;
  } catch (error) {
    console.error("Embedding storage error:", error);
    throw new Error(`Failed to store embeddings: ${error.message}`);
  }
};

/**
 * Search for relevant chunks using vector similarity
 * @param {string} query - User's question
 * @param {string} userId - User ID for namespace filtering
 * @param {string[]} documentIds - Optional: limit to specific documents
 * @param {number} topK - Number of results to return
 * @returns {Promise<Array>} Relevant chunks with scores
 */
const searchSimilarChunks = async (query, userId, documentIds = [], topK = 5) => {
  try {
    const index = await getPineconeIndex();
    const namespace = `user_${userId}`;

    // Generate embedding for the query
    const queryEmbedding = await embeddings.embedQuery(query);

    // Build filter for specific documents if provided
    const filter =
      documentIds.length > 0
        ? { documentId: { $in: documentIds.map(String) } }
        : { userId: userId.toString() };

    // Query Pinecone
    const results = await index.namespace(namespace).query({
      vector: queryEmbedding,
      topK,
      includeMetadata: true,
      filter,
    });

    // Format results
    return results.matches.map((match) => ({
      id: match.id,
      score: match.score,
      text: match.metadata.text,
      documentId: match.metadata.documentId,
      chunkIndex: match.metadata.chunkIndex,
    }));
  } catch (error) {
    console.error("Vector search error:", error);
    throw new Error(`Failed to search vectors: ${error.message}`);
  }
};

/**
 * Delete all vectors for a document from Pinecone
 * @param {string} documentId - Document ID to delete
 * @param {string} userId - User ID for namespace
 */
const deleteDocumentVectors = async (documentId, userId) => {
  try {
    const index = await getPineconeIndex();
    const namespace = `user_${userId}`;

    await index.namespace(namespace).deleteMany({
      documentId: documentId.toString(),
    });

    console.log(`🗑️  Deleted vectors for document ${documentId}`);
  } catch (error) {
    console.error("Vector deletion error:", error);
    // Non-critical: log but don't throw
  }
};

module.exports = {
  extractTextFromFile,
  splitTextIntoChunks,
  storeEmbeddings,
  searchSimilarChunks,
  deleteDocumentVectors,
};
