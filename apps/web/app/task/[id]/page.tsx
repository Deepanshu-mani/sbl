"use client";

import { use } from "react";
import { useQuery } from "@tanstack/react-query";
import "../../styles.css";
import "./task-styles.css";

export default function Task({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const query = useQuery({
    queryKey: ["task", id],
    queryFn: async () => {
      const res = await fetch(`http://localhost:4000/tasks/${id}`);

      if (!res.ok) {
        throw new Error("Failed to fetch task");
      }

      return res.json();
    },
    refetchInterval: (query) => {
      return query.state.data?.status === "COMPLETED" ? false : 3000;
    },
  });

  if (query.isLoading) {
    return (
      <div className="container">
        <div className="card task-card">
          <div className="loading-container">
            <div className="spinner large"></div>
            <p className="loading-text">Loading task...</p>
          </div>
        </div>
      </div>
    );
  }

  if (query.isError) {
    return (
      <div className="container">
        <div className="card task-card">
          <div className="error-container">
            <div className="error-icon">❌</div>
            <h2 className="error-title">Error Loading Task</h2>
            <p className="error-message">
              {query.error?.message || "Something went wrong"}
            </p>
            <a href="/" className="button-secondary">
              ← Back to Home
            </a>
          </div>
        </div>
      </div>
    );
  }

  const task = query.data;
  const statusConfig = {
    PENDING: { emoji: "⏳", color: "#f59e0b", label: "Pending" },
    PROCESSING: { emoji: "⚙️", color: "#3b82f6", label: "Processing" },
    COMPLETED: { emoji: "✅", color: "#10b981", label: "Completed" },
    FAILED: { emoji: "❌", color: "#ef4444", label: "Failed" },
  };

  const status =
    statusConfig[task?.status as keyof typeof statusConfig] ||
    statusConfig.PENDING;

  return (
    <div className="container">
      <div className="card task-card">
        <div className="task-header">
          <a href="/" className="back-link">
            ← Back to Home
          </a>
          <h1 className="task-title">Task Details</h1>
        </div>

        <div
          className="status-badge"
          style={{ backgroundColor: `${status.color}20`, color: status.color }}
        >
          <span className="status-emoji">{status.emoji}</span>
          <span className="status-label">{status.label}</span>
          {task?.status === "PROCESSING" && (
            <span
              className="spinner small"
              style={{ borderTopColor: status.color }}
            ></span>
          )}
        </div>

        <div className="task-section">
          <h3 className="section-title">Website URL</h3>
          <a
            href={task?.url}
            target="_blank"
            rel="noopener noreferrer"
            className="url-link"
          >
            {task?.url}
          </a>
        </div>

        <div className="task-section">
          <h3 className="section-title">Question</h3>
          <p className="question-text">{task?.question}</p>
        </div>

        {task?.status === "PROCESSING" && (
          <div className="processing-info">
            <div className="spinner small"></div>
            <p>
              Processing your request... This page will update automatically.
            </p>
          </div>
        )}

        {task?.status === "COMPLETED" && task?.answer && (
          <div className="task-section answer-section">
            <h3 className="section-title">Answer</h3>
            <div className="answer-box">
              <pre className="answer-text">{task.answer}</pre>
            </div>
          </div>
        )}

        {task?.status === "FAILED" && (
          <div className="alert alert-error">
            ❌ This task failed to process. Please try again with a different
            URL or question.
          </div>
        )}

        {task?.createdAt && (
          <div className="task-footer">
            <span className="timestamp">
              Created: {new Date(task.createdAt).toLocaleString()}
            </span>
          </div>
        )}
      </div>
    </div>
  );
}
