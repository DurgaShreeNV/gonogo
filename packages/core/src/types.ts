export type EvidenceItem = {
    title: string;
    url: string;
    summary: string; 
};

export type RiskMemo = {
    idea: string;
    memo: string;
    verdict: "PROCEED WITH CAUTION" | "STRONG CONCERNS";
    evidence: EvidenceItem[];
};

export type RedTeamReport = {
    idea: string;
    critiques: {
        perspective: "Competitor" | "Customer" | "Investor" | "Security";
        critique: string;
    }[];
};

export type DecisionRecord = {
    idea: string;
    decision: "APPROVED" | "REJECTED";
    summary: string;
    keyRisksDiscussed: string[];
    decidedBy: string;
    timestamp: string;
};
