import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/app/(auth)/auth";
import { allowedModelIds, DEFAULT_CHAT_MODEL } from "@/lib/ai/models";
import {
  AGENT_ROLES,
  runMultiAgent,
  synthesizeMultiAgent,
  type AgentRole,
} from "@/lib/ai/multi-agent";

const requestSchema = z.object({
  task: z.string().trim().min(1).max(12000),
  modelId: z.string().optional(),
  roles: z.array(z.enum(AGENT_ROLES)).min(1).max(4).optional(),
});

export async function POST(request: Request) {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const input = requestSchema.parse(await request.json());
    const modelId = input.modelId && allowedModelIds.has(input.modelId)
      ? input.modelId
      : DEFAULT_CHAT_MODEL;
    const roles = (input.roles ?? [...AGENT_ROLES]) as AgentRole[];

    const agents = await runMultiAgent(input.task, modelId, roles);
    const answer = await synthesizeMultiAgent(input.task, agents, modelId);

    return NextResponse.json({
      answer,
      agents,
      modelId,
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: "Invalid request", details: error.flatten() },
        { status: 400 }
      );
    }

    console.error("Multi-agent orchestration failed", error);
    return NextResponse.json(
      { error: "Multi-agent orchestration failed" },
      { status: 500 }
    );
  }
}
