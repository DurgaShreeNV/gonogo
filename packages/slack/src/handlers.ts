import type { AllMiddlewareArgs, SlackCommandMiddlewareArgs } from "@slack/bolt";
import {
    evaluateIdea,
    generateRedTeam,
    generateDecisionRecord,
    formatRiskMemoForSlack,
    formatRedTeamForSlack,
    formatDecisionRecordAsFile,
} from "@gonogo/core";
import { setState, getState, clearState } from "./state.js";

type CommandArgs = SlackCommandMiddlewareArgs & AllMiddlewareArgs;

export async function handleGonogoCommand({ command, ack, respond, client }: CommandArgs) {
    await ack();

    const channelId = command.channel_id;
    const text = command.text?.trim() ?? "";
    const [subcommand, ...rest] = text.split(/\s+/);

    if (text.length === 0) {
        await respond(
            "Usage:\n" +
                "`/gonogo <idea>` — Stage 1: evaluate an idea and get a risk memo\n" +
                "`/gonogo redteam` — Stage 2: simulate competitor/customer/investor/security critiques\n" +
                "`/gonogo approve` or `/gonogo reject` — Stage 3: freeze the decision and generate a record",
        );
        return;
    }

    if (subcommand.toLowerCase() === "redteam") {
        await handleRedTeam(channelId, respond);
        return;
    }

    if (["approve", "reject"].includes(subcommand.toLowerCase())) {
        await handleFreeze(
            channelId,
            subcommand.toLowerCase() === "approve" ? "APPROVED" : "REJECTED",
            command.user_name ?? command.user_id,
            client,
            respond,
        );
        return;
    }

    await handleEvaluate(channelId, text, respond, client);
}

async function handleEvaluate(
    channelId: string,
    idea: string,
    respond: CommandArgs["respond"],
    client: CommandArgs["client"],
) {
    await respond(`:mag: Evaluating idea: _"${idea}"_ — pulling real-world evidence now...`);

    try {
        const memo = await evaluateIdea(idea, process.env.SLACK_USER_TOKEN);

        
        const posted = await client.chat.postMessage({
            channel: channelId,
            text: formatRiskMemoForSlack(memo),
            unfurl_links: false,
        });

        if (posted.ts) {
            setState(channelId, {
                idea,
                evidence: memo.evidence,
                rootTs: posted.ts,
                decided: false,
            });
        }
    } catch (err) {
        await respond(`:warning: Couldn't evaluate that idea: ${errorMessage(err)}`);
    }
}

async function handleRedTeam(channelId: string, respond: CommandArgs["respond"]) {
    const state = getState(channelId);
    if (!state) {
        await respond(
            "No active idea in this channel yet. Run `/gonogo <idea>` first, then `/gonogo redteam`.",
        );
        return;
    }

    await respond(":crossed_swords: Running Red Team mode...");

    try {
        
        const report = await generateRedTeam(state.idea, state.evidence);
        await respond({
            text: formatRedTeamForSlack(report),
            response_type: "in_channel",
        });
    } catch (err) {
        await respond(`:warning: Red Team mode failed: ${errorMessage(err)}`);
    }
}

async function handleFreeze(
    channelId: string,
    decision: "APPROVED" | "REJECTED",
    decidedBy: string,
    client: CommandArgs["client"],
    respond: CommandArgs["respond"],
) {
    const state = getState(channelId);
    if (!state) {
        await respond("No active idea in this channel to freeze. Run `/gonogo <idea>` first.");
        return;
    }

    await respond(":snowflake: Freezing decision and building the record...");

    try {
        const threadText = await fetchThreadText(client, channelId, state.rootTs);
        const record = await generateDecisionRecord(state.idea, threadText, decision, decidedBy);
        const fileContent = formatDecisionRecordAsFile(record);

        
        await client.files.uploadV2({
            channel_id: channelId,
            filename: `gonogo-decision-${Date.now()}.txt`,
            content: fileContent,
            initial_comment: `:checkered_flag: *Decision frozen: ${decision}* — "${state.idea}"\nFull record attached below.`,
        });

        clearState(channelId);
    } catch (err) {
        await respond(`:warning: Couldn't freeze the decision: ${errorMessage(err)}`);
    }
}

async function fetchThreadText(
    client: CommandArgs["client"],
    channelId: string,
    rootTs: string,
): Promise<string> {
    const replies = await client.conversations.replies({ channel: channelId, ts: rootTs });
    const messages = replies.messages ?? [];
    return messages
        .map((m) => m.text ?? "")
        .filter(Boolean)
        .join("\n");
}

function errorMessage(err: unknown): string {
    return err instanceof Error ? err.message : String(err);
}
