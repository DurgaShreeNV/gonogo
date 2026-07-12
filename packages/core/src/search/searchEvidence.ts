import { callClaude, extractText, warnIfTruncated } from "../utils/claude.js";
import { extractJsonArray } from "../utils/json.js";
import type { EvidenceItem } from "../types.js";

const SYSTEM_PROMPT = `You are a research assistant. Given a proposed idea, search the web for real prior attempts, competitor moves, or market signals related to it.

Do not write any analysis or opinion. Only find facts.

Respond with ONLY a JSON array (no markdown fences, no commentary) of at most 6 items, each shaped like:
[{"title": "...", "url": "...", "summary": "one factual sentence, max 25 words"}]

If you find fewer than 6 relevant items, return fewer. Never invent a source — only include items you actually found via search.`;

export async function searchEvidence(idea: string): Promise<EvidenceItem[]> {
    const { content, stopReason } = await callClaude({
        system: SYSTEM_PROMPT,
        userMessage: `Proposed idea: ${idea}`,
        maxTokens: 700,
        webSearch: { maxUses: 3 },
    });

    warnIfTruncated("searchEvidence", stopReason);

    const raw = extractText(content);
    const parsed = extractJsonArray<EvidenceItem>(raw);

    if (!parsed) {
        console.error("[searchEvidence] Failed to parse JSON from model response. Raw response was:\n", raw);
        return [];
    }

    const filtered = parsed.filter((e) => e && e.title && e.url && e.summary);
    if (filtered.length === 0) {
        console.error("[searchEvidence] No valid evidence items after filtering. Raw response was:\n", raw);
    }
    return filtered;
}
