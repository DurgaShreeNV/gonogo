import { callClaude, extractText, warnIfTruncated } from "../utils/claude.js";
import { RISK_SYSTEM_PROMPT, buildRiskUserMessage } from "./riskPrompt.js";
import type { EvidenceItem, RiskMemo } from "../types.js";

export async function generateRiskMemo(idea: string, evidence: EvidenceItem[]): Promise<RiskMemo> {
    const { content, stopReason } = await callClaude({
        system: RISK_SYSTEM_PROMPT,
        userMessage: buildRiskUserMessage(idea, evidence),
        maxTokens: 500, 
    });

    warnIfTruncated("generateRiskMemo", stopReason);

    const memo = extractText(content);
    const verdict = memo.includes("STRONG CONCERNS") ? "STRONG CONCERNS" : "PROCEED WITH CAUTION";

    return { idea, memo, verdict, evidence };
}
