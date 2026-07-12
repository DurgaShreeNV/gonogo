import type { RiskMemo, RedTeamReport, DecisionRecord } from "../types.js";

export function formatRiskMemoForSlack(memo: RiskMemo): string {
    const sourceLines = memo.evidence.map((e) => `• <${e.url}|${e.title}>`).join("\n");
    return [
        `*🚩 GoNoGo Risk Memo: ${memo.idea}*`,
        "",
        memo.memo,
        memo.evidence.length ? `\n*Sources:*\n${sourceLines}` : "",
    ]
        .filter(Boolean)
        .join("\n");
}

export function formatRedTeamForSlack(report: RedTeamReport): string {
    const lines = report.critiques
        .map((c) => `*${perspectiveEmoji(c.perspective)} ${c.perspective}:* ${c.critique}`)
        .join("\n\n");
    return `*🔴 Red Team Mode: ${report.idea}*\n\n${lines}`;
}

export function formatDecisionRecordAsFile(record: DecisionRecord): string {
    const risks = record.keyRisksDiscussed.length
        ? record.keyRisksDiscussed.map((r) => `- ${r}`).join("\n")
        : "- None explicitly recorded";

    return `GONOGO DECISION RECORD
=======================

Idea: ${record.idea}
Decision: ${record.decision}
Decided by: ${record.decidedBy}
Timestamp: ${record.timestamp}

Summary
-------
${record.summary}

Key Risks Discussed
--------------------
${risks}
`;
}

function perspectiveEmoji(p: string): string {
    switch (p) {
        case "Competitor":
            return "⚔️";
        case "Customer":
            return "🧑‍💻";
        case "Investor":
            return "💰";
        case "Security":
            return "🔒";
        default:
            return "•";
    }
}
