import { z } from "zod";

export const propSchema = z.object({
  jobId: z.string().describe("Job ID for progress polling"),
  dataset: z.string(),
  totalSteps: z.number(),
  status: z.string(),
});

export type ProgressViewProps = z.infer<typeof propSchema>;
