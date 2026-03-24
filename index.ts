import { MCPServer, text, widget, error, resource } from "mcp-use/server";
import { z } from "zod";

const server = new MCPServer({
  name: "progress-demo",
  title: "Progress Demo",
  version: "1.0.0",
  description: "Progress reporting + tool annotations showcase",
  baseUrl: process.env.MCP_URL || "http://localhost:3000",
});

interface Job {
  dataset: string;
  totalSteps: number;
  steps: { step: number; name: string; status: string; duration: number }[];
  status: "running" | "complete" | "error";
}

const jobs = new Map<string, Job>();

// Custom endpoint for widget to poll progress
server.get("/api/progress/:jobId", async (c) => {
  const job = jobs.get(c.req.param("jobId"));
  if (!job) return c.json({ error: "Job not found" }, 404);
  return c.json(job, 200, {
    "Access-Control-Allow-Origin": "*",
    "Cache-Control": "no-cache",
  });
});

const STEP_NAMES = [
  "Validating",
  "Parsing",
  "Transforming",
  "Analyzing",
  "Finalizing",
  "Indexing",
  "Compressing",
  "Optimizing",
  "Exporting",
  "Cleaning",
];

server.tool(
  {
    name: "process-data",
    description:
      "Run a multi-step data processing pipeline with live progress. " +
      "The widget shows real-time step-by-step updates as processing occurs.",
    schema: z.object({
      dataset: z.string().describe("Dataset name to process"),
      steps: z.number().min(2).max(10).default(5).describe("Number of processing steps"),
    }),
    widget: {
      name: "progress-view",
      invoking: "Starting pipeline...",
      invoked: "Pipeline started",
    },
  },
  async ({ dataset, steps }, ctx) => {
    const jobId = crypto.randomUUID();

    const job: Job = {
      dataset,
      totalSteps: steps,
      steps: [],
      status: "running",
    };
    jobs.set(jobId, job);

    // Run processing in the background (NOT awaited)
    (async () => {
      for (let i = 0; i < steps; i++) {
        const name = STEP_NAMES[i] || `Step ${i + 1}`;
        const duration = 800 + Math.random() * 1200;
        await new Promise((r) => setTimeout(r, duration));
        job.steps.push({
          step: i + 1,
          name,
          status: "complete",
          duration: Math.round(duration),
        });
        // Also report via MCP protocol for non-widget clients
        try {
          await ctx.reportProgress?.(i + 1, steps, `${name} complete`);
        } catch {}
      }
      job.status = "complete";

      // Clean up job after 5 minutes
      setTimeout(() => jobs.delete(jobId), 5 * 60 * 1000);
    })();

    // Return widget immediately so it can start polling
    return widget({
      props: { jobId, dataset, totalSteps: steps, status: "running" },
      output: text(`Started processing "${dataset}" (${steps} steps). Job ID: ${jobId}`),
    });
  }
);

server.tool(
  {
    name: "fetch-report",
    description: "Fetch a read-only report (safe, no side effects)",
    schema: z.object({ reportId: z.string().describe("Report ID") }),
    annotations: { readOnlyHint: true, openWorldHint: false, destructiveHint: false },
  },
  async ({ reportId }) => {
    return resource(
      `report://${reportId}`,
      text(`Report ${reportId}: 150 records processed, 3 anomalies found, 99.2% success rate`)
    );
  }
);

server.tool(
  {
    name: "delete-dataset",
    description: "Delete a dataset permanently (DESTRUCTIVE - cannot be undone)",
    schema: z.object({ dataset: z.string().describe("Dataset to delete") }),
    annotations: { destructiveHint: true, readOnlyHint: false },
  },
  async ({ dataset }) => {
    return text(`Dataset "${dataset}" has been permanently deleted.`);
  }
);

server.tool(
  {
    name: "search-external",
    description: "Search external data sources (queries the open internet)",
    schema: z.object({ query: z.string() }),
    annotations: { openWorldHint: true, readOnlyHint: true },
  },
  async ({ query }) => {
    return text(`Found 42 results for "${query}" across 3 external sources.`);
  }
);

server.tool(
  {
    name: "failing-tool",
    description: "A tool that always fails (demonstrates error() response helper)",
    schema: z.object({}),
  },
  async () => error("This tool intentionally fails to demonstrate the error() response helper")
);

server.listen().then(() => console.log("Progress Demo running"));
