import { Command } from "commander";
import {
    evaluateIdea,
    generateRedTeam,
    formatRiskMemoForSlack,
    formatRedTeamForSlack,
} from "@gonogo/core";

const program = new Command();

program
    .name("gonogo")
    .description("GoNoGo CLI — argue the counter-case before you commit to an idea");

program
    .command("evaluate")
    .description("Stage 1: Evaluate an idea and generate a risk memo")
    .argument("<idea>", "The idea or proposal to evaluate")
    .action(async (idea: string) => {
        try {
            const memo = await evaluateIdea(idea);
            console.log("\n" + formatRiskMemoForSlack(memo).replace(/\*/g, "") + "\n");
            console.log(`Verdict: ${memo.verdict}`);
        } catch (err) {
            console.error(err instanceof Error ? err.message : err);
            process.exit(1);
        }
    });

program
    .command("redteam")
    .description("Stage 2: Simulate competitor/customer/investor/security critiques")
    .argument("<idea>", "The idea or proposal to red-team")
    .action(async (idea: string) => {
        try {
            const report = await generateRedTeam(idea);
            console.log("\n" + formatRedTeamForSlack(report).replace(/\*/g, "") + "\n");
        } catch (err) {
            console.error(err instanceof Error ? err.message : err);
            process.exit(1);
        }
    });

program.parseAsync(process.argv);
