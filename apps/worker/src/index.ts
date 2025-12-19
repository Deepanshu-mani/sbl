import "dotenv/config";
import { Worker } from "bullmq";
import { scrapeWebsite } from "@repo/scrapper/scrape";
import { askAI } from "@repo/ai/askAi";
import { db, tasks } from "@repo/db";
import { redis } from "@repo/queue/redis";
import { eq } from "drizzle-orm";

const getFormattedTime = () => new Date().toISOString();

const worker = new Worker(
  "tasks",
  async (job) => {
    const { taskId, url, question } = job.data;
    const startTime = Date.now();

    try {
      console.log(`\n[${getFormattedTime()}] === Task ${taskId} ===`);
      console.log(`[${getFormattedTime()}] 🔗 URL: ${url}`);
      console.log(`[${getFormattedTime()}] ❓ Question: ${question}`);

      // Update status to PROCESSING
      console.log(
        `[${getFormattedTime()}] ⏳ Updating status to PROCESSING...`,
      );
      await db
        .update(tasks)
        .set({ status: "PROCESSING" })
        .where(eq(tasks.id, taskId));
      console.log(`[${getFormattedTime()}] ✅ Status updated to PROCESSING`);

      // Scrape website
      console.log(`[${getFormattedTime()}] 🌐 Starting website scraping...`);
      const content = await scrapeWebsite(url);
      console.log(
        `\n[${getFormattedTime()}] 📝 SCRAPED CONTENT (first 500 chars):`,
      );
      console.log("=".repeat(80));
      console.log(
        content.substring(0, 500) + (content.length > 500 ? "..." : ""),
      );
      console.log("=".repeat(80));
      console.log(
        `[${getFormattedTime()}] ✅ Successfully scraped ${content.length} characters`,
      );

      // Process with AI
      console.log(
        `\n[${getFormattedTime()}] 🧠 Sending to AI for processing...`,
      );
      const answer = await askAI(content, question);
      console.log(`\n[${getFormattedTime()}] 💬 AI RESPONSE:`);
      console.log("=".repeat(80));
      console.log(answer);
      console.log("=".repeat(80));
      console.log(`[${getFormattedTime()}] ✅ AI processing completed`);

      // Update status to COMPLETED
      console.log(`\n[${getFormattedTime()}] 💾 Saving results to database...`);
      await db
        .update(tasks)
        .set({
          status: "COMPLETED",
          answer,
        })
        .where(eq(tasks.id, taskId));

      const duration = Date.now() - startTime;
      console.log(`[${getFormattedTime()}] 🎉 Task completed in ${duration}ms`);
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : String(err);
      console.error(
        `\n[${getFormattedTime()}] ❌ Task failed with error:`,
        errorMessage,
      );

      if (err instanceof Error && err.stack) {
        console.error(`[${getFormattedTime()}] Stack trace:`, err.stack);
      }

      // Update status to FAILED
      await db
        .update(tasks)
        .set({
          status: "FAILED",
          answer: `Error: ${errorMessage}`,
        })
        .where(eq(tasks.id, taskId));

      console.log(`[${getFormattedTime()}] ❌ Task marked as FAILED`);
    } finally {
      console.log(`\n[${getFormattedTime()}] === End of task ${taskId} ===\n`);
    }
  },
  {
    connection: redis,
    concurrency: 1,
    removeOnComplete: { count: 100 },
    removeOnFail: { count: 100 },
  },
);

// Enhanced worker event listeners
worker.on("ready", () => {
  console.log(`[${getFormattedTime()}] 👷 Worker is ready to process jobs`);
});

worker.on("active", (job) => {
  console.log(`[${getFormattedTime()}] 🔄 Processing job ${job.id}`);
});

worker.on("completed", (job) => {
  console.log(
    `[${getFormattedTime()}] ✅ Job ${job.id} completed successfully`,
  );
});

worker.on("failed", (job, err) => {
  console.error(`[${getFormattedTime()}] ❌ Job failed:`, err.message);
});

worker.on("error", (err) => {
  console.error(`[${getFormattedTime()}] ‼️ Worker error:`, err);
});

process.on("SIGTERM", async () => {
  console.log(
    `\n[${getFormattedTime()}] 🛑 Received SIGTERM. Closing worker gracefully...`,
  );
  await worker.close();
  process.exit(0);
});

console.log(
  `[${getFormattedTime()}] 👂 Worker started and listening for tasks...`,
);
