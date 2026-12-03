#!/usr/bin/env node
import { Command } from "commander";
import chalk from "chalk";
import {
    cmdAdd,
    cmdCheck,
    cmdConfig,
    cmdList,
    cmdLogin,
    cmdLogout,
    cmdTimer,
    cmdUndo,
    cmdWhoami,
    cmdWrapped,
} from "../src/commands.js";
import { runTui } from "../src/tui/app.js";

const program = new Command();

program
    .name("commit")
    .description("Developer-first habit tracker CLI & interactive TUI for Commit")
    .version("1.0.0")
    .action(async () => {
        await runTui();
    });

program
    .command("login")
    .description("Authenticate with email/password or a web CLI token")
    .option("-t, --token <token>", "CLI token generated from Commit web profile")
    .option("-a, --api <url>", "Commit API base URL")
    .action(cmdLogin);

program.command("logout").description("Clear stored CLI credentials").action(cmdLogout);
program.command("whoami").description("Show current authenticated user").action(cmdWhoami);

program
    .command("ls")
    .description("List habits and print your contribution graph")
    .option("--archived", "Show archived habits")
    .action(cmdList);

program
    .command("add <title>")
    .description("Create a new daily habit or one-time task")
    .option("-t, --type <type>", "daily or todo", "daily")
    .option("-c, --category <category>", "Category label", "General")
    .action(cmdAdd);

program
    .command("check <habit>")
    .description("Commit / check in a habit by name or index from `commit ls`")
    .option("-n, --note <note>", "Optional reflection note")
    .action(cmdCheck);

program
    .command("undo <habit>")
    .description("Undo today's commit for a habit")
    .action(cmdUndo);

program
    .command("timer <habit>")
    .description("Start an interactive focus timer for a habit")
    .option("-m, --minutes <minutes>", "Session length in minutes", "25")
    .action(cmdTimer);

program
    .command("wrapped")
    .description("Print Monthly Wrapped summary")
    .option("-m, --month <YYYY-MM>", "Target month (default: current month)")
    .action(cmdWrapped);

program
    .command("config")
    .description("View or update CLI configuration")
    .option("-a, --api <url>", "Set Commit API base URL")
    .action(cmdConfig);

program.parseAsync(process.argv).catch((err) => {
    console.error(chalk.red(err?.message || "Unexpected error"));
    process.exit(1);
});
