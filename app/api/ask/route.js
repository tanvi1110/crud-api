import OpenAI from "openai";
import fs from "fs";
import path from "path";

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

let chunks = [];
let chunkEmbeddings = [];

// Load and prepare knowledge once
async function loadKnowledge() {
  if (chunks.length > 0) return;

  const filePath = path.join(process.cwd(), "app/api/ask/knowledge.txt");
  const text = fs.readFileSync(filePath, "utf8");

  // Simple chunking (split by sentences)
  chunks = text.split(". ");

  // Create embeddings for each chunk
  for (let chunk of chunks) {
    const embedding = await openai.embeddings.create({
      model: "text-embedding-3-small",
      input: chunk,
    });

    chunkEmbeddings.push(embedding.data[0].embedding);
  }
}

// Cosine similarity function
function cosineSimilarity(a, b) {
  const dot = a.reduce((sum, val, i) => sum + val * b[i], 0);
  const magA = Math.sqrt(a.reduce((sum, val) => sum + val * val, 0));
  const magB = Math.sqrt(b.reduce((sum, val) => sum + val * val, 0));
  return dot / (magA * magB);
}

export async function POST(req) {
  const body = await req.json();
  const question = body.question;

  await loadKnowledge();

  // Create embedding for question
  const questionEmbedding = await openai.embeddings.create({
    model: "text-embedding-3-small",
    input: question,
  });

  const qVector = questionEmbedding.data[0].embedding;

  // Find best matching chunk
  let bestScore = -Infinity;
  let bestChunk = "";

  chunkEmbeddings.forEach((embedding, index) => {
    const score = cosineSimilarity(qVector, embedding);
    if (score > bestScore) {
      bestScore = score;
      bestChunk = chunks[index];
    }
  });

  // Ask GPT with retrieved context
  const completion = await openai.chat.completions.create({
    model: "gpt-4o-mini",
    messages: [
      {
        role: "system",
        content: "Answer strictly using the provided context.",
      },
      {
        role: "user",
        content: `Context: ${bestChunk}\n\nQuestion: ${question}`,
      },
    ],
  });

  return Response.json({
    answer: completion.choices[0].message.content,
    matchedChunk: bestChunk,
  });
}