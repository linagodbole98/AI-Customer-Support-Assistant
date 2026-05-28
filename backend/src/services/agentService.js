/**
 * Agentic AI Service
 * AI-powered autonomous actions:
 *   1. Document summarization
 *   2. Professional email reply generation from document context
 */

const OpenAI = require("openai");
const Document = require("../models/Document");

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

/**
 * Agent Tool Definitions (for OpenAI Function Calling)
 * These define structured actions the AI agent can take
 */
const AGENT_TOOLS = [
  {
    type: "function",
    function: {
      name: "generate_document_summary",
      description:
        "Generate a structured summary of a document with key points and topics",
      parameters: {
        type: "object",
        properties: {
          title: {
            type: "string",
            description: "A brief title for the document",
          },
          overview: {
            type: "string",
            description: "2-3 sentence overview of the document",
          },
          keyPoints: {
            type: "array",
            items: { type: "string" },
            description: "5-7 key points or takeaways from the document",
          },
          topics: {
            type: "array",
            items: { type: "string" },
            description: "Main topics covered in the document",
          },
          wordCount: {
            type: "number",
            description: "Estimated word count of the original document",
          },
        },
        required: ["title", "overview", "keyPoints", "topics"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "generate_email_reply",
      description:
        "Generate a professional email reply based on document context and user query",
      parameters: {
        type: "object",
        properties: {
          subject: {
            type: "string",
            description: "Email subject line",
          },
          greeting: {
            type: "string",
            description: "Email greeting",
          },
          body: {
            type: "string",
            description: "Main body of the email reply",
          },
          closing: {
            type: "string",
            description: "Professional closing statement",
          },
          signature: {
            type: "string",
            description: "Email signature placeholder",
          },
        },
        required: ["subject", "greeting", "body", "closing"],
      },
    },
  },
];

/**
 * Agent: Summarize a document
 * @param {string} documentId - MongoDB Document ID
 * @param {string} userId - User ID for authorization
 * @returns {Promise<Object>} Structured document summary
 */
const summarizeDocument = async (documentId, userId) => {
  try {
    // Fetch document with extracted text
    const document = await Document.findOne({
      _id: documentId,
      userId,
    }).select("+extractedText");

    if (!document) {
      throw new Error("Document not found or access denied.");
    }

    if (document.status !== "completed") {
      throw new Error("Document is still being processed. Please wait.");
    }

    if (!document.extractedText) {
      throw new Error("Document text not available for summarization.");
    }

    // Truncate to ~12,000 tokens to fit within context window
    const textToSummarize = document.extractedText.substring(0, 15000);

    console.log(`🤖 Agent: Summarizing document "${document.originalName}"`);

    const response = await openai.chat.completions.create({
      model: process.env.OPENAI_MODEL || "gpt-3.5-turbo",
      messages: [
        {
          role: "system",
          content:
            "You are a document analysis expert. Your task is to create a comprehensive, structured summary of the provided document. Be thorough, accurate, and extract the most important information.",
        },
        {
          role: "user",
          content: `Please analyze and summarize this document:\n\n---\n${textToSummarize}\n---\n\nProvide a structured summary using the generate_document_summary function.`,
        },
      ],
      tools: [AGENT_TOOLS[0]], // Only document summary tool
      tool_choice: { type: "function", function: { name: "generate_document_summary" } },
      max_tokens: 1500,
    });

    // Extract structured output from function call
    const toolCall = response.choices[0].message.tool_calls?.[0];
    if (!toolCall) {
      throw new Error("Agent failed to generate summary.");
    }

    const summaryData = JSON.parse(toolCall.function.arguments);

    // Persist summary to DB
    document.summary = summaryData.overview;
    await document.save();

    return {
      documentId: document._id,
      documentName: document.originalName,
      ...summaryData,
      generatedAt: new Date().toISOString(),
    };
  } catch (error) {
    console.error("Document summarization error:", error);
    throw new Error(`Summarization failed: ${error.message}`);
  }
};

/**
 * Agent: Generate professional email reply from document context
 * @param {string} documentId - Document to use as context
 * @param {string} userId - User ID for authorization
 * @param {string} emailContext - User's description of the email scenario
 * @returns {Promise<Object>} Structured email reply
 */
const generateEmailReply = async (documentId, userId, emailContext) => {
  try {
    // Fetch document with extracted text
    const document = await Document.findOne({
      _id: documentId,
      userId,
    }).select("+extractedText");

    if (!document) {
      throw new Error("Document not found or access denied.");
    }

    if (!document.extractedText) {
      throw new Error("Document text not available.");
    }

    const textContext = document.extractedText.substring(0, 8000);

    console.log(`🤖 Agent: Generating email reply based on "${document.originalName}"`);

    const response = await openai.chat.completions.create({
      model: process.env.OPENAI_MODEL || "gpt-3.5-turbo",
      messages: [
        {
          role: "system",
          content:
            "You are a professional email writing assistant. Generate polished, professional email replies based on document context. Be helpful, concise, and maintain a professional tone.",
        },
        {
          role: "user",
          content: `Based on this document context:\n\n---\n${textContext}\n---\n\nEmail scenario: ${emailContext}\n\nGenerate a professional email reply using the generate_email_reply function.`,
        },
      ],
      tools: [AGENT_TOOLS[1]], // Only email tool
      tool_choice: { type: "function", function: { name: "generate_email_reply" } },
      max_tokens: 1000,
    });

    const toolCall = response.choices[0].message.tool_calls?.[0];
    if (!toolCall) {
      throw new Error("Agent failed to generate email reply.");
    }

    const emailData = JSON.parse(toolCall.function.arguments);

    return {
      documentId: document._id,
      documentName: document.originalName,
      emailContext,
      ...emailData,
      generatedAt: new Date().toISOString(),
    };
  } catch (error) {
    console.error("Email generation error:", error);
    throw new Error(`Email generation failed: ${error.message}`);
  }
};

module.exports = { summarizeDocument, generateEmailReply };
