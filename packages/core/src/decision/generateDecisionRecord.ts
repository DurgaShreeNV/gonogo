import { callClaude, extractText, warnIfTruncated, CHEAP_MODEL } from "../utils/claude.js";
import { extractJsonObject } from "../utils/json.js";
import type { DecisionRecord } from "../types.js";

const SYSTEM_PROMPT = `You are summarizing a Slack discussion into a one-page decision record. Read the thread and produce ONLY a JSON object (no markdown fences, no commentary) shaped like:
{"summary": "3-4 sentences, max 80 words, neutral summary of the idea and discussion", "keyRisksDiscussed": ["short risk, max 12 words", "..."]}

List at most 5 risks. Do not add opinion. Just summarize what was actually said.`;

type ParsedDecision = { summary: string; keyRisksDiscussed: string[] };

export async function generateDecisionRecord(
    idea: string,
    threadText: string,
    decision: "APPROVED" | "REJECTED",
    decidedBy: string,
): Promise<DecisionRecord> {
    const { content, stopReason } = await callClaude({
        model: CHEAP_MODEL, // pure summarization, doesn't need Sonnet
        system: SYSTEM_PROMPT,
        userMessage: `Idea: ${idea}\n\nThread:\n${threadText}`,
        maxTokens: 500,
    });

    warnIfTruncated("generateDecisionRecord", stopReason);

    const raw = extractText(content);
    const parsed = extractJsonObject<ParsedDecision>(raw);

    let summary: string;
    let keyRisksDiscussed: string[];

    if (parsed) {
        summary = parsed.summary ?? "";
        keyRisksDiscussed = parsed.keyRisksDiscussed ?? [];
    } else {
        console.error("[generateDecisionRecord] Failed to parse JSON from model response. Raw response was:\n", raw);
        summary = raw || "No summary available.";
        keyRisksDiscussed = [];
    }

    return {
        idea,
        decision,
        summary,
        keyRisksDiscussed,
        decidedBy,
        timestamp: new Date().toISOString(),
    };
}
