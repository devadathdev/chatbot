import { auth } from "@/app/(auth)/auth";
import { chunkText, getEmbedding } from "@/lib/ai/embedding";
import {
  createKnowledgebase,
  deleteKnowledgebaseById,
  getKnowledgebasesByUserId,
  saveKnowledgeChunks,
} from "@/lib/db/queries";
import { ChatbotError } from "@/lib/errors";

export async function GET() {
  const session = await auth();
  if (!session?.user) {
    return new ChatbotError("unauthorized:chat").toResponse();
  }

  const kbs = await getKnowledgebasesByUserId({ userId: session.user.id });
  return Response.json({ knowledgebases: kbs });
}

export async function POST(request: Request) {
  const session = await auth();
  if (!session?.user) {
    return new ChatbotError("unauthorized:chat").toResponse();
  }

  try {
    const formData = await request.formData();
    const file = formData.get("file") as File;

    if (!file) {
      return Response.json({ error: "No file provided" }, { status: 400 });
    }

    const text = await file.text();

    if (text.length > 1_000_000) {
      return Response.json(
        { error: "File too large. Max 1MB of text." },
        { status: 400 }
      );
    }

    const kb = await createKnowledgebase({
      userId: session.user.id,
      fileName: file.name,
      fileType: file.type || "text/plain",
    });

    const chunks = chunkText(text, 500, 50);

    const chunkData = await Promise.all(
      chunks.map(async (content) => {
        const embedding = await getEmbedding(content);
        return { knowledgebaseId: kb.id, content, embedding };
      })
    );

    await saveKnowledgeChunks({ chunks: chunkData });

    return Response.json({
      id: kb.id,
      fileName: kb.fileName,
      chunks: chunks.length,
    });
  } catch (error) {
    console.error("Knowledgebase upload error:", error);
    return Response.json({ error: "Failed to upload document" }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  const session = await auth();
  if (!session?.user) {
    return new ChatbotError("unauthorized:chat").toResponse();
  }

  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id");

  if (!id) {
    return Response.json({ error: "Missing id" }, { status: 400 });
  }

  await deleteKnowledgebaseById({ id });
  return Response.json({ success: true });
}
