import { searchEvidence } from "./search/searchEvidence.js";
import { searchSlackHistory } from "./search/searchSlackHistory.js";
import { generateRiskMemo } from "./risk/generateRiskMemo.js";
import type { RiskMemo } from "./types.js";

export async function evaluateIdea(idea: string, slackUserToken?: string): Promise<RiskMemo> {
    const [webEvidence, slackEvidence] = await Promise.all([
        searchEvidence(idea),
        slackUserToken ? searchSlackHistory(idea, slackUserToken) : Promise.resolve([]),
    ]);

    return generateRiskMemo(idea, [...slackEvidence, ...webEvidence]);
}
