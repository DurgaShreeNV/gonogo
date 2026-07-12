import { callClaude, extractText, warnIfTruncated } from "../utils/claude.js";
import { extractJsonArray } from "../utils/json.js";
import { searchEvidence } from "../search/searchEvidence.js";
import { RED_TEAM_SYSTEM_PROMPT, buildRedTeamUserMessage } from "./redTeamPrompt.js";
import type { EvidenceItem, RedTeamReport } from "../types.js";

const VALID_PERSPECTIVES = ["Competitor", "Customer", "Investor", "Security"] as const;

export async function generateRedTeam(
    idea: string,
    existingEvidence?: EvidenceItem[],
): Promise<RedTeamReport> {
    const evidence = existingEvidence ?? (await searchEvidence(idea));

    const { content, stopReason } = await callClaude({
        system: RED_TEAM_SYSTEM_PROMPT,
        userMessage: buildRedTeamUserMessage(idea, evidence),
        maxTokens: 650,
    });

    warnIfTruncated("generateRedTeam", stopReason);

    const raw = extractText(content);
    const parsed = extractJsonArray<{ perspective: string; critique: string }>(raw);

    let critiques: RedTeamReport["critiques"];

    if (parsed) {
        critiques = parsed.filter((c) =>
            VALID_PERSPECTIVES.includes(c.perspective as (typeof VALID_PERSPECTIVES)[number]),
        ) as RedTeamReport["critiques"];
    } else {
        console.error("[generateRedTeam] Failed to parse JSON from model response. Raw response was:\n", raw);
        critiques = [{ perspective: "Competitor", critique: raw || "No critique generated." }];
    }

    return { idea, critiques };
}
