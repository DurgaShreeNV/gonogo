import type { EvidenceItem } from "../types.js";

type SlackSearchMessage = {
    channel_name?: string;
    content?: string;
    permalink?: string;
    is_author_bot?: boolean;
};

function cleanSlackMrkdwn(text: string): string {
    return text
        .replace(/<([^|>]+)\|([^>]+)>/g, "$2") // <url|text> -> text
        .replace(/<([^>]+)>/g, "$1") // <url> -> url
        .replace(/[*_~`]/g, "") // strip bold/italic/strike/code markers
        .replace(/\s+/g, " ")
        .trim();
}

export async function searchSlackHistory(idea: string, userToken: string): Promise<EvidenceItem[]> {
    if (!userToken) return [];

    try {
        const res = await fetch("https://slack.com/api/assistant.search.context", {
            method: "POST",
            headers: {
                Authorization: `Bearer ${userToken}`,
                "Content-Type": "application/x-www-form-urlencoded",
            },
            body: new URLSearchParams({
                query: idea,
                content_types: "messages",
                channel_types: "public_channel",
            }),
        });

        const data = (await res.json()) as {
            ok: boolean;
            error?: string;
            results?: { messages?: SlackSearchMessage[] };
        };

        if (!data.ok) {
            console.error("[searchSlackHistory] Slack API returned an error:", data.error);
            return [];
        }

        const messages = data.results?.messages ?? [];

        return messages

            .filter((m) => !m.is_author_bot && m.content && m.permalink)
            .slice(0, 4)
            .map((m) => ({
                title: `Internal Slack discussion in #${m.channel_name ?? "unknown-channel"}`,
                url: m.permalink!,
                summary: cleanSlackMrkdwn(m.content!).slice(0, 200),
            }));
    } catch (err) {
        console.error("[searchSlackHistory] Request failed:", err);
        return [];
    }
}
