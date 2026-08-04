import { MCPServer } from "mcp-use";
import { z } from "zod";

const server = new MCPServer({
  name: "progress-demo",
  title: "Progress Demo",
  version: "2.0.0",
  description: "Long-running tool progress and error handling showcase",
});

interface Job {
  dataset: string;
  totalSteps: number;
  steps: { step: number; name: string; status: string; duration: number }[];
  status: "running" | "complete" | "error";
}

const jobs = new Map<string, Job>();

server.get("/api/progress/:jobId", (context) => {
  const job = jobs.get(context.req.param("jobId"));
  if (job === undefined) return context.json({ error: "Job not found" }, 404);
  return context.json(job, 200, {
    "Access-Control-Allow-Origin": "*",
    "Cache-Control": "no-cache",
  });
});

const stepNames = [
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

const processDataOutputSchema = z.object({
  jobId: z.string(),
  dataset: z.string(),
  totalSteps: z.number(),
  status: z.literal("running"),
  serverOrigin: z.string().url(),
});

export const processData = server.tool(
  {
    name: "process-data",
    description:
      "Run a multi-step data processing pipeline with live progress. The view shows step-by-step updates as processing occurs.",
    inputSchema: z.object({
      dataset: z.string().describe("Dataset name to process"),
      steps: z.number().min(2).max(10).default(5).describe("Number of processing steps"),
    }),
    outputSchema: processDataOutputSchema,
    view: {
      name: "progress-view",
      description: "Live progress view for multi-step data pipelines",
      prefersBorder: true,
    },
  },
  async ({ dataset, steps }, context) => {
    const jobId = crypto.randomUUID();
    const job: Job = { dataset, totalSteps: steps, steps: [], status: "running" };
    jobs.set(jobId, job);

    // The View polls the request-independent job state. v2 progress
    // notifications are request-scoped and cannot outlive this tool response.
    void (async () => {
      for (let index = 0; index < steps; index += 1) {
        const name = stepNames[index] ?? `Step ${index + 1}`;
        const duration = 800 + Math.random() * 1200;
        await new Promise((resolve) => setTimeout(resolve, duration));
        job.steps.push({
          step: index + 1,
          name,
          status: "complete",
          duration: Math.round(duration),
        });
      }
      job.status = "complete";
      setTimeout(() => jobs.delete(jobId), 5 * 60 * 1000);
    })();

    const data = {
      jobId,
      dataset,
      totalSteps: steps,
      status: "running" as const,
      serverOrigin: new URL(context.request?.raw.url ?? "http://localhost:3000").origin,
    };
    return {
      content: [
        {
          type: "text",
          text: `Started processing "${dataset}" (${steps} steps). Job ID: ${jobId}`,
        },
      ],
      structuredContent: data,
    };
  },
);

export const fetchReport = server.tool(
  {
    name: "fetch-report",
    description: "Fetch a read-only report (safe, no side effects)",
    inputSchema: z.object({ reportId: z.string().describe("Report ID") }),
    outputSchema: z.object({ reportId: z.string(), summary: z.string() }),
    annotations: { readOnlyHint: true, openWorldHint: false, destructiveHint: false },
  },
  async ({ reportId }) => {
    const summary = `Report ${reportId}: 150 records processed, 3 anomalies found, 99.2% success rate`;
    const data = { reportId, summary };
    return { content: [{ type: "text", text: summary }], structuredContent: data };
  },
);

export const deleteDataset = server.tool(
  {
    name: "delete-dataset",
    description: "Delete a dataset permanently (DESTRUCTIVE - cannot be undone)",
    inputSchema: z.object({ dataset: z.string().describe("Dataset to delete") }),
    outputSchema: z.object({ dataset: z.string(), deleted: z.literal(true) }),
    annotations: { destructiveHint: true, readOnlyHint: false },
  },
  async ({ dataset }) => {
    const data = { dataset, deleted: true as const };
    return {
      content: [{ type: "text", text: `Dataset "${dataset}" has been permanently deleted.` }],
      structuredContent: data,
    };
  },
);

export const searchExternal = server.tool(
  {
    name: "search-external",
    description: "Search external data sources (queries the open internet)",
    inputSchema: z.object({ query: z.string() }),
    outputSchema: z.object({ query: z.string(), resultCount: z.number() }),
    annotations: { openWorldHint: true, readOnlyHint: true },
  },
  async ({ query }) => {
    const data = { query, resultCount: 42 };
    return {
      content: [{ type: "text", text: `Found ${data.resultCount} results for "${query}" across 3 external sources.` }],
      structuredContent: data,
    };
  },
);

export const failingTool = server.tool(
  {
    name: "failing-tool",
    description: "A tool that always fails to demonstrate an MCP error response",
    inputSchema: z.object({}),
  },
  async () => ({
    content: [
      { type: "text", text: "This tool intentionally fails to demonstrate error handling." },
    ],
    isError: true,
  }),
);

export default server;
