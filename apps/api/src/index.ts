import express from "express";
import cors from "cors";
import "dotenv/config";
import taskRoutes from "./routes/task.js";

const app = express();
app.use(cors());
app.use(express.json());

app.use("/tasks", taskRoutes);

app.listen(4000, () => {
  console.log("API running on http://localhost:4000");
});
