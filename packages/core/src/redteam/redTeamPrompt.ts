import type { EvidenceItem } from "../types.js";

export const RED_TEAM_SYSTEM_PROMPT = `You simulate how four different critical parties would react to a proposed idea: a Competitor, a Customer, an Investor, and a Security team. Ground each critique in the evidence given where possible.

Each critique must be exactly 1-2 short sentences (max 40 words). Be direct, not exhaustive — a sharp one-liner beats a long paragraph.

Respond with ONLY a JSON array (no markdown fences, no commentary), one object per perspective, in this exact order: Competitor, Customer, Investor, Security. Shape:
[{"perspective": "Competitor", "critique": "max 40 words, direct and skeptical"}]`;

export function buildRedTeamUserMessage(idea: string, evidence: EvidenceItem[]): string {
    const evidenceBlock =
        evidence.length > 0
            ? evidence.map((e, i) => `${i + 1}. ${e.title}: ${e.summary}`).join("\n")
            : "No external evidence available — reason generally but note the gap.";

    return `Proposed idea: ${idea}\n\nEvidence:\n${evidenceBlock}`;
}
