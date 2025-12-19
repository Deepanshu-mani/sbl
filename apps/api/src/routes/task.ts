import { Router } from "express";
import { db, tasks } from "@repo/db";
import { taskQueue } from "@repo/queue/taskQueue";

const router = Router();

// Validation helper
function isValidUrl(url: string): boolean {
  try {
    new URL(url);
    return true;
  } catch {
    return false;
  }
}

router.post("/", async (req, res) => {
  try {
    const { url, question } = req.body;

    // Input validation
    if (!url || typeof url !== "string") {
      return res
        .status(400)
        .json({ error: "URL is required and must be a string" });
    }

    if (!isValidUrl(url)) {
      return res.status(400).json({ error: "Invalid URL format" });
    }

    if (!question || typeof question !== "string") {
      return res
        .status(400)
        .json({ error: "Question is required and must be a string" });
    }

    if (question.length < 5) {
      return res
        .status(400)
        .json({ error: "Question must be at least 5 characters long" });
    }

    if (question.length > 500) {
      return res
        .status(400)
        .json({ error: "Question must be less than 500 characters" });
    }

    const [task] = await db.insert(tasks).values({ url, question }).returning();

    await taskQueue.add("process", {
      taskId: task.id,
      url,
      question,
    });

    res.json(task);
  } catch (error) {
    console.error("Error creating task:", error);
    res.status(500).json({ error: "Failed to create task" });
  }
});

router.get("/:id", async (req, res) => {
  try {
    const task = await db.query.tasks.findFirst({
      where: (t, { eq }) => eq(t.id, req.params.id),
    });

    if (!task) {
      return res.status(404).json({ error: "Task not found" });
    }

    res.json(task);
  } catch (error) {
    console.error("Error fetching task:", error);
    res.status(500).json({ error: "Failed to fetch task" });
  }
});

export default router;
