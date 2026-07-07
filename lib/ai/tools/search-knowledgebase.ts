import "server-only";

import { tool } from "ai";
import { z } from "zod";
import { auth } from "@/app/(auth)/auth";
import { getAllKnowledgeChunksByUserId } from "@/lib/db/queries";
import { cosineSimilarity, getEmbedding } from "../embedding";

export const searchKnowledgebase = tool({
  description:
    "Search the user's knowledge base for relevant information. Use this when the user asks questions that may be answered by their uploaded documents.",
  parameters: z.object({
    query: z.string().describe("The search query to look up in the knowledge base"),
    topK: z
      .number()
      .optional()
      .default(5)
      .describe("Number of relevant chunks to retrieve"),
  }),
  execute: async ({ query, topK }) => {
    const session = await auth();
    if (!session?.user?.id) {
      return { results: [], error: "Authentication required" };
    }

    const chunks = await getAllKnowledgeChunksByUserId({
      userId: session.user.id,
    });

    if (chunks.length === 0) {
      return {
        results: [],
        message: "No documents found in your knowledge base. Upload documents first.",
      };
    }

    const queryEmbedding = await getEmbedding(query);

    if (queryEmbedding.length > 0) {
      const scored = chunks
        .map((chunk) => {
          const emb = chunk.embedding as number[] | null;
          const score = emb ? cosineSimilarity(queryEmbedding, emb) : 0;
          return { content: chunk.content, score };
        })
        .sort((a, b) => b.score - a.score)
        .slice(0, topK);

      return {
        results: scored.map((s) => ({
          content: s.content,
          relevance: Math.round(s.score * 100) / 100,
        })),
        totalChunks: chunks.length,
      };
    }

    const keywords = query.toLowerCase().split(/\s+/);
    const scored = chunks
      .map((chunk) => {
        const lower = chunk.content.toLowerCase();
        const score = keywords.filter((kw) => lower.includes(kw)).length / keywords.length;
        return { content: chunk.content, score };
      })
      .filter((s) => s.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, topK);

    return {
      results: scored.map((s) => ({
        content: s.content,
        relevance: s.score,
      })),
      totalChunks: chunks.length,
    };
  },
});
