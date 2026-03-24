import { McpUseProvider, useWidget, type WidgetMetadata } from "mcp-use/react";
import React, { useEffect, useRef, useState } from "react";
import "../styles.css";
import { propSchema, type ProgressViewProps } from "./types";

export const widgetMetadata: WidgetMetadata = {
  description: "Live progress view for multi-step data pipelines",
  props: propSchema,
  exposeAsTool: false,
  metadata: {
    prefersBorder: true,
    invoking: "Starting pipeline...",
    invoked: "Pipeline started",
  },
};

interface Step {
  step: number;
  name: string;
  status: string;
  duration: number;
}

interface JobData {
  dataset: string;
  totalSteps: number;
  steps: Step[];
  status: "running" | "complete" | "error";
}

function Skeleton() {
  return (
    <div className="p-5 space-y-4 animate-pulse bg-white dark:bg-gray-950">
      <div className="h-4 w-48 rounded bg-gray-200 dark:bg-gray-700" />
      <div className="h-3 w-full rounded-full bg-gray-200 dark:bg-gray-700" />
      <div className="space-y-3 pt-2">
        {[1, 2, 3].map((i) => (
          <div key={i} className="flex items-center gap-3">
            <div className="h-7 w-7 rounded-full bg-gray-200 dark:bg-gray-700 shrink-0" />
            <div className="flex-1 h-3 rounded bg-gray-200 dark:bg-gray-700" />
            <div className="h-3 w-12 rounded bg-gray-200 dark:bg-gray-700 shrink-0" />
          </div>
        ))}
      </div>
    </div>
  );
}

