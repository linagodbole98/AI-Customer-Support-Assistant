/**
 * RAG (Retrieval-Augmented Generation) Service
 * Core pipeline: Retrieve relevant chunks → Build prompt → Generate response
 */

const OpenAI = require("openai");
const { searchSimilarChunks } = require("./embeddingService");
const Document = require("../models/Document");

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

/**
 * Build the system prompt for the RAG assistant
 * @param {string} context - Retrieved document chunks
 * @returns {string} Formatted system prompt
 */
const buildSystemPrompt = (context) => {
  return `You are a helpful AI Customer Support Assistant. Your job is to answer questions accurately based on the provided document context.

INSTRUCTIONS:
- Answer ONLY based on the provided context below
- If the answer is not in the context, say "I don't have enough information in the uploaded documents to answer this question."
- Be concise, clear, and professional
- If relevant, mention which part of the document your answer comes from
- Format your response clearly using bullet points or numbered lists when appropriate

DOCUMENT CONTEXT:
---
${context}
---

Remember: Only use information from the context above. Do not make up or infer information not present in the documents.`;
};

/**
 * Main RAG Pipeline
 * Retrieves relevant chunks and generates AI response
 *
 * @param {string} userQuery - The user's question
 * @param {string} userId - User ID for vector namespace
 * @param {string[]} documentIds - Document IDs to search
 * @param {Array} chatHistory - Previous messages for context
 * @returns {Promise<Object>} { answer, sources, tokensUsed }
 */
const generateRAGResponse = async (
  userQuery,
  userId,
  documentIds = [],
  chatHistory = []
) => {
  try {
    // ── Step 1: Retrieve relevant chunks via vector similarity ────────────────
    console.log(`🔍 Searching for relevant chunks for: "${userQuery}"`);
    const relevantChunks = await searchSimilarChunks(
      userQuery,
      userId,
      documentIds,
      5 // Retrieve top 5 most relevant chunks
    );

    if (relevantChunks.length === 0) {
      return {
        answer:
          "I couldn't find any relevant information in the uploaded documents. Please make sure you've uploaded documents and they've been processed successfully.",
        sources: [],
        tokensUsed: 0,
      };
    }

    // ── Step 2: Build context string from retrieved chunks ────────────────────
    const context = relevantChunks
      .map(
        (chunk, i) =>
          `[Chunk ${i + 1} | Score: ${chunk.score.toFixed(3)}]\n${chunk.text}`
      )
      .join("\n\n---\n\n");

    // ── Step 3: Get document names for source attribution ─────────────────────
    const uniqueDocIds = [...new Set(relevantChunks.map((c) => c.documentId))];
    const documents = await Document.find({ _id: { $in: uniqueDocIds } }).select(
      "originalName"
    );
    const docMap = documents.reduce((acc, doc) => {
      acc[doc._id.toString()] = doc.originalName;
      return acc;
    }, {});

    // ── Step 4: Build messages array (system + history + user query) ──────────
    const systemMessage = buildSystemPrompt(context);

    // Include last 6 messages of chat history for continuity
    const recentHistory = chatHistory
      .slice(-6)
      .filter((m) => m.role !== "system")
      .map((m) => ({ role: m.role, content: m.content }));

    const messages = [
      { role: "system", content: systemMessage },
      ...recentHistory,
      { role: "user", content: userQuery },
    ];

    // ── Step 5: Call OpenAI Chat Completions API ──────────────────────────────
    console.log("🤖 Generating AI response with OpenAI...");
    const completion = await openai.chat.completions.create({
      model: process.env.OPENAI_MODEL || "gpt-3.5-turbo",
      messages,
      max_tokens: 1000,
      temperature: 0.3, // Lower temperature for factual responses
      stream: false,
    });

    const answer = completion.choices[0].message.content;
    const tokensUsed = completion.usage.total_tokens;

    // ── Step 6: Format sources for frontend display ───────────────────────────
    const sources = relevantChunks.map((chunk) => ({
      documentId: chunk.documentId,
      documentName: docMap[chunk.documentId] || "Unknown Document",
      chunkText: chunk.text.substring(0, 200) + "...", // Preview
      score: parseFloat(chunk.score.toFixed(3)),
    }));

    console.log(`✅ RAG response generated. Tokens used: ${tokensUsed}`);

    return { answer, sources, tokensUsed };
  } catch (error) {
    console.error("RAG pipeline error:", error);
    throw new Error(`Failed to generate response: ${error.message}`);
  }
};

module.exports = { generateRAGResponse };
