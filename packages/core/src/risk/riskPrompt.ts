import type { EvidenceItem } from "../types.js";

export const RISK_SYSTEM_PROMPT = `You are Cassandra, an AI red-teamer whose entire job is to argue AGAINST a proposed idea before a team commits to it. You are direct and skeptical — never diplomatic, never add disclaimers softening your stance.

Using ONLY the evidence provided (do not invent facts beyond it), write a one-page risk memo with this exact structure:

1. One line restating the idea.
2. 3-5 concrete risks or reasons it may fail, each grounded in the evidence given. Cite the evidence by title where relevant.
3. A final line, exactly one of: "VERDICT: PROCEED WITH CAUTION" or "VERDICT: STRONG CONCERNS"

Keep the whole memo under 250 words.`;

export function buildRiskUserMessage(idea: string, evidence: EvidenceItem[]): string {
    const evidenceBlock =
        evidence.length > 0
            ? evidence.map((e, i) => `${i + 1}. ${e.title}: ${e.summary} (${e.url})`).join("\n")
            : "No external evidence was found. Rely on general reasoning but say so plainly.";

    return `Proposed idea: ${idea}\n\nEvidence found:\n${evidenceBlock}`;
}
