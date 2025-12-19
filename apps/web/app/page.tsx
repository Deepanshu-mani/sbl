"use client";

import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import "./styles.css";

export default function Home() {
  const [url, setUrl] = useState("");
  const [question, setQuestion] = useState("");
  const [errors, setErrors] = useState<{ url?: string; question?: string }>({});

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await fetch("http://localhost:4000/tasks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url, question }),
      });

      if (!res.ok) {
        const error = await res.json();
        throw new Error(error.error || "Failed to create task");
      }

      return res.json();
    },
    onSuccess: () => {
      setUrl("");
      setQuestion("");
      setErrors({});
    },
  });

  const validateForm = () => {
    const newErrors: { url?: string; question?: string } = {};

    if (!url) {
      newErrors.url = "URL is required";
    } else {
      try {
        new URL(url);
      } catch {
        newErrors.url = "Please enter a valid URL";
      }
    }

    if (!question) {
      newErrors.question = "Question is required";
    } else if (question.length < 5) {
      newErrors.question = "Question must be at least 5 characters";
    } else if (question.length > 500) {
      newErrors.question = "Question must be less than 500 characters";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (validateForm()) {
      mutation.mutate();
    }
  };

  return (
    <div className="container">
      <div className="card">
        <h1 className="title">🔍 Website Q&A</h1>
        <p className="subtitle">
          Ask questions about any website and get AI-powered answers
        </p>

        <form onSubmit={handleSubmit} className="form">
          <div className="form-group">
            <label htmlFor="url" className="label">
              Website URL
            </label>
            <input
              id="url"
              type="text"
              placeholder="https://example.com"
              value={url}
              onChange={(e) => {
                setUrl(e.target.value);
                setErrors((prev) => ({ ...prev, url: undefined }));
              }}
              className={`input ${errors.url ? "input-error" : ""}`}
              disabled={mutation.isPending}
            />
            {errors.url && <span className="error-text">{errors.url}</span>}
          </div>

          <div className="form-group">
            <label htmlFor="question" className="label">
              Your Question
            </label>
            <textarea
              id="question"
              placeholder="What would you like to know about this website?"
              value={question}
              onChange={(e) => {
                setQuestion(e.target.value);
                setErrors((prev) => ({ ...prev, question: undefined }));
              }}
              className={`textarea ${errors.question ? "input-error" : ""}`}
              rows={4}
              disabled={mutation.isPending}
            />
            {errors.question && (
              <span className="error-text">{errors.question}</span>
            )}
            <span className="char-count">{question.length}/500 characters</span>
          </div>

          <button
            type="submit"
            className="button"
            disabled={mutation.isPending}
          >
            {mutation.isPending ? (
              <>
                <span className="spinner"></span>
                Processing...
              </>
            ) : (
              "Submit Question"
            )}
          </button>

          {mutation.isError && (
            <div className="alert alert-error">
              ❌ {mutation.error?.message || "Something went wrong"}
            </div>
          )}

          {mutation.isSuccess && mutation.data && (
            <div className="alert alert-success">
              ✅ Task created successfully!{" "}
              <a href={`/task/${mutation.data.id}`} className="link">
                View Task →
              </a>
            </div>
          )}
        </form>
      </div>
    </div>
  );
}
