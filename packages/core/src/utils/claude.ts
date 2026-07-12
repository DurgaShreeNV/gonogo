export type ClaudeContentBlock = {
    type: string;
    text?: string;
    [key: string]: unknown;
};

export type ClaudeCallOptions = {
    model?: string;
    system: string;
    userMessage: string;
    maxTokens?: number;
    webSearch?: { maxUses: number };
};

export type ClaudeCallResult = {
    content: ClaudeContentBlock[];
    stopReason: string;
};

const DEFAULT_MODEL = "claude-sonnet-4-6";

export const CHEAP_MODEL = "claude-haiku-4-5-20251001";

export async function callClaude(opts: ClaudeCallOptions): Promise<ClaudeCallResult> {
    const apiKey = process.env.ANTHROPIC_API_KEY;
    if (!apiKey) {
        throw new Error("Missing ANTHROPIC_API_KEY environment variable.");
    }

    const body: Record<string, unknown> = {
        model: opts.model ?? DEFAULT_MODEL,
        max_tokens: opts.maxTokens ?? 500,
        system: opts.system,
        messages: [{ role: "user", content: opts.userMessage }],
    };

    if (opts.webSearch) {
        body.tools = [
            {
                type: "web_search_20250305",
                name: "web_search",
                max_uses: opts.webSearch.maxUses,
            },
        ];
    }

    const response = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
            "x-api-key": apiKey,
            "anthropic-version": "2023-06-01",
        },
        body: JSON.stringify(body),
    });

    if (!response.ok) {
        const detail = await response.text();
        throw new Error(`Anthropic API request failed: ${detail}`);
    }

    const data = (await response.json()) as { content: ClaudeContentBlock[]; stop_reason: string };
    return { content: data.content, stopReason: data.stop_reason };
}

export function extractText(blocks: ClaudeContentBlock[]): string {
    return blocks
        .filter((b) => b.type === "text")
        .map((b) => b.text ?? "")
        .join("\n")
        .trim();
}

export function warnIfTruncated(stage: string, stopReason: string): void {
    if (stopReason === "max_tokens") {
        console.error(
            `[${stage}] Response was TRUNCATED (stop_reason: max_tokens). The model ran out of token budget mid-response — raise maxTokens for this stage or shorten the prompt's expected output length.`,
        );
    }
}