function StatusBadge({ status }: { status: string }) {
  const isComplete = status === "complete";
  const isError = status === "error";
  const isRunning = status === "running";

  const colorClass = isComplete
    ? "bg-emerald-50 dark:bg-emerald-500/10 text-emerald-700 dark:text-emerald-400"
    : isError
      ? "bg-red-50 dark:bg-red-500/10 text-red-700 dark:text-red-400"
      : "bg-blue-50 dark:bg-blue-500/10 text-blue-700 dark:text-blue-400";

  const dotClass = isComplete
    ? "bg-emerald-500"
    : isError
      ? "bg-red-500"
      : "bg-blue-500";

  return (
    <span
      className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-medium uppercase tracking-wider ${colorClass}`}
    >
      <span
        className={`w-1.5 h-1.5 rounded-full ${dotClass} ${isRunning ? "animate-pulse" : ""}`}
      />
      {status}
    </span>
  );
}

function StepRow({ step, index }: { step: Step; index: number }) {
  return (
    <div
      className="flex items-center gap-3 py-2 px-3 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-800/50 transition-colors"
      style={{
        animation: `fadeSlideIn 0.3s ease-out ${index * 80}ms both`,
      }}
    >
      <span className="flex items-center justify-center w-7 h-7 rounded-full bg-emerald-100 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 text-xs font-bold tabular-nums shrink-0">
        {step.step}
      </span>
      <span className="flex-1 text-sm font-medium text-gray-800 dark:text-gray-200 truncate">
        {step.name}
      </span>
      <StatusBadge status={step.status} />
      <span className="text-xs text-gray-400 dark:text-gray-500 tabular-nums w-16 text-right shrink-0">
        {step.duration}ms
      </span>
    </div>
  );
}

const ProgressView: React.FC = () => {
  const { props, isPending, mcp_url } = useWidget<ProgressViewProps>();
  const [job, setJob] = useState<JobData | null>(null);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    if (!props?.jobId || !mcp_url) return;

    const poll = async () => {
      try {
        const res = await fetch(`${mcp_url}/api/progress/${props.jobId}`);
        if (!res.ok) return;
        const data: JobData = await res.json();
        setJob(data);

        if (data.status === "complete" || data.status === "error") {
          if (intervalRef.current) {
            clearInterval(intervalRef.current);
            intervalRef.current = null;
          }
        }
      } catch {}
    };

    poll();
    intervalRef.current = setInterval(poll, 500);

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
    };
  }, [props?.jobId, mcp_url]);

  if (isPending || !props) {
    return (
      <McpUseProvider autoSize>
        <Skeleton />
      </McpUseProvider>
    );
  }

  const { dataset, totalSteps } = props;
  const steps = job?.steps ?? [];
  const status = job?.status ?? "running";
  const completedCount = steps.filter((s) => s.status === "complete").length;
  const percentage = Math.round((completedCount / totalSteps) * 100);
  const totalDuration = steps.reduce((sum, s) => sum + s.duration, 0);
  const isComplete = status === "complete";
  const isError = status === "error";

  return (
    <McpUseProvider autoSize>
      <style>{`
        @keyframes fadeSlideIn {
          from { opacity: 0; transform: translateY(6px); }
          to { opacity: 1; transform: translateY(0); }
        }
        @keyframes checkPop {
          0% { transform: scale(0); }
          60% { transform: scale(1.2); }
          100% { transform: scale(1); }
        }
      `}</style>

      <div className="flex flex-col bg-white dark:bg-gray-950">
        {/* Header */}
        <div className="px-4 py-3 border-b border-gray-200 dark:border-gray-700">
          <div className="flex items-center justify-between mb-2.5">
            <div className="flex items-center gap-2.5">
              {isComplete ? (
                <span
                  className="flex items-center justify-center w-6 h-6 rounded-full bg-emerald-100 dark:bg-emerald-500/15"
                  style={{ animation: "checkPop 0.4s ease-out" }}
                >
                  <svg
                    className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                    strokeWidth={3}
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M5 13l4 4L19 7"
                    />
                  </svg>
                </span>
              ) : isError ? (
                <span className="flex items-center justify-center w-6 h-6 rounded-full bg-red-100 dark:bg-red-500/15">
                  <svg
                    className="w-3.5 h-3.5 text-red-600 dark:text-red-400"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                    strokeWidth={3}
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M6 18L18 6M6 6l12 12"
                    />
                  </svg>
                </span>
              ) : (
                <span className="h-5 w-5 rounded-full border-2 border-blue-500 border-t-transparent animate-spin" />
              )}
              <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                {dataset}
              </h3>
            </div>
            <div className="flex items-center gap-3">
              <StatusBadge status={status} />
              <span className="text-xs text-gray-500 dark:text-gray-400 tabular-nums">
                {completedCount}/{totalSteps} steps
              </span>
              {isComplete && (
                <span className="text-xs text-gray-400 dark:text-gray-500 tabular-nums">
                  {(totalDuration / 1000).toFixed(1)}s total
                </span>
              )}
            </div>
          </div>

          {/* Progress bar */}
          <div className="w-full h-2 rounded-full bg-gray-100 dark:bg-gray-800 overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-500 ease-out ${
                isComplete
                  ? "bg-emerald-500"
                  : isError
                    ? "bg-red-500"
                    : "bg-blue-500"
              }`}
              style={{ width: `${percentage}%` }}
            />
          </div>
          <div className="flex items-center justify-between mt-1.5">
            <span
              className={`text-xs font-medium ${
                isComplete
                  ? "text-emerald-600 dark:text-emerald-400"
                  : isError
                    ? "text-red-600 dark:text-red-400"
                    : "text-blue-600 dark:text-blue-400"
              }`}
            >
              {percentage}%
            </span>
            <span
              className={`text-[10px] font-medium uppercase tracking-wider ${
                isComplete
                  ? "text-emerald-600 dark:text-emerald-400"
                  : isError
                    ? "text-red-600 dark:text-red-400"
                    : "text-blue-600 dark:text-blue-400"
              }`}
            >
              {isComplete
                ? "Pipeline complete"
                : isError
                  ? "Pipeline failed"
                  : "Processing..."}
            </span>
          </div>
        </div>

        {/* Steps list */}
        <div className="px-2 py-2 space-y-0.5 max-h-[360px] overflow-y-auto">
          {steps.map((step, i) => (
            <StepRow key={step.step} step={step} index={i} />
          ))}
          {steps.length === 0 && !isComplete && !isError && (
            <div className="flex items-center justify-center py-6 text-xs text-gray-400 dark:text-gray-500">
              <span className="h-4 w-4 rounded-full border-2 border-gray-300 dark:border-gray-600 border-t-transparent animate-spin mr-2" />
              Waiting for first step...
            </div>
          )}
        </div>

        {/* Footer summary */}
        {isComplete && steps.length > 0 && (
          <div
            className="px-4 py-2.5 border-t border-gray-200 dark:border-gray-700 flex items-center justify-between"
            style={{ animation: "fadeSlideIn 0.3s ease-out 0.2s both" }}
          >
            <span className="text-xs text-gray-500 dark:text-gray-400">
              Avg step time:{" "}
              <span className="font-medium text-gray-700 dark:text-gray-300 tabular-nums">
                {Math.round(totalDuration / steps.length)}ms
              </span>
            </span>
            <span className="text-xs text-gray-500 dark:text-gray-400">
              Fastest:{" "}
              <span className="font-medium text-gray-700 dark:text-gray-300 tabular-nums">
                {Math.min(...steps.map((s) => s.duration))}ms
              </span>
              {" · "}
              Slowest:{" "}
              <span className="font-medium text-gray-700 dark:text-gray-300 tabular-nums">
                {Math.max(...steps.map((s) => s.duration))}ms
              </span>
            </span>
          </div>
        )}
      </div>
    </McpUseProvider>
  );
};

export default ProgressView;
