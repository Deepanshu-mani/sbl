// Example: How to use workspace packages in your API

// Import from @repo/db (gets drizzle, pg, schema automatically)
import { db } from "@repo/db";

// Import from @repo/queue (gets bullmq, ioredis automatically)
import { taskQueue } from "@repo/queue";
import { redis } from "@repo/queue";

// Now you can use them without installing those dependencies in this package!

// Example: Query database
async function getUsers() {
  const users = await db.query.users.findMany();
  return users;
}

// Example: Add task to queue
async function addTask(data: any) {
  await taskQueue.add("process-task", data);
}

// Example: Use redis directly
async function cacheData(key: string, value: string) {
  await redis.set(key, value, "EX", 3600);
}

export { getUsers, addTask, cacheData };
