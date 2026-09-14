import { generateText } from "ai";
import { getLanguageModel } from "./providers";

export const AGENT_ROLES = [
  "researcher",
  "analyst",
  "critic",
  "planner",
] as const;

export type AgentRole = (typeof AGENT_ROLES)[number];

const AGENT_PROMPTS: Record<AgentRole, string> = {
  researcher:
    "You are the Research Agent. Gather the key facts, assumptions, constraints, and useful evidence needed to solve the user's task. Be concise and distinguish facts from uncertainty.",
  analyst:
    "You are the Analysis Agent. Independently reason through the user's task, identify the strongest approach, trade-offs, edge cases, and technical implications.",
  critic:
    "You are the Critic Agent. Look for mistakes, unsupported assumptions, security risks, missing requirements, and failure modes in likely solutions. Propose concrete corrections.",
  planner:
    "You are the Planning Agent. Turn the task into a practical execution plan with clear priorities, dependencies, and verification steps.",
};

export type AgentResult = {
  role: AgentRole;
  output: string;
};

export async function runMultiAgent(
  task: string,
  modelId: string,
  roles: AgentRole[] = [...AGENT_ROLES]
): Promise<AgentResult[]> {
  const uniqueRoles = [...new Set(roles)].filter((role) => AGENT_ROLES.includes(role));

  const results = await Promise.all(
    uniqueRoles.map(async (role) => {
      const result = await generateText({
        model: getLanguageModel(modelId),
        system: AGENT_PROMPTS[role],
        prompt: task,
        maxOutputTokens: 1200,
      });

      return { role, output: result.text.trim() };
    })
  );

  return results;
}

export async function synthesizeMultiAgent(
  task: string,
  results: AgentResult[],
  modelId: string
): Promise<string> {
  const evidence = results
    .map((result) => `### ${result.role}\n${result.output}`)
    .join("\n\n");

  const result = await generateText({
    model: getLanguageModel(modelId),
    system:
      "You are the Lead Agent. Synthesize specialist outputs into one accurate answer. Resolve disagreements instead of blindly merging them. Do not mention internal agent orchestration unless useful. Clearly state uncertainty and give actionable next steps.",
    prompt: `User task:\n${task}\n\nSpecialist reports:\n${evidence}`,
    maxOutputTokens: 2500,
  });

  return result.text.trim();
}
