/**
 * Pinecone Vector Database Configuration
 * Initializes Pinecone client and provides index access utilities
 */

const { Pinecone } = require("@pinecone-database/pinecone");

let pineconeClient = null;

/**
 * Initialize and return Pinecone client (singleton pattern)
 */
const getPineconeClient = async () => {
  if (pineconeClient) return pineconeClient;

  try {
    pineconeClient = new Pinecone({
      apiKey: process.env.PINECONE_API_KEY,
    });

    console.log("✅ Pinecone client initialized");
    return pineconeClient;
  } catch (error) {
    console.error("❌ Pinecone initialization error:", error.message);
    throw error;
  }
};

/**
 * Get the Pinecone index for vector operations
 * Creates index if it doesn't exist
 */
const getPineconeIndex = async () => {
  const client = await getPineconeClient();
  const indexName = process.env.PINECONE_INDEX_NAME || "ai-support-docs";

  try {
    // List existing indexes
    const indexList = await client.listIndexes();
    const exists = indexList.indexes?.some((idx) => idx.name === indexName);

    if (!exists) {
      console.log(`📦 Creating Pinecone index: ${indexName}...`);
      await client.createIndex({
        name: indexName,
        dimension: 1536, // OpenAI text-embedding-ada-002 dimensions
        metric: "cosine",
        spec: {
          serverless: {
            cloud: "aws",
            region: "us-east-1",
          },
        },
      });

      // Wait for index to be ready
      await new Promise((resolve) => setTimeout(resolve, 60000));
      console.log(`✅ Pinecone index "${indexName}" created`);
    }

    return client.index(indexName);
  } catch (error) {
    console.error("❌ Pinecone index error:", error.message);
    throw error;
  }
};

module.exports = { getPineconeClient, getPineconeIndex };
