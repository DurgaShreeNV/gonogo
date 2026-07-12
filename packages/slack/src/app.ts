import "dotenv/config";
import { App } from "@slack/bolt";
import { handleGonogoCommand } from "./handlers.js";

const { SLACK_BOT_TOKEN, SLACK_APP_TOKEN, SLACK_SIGNING_SECRET, ANTHROPIC_API_KEY } = process.env;

for (const [name, value] of Object.entries({
    SLACK_BOT_TOKEN,
    SLACK_APP_TOKEN,
    SLACK_SIGNING_SECRET,
    ANTHROPIC_API_KEY,
})) {
    if (!value) {
        throw new Error(`Missing required environment variable: ${name}`);
    }
}

const app = new App({
    token: SLACK_BOT_TOKEN,
    appToken: SLACK_APP_TOKEN,
    signingSecret: SLACK_SIGNING_SECRET,
    socketMode: true,
});

app.command("/gonogo", handleGonogoCommand);

(async () => {
    await app.start();
    console.log("⚡️ GoNoGo is running (Socket Mode)");
})();
