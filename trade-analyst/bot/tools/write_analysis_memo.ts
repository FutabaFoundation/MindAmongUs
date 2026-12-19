import { defineTool } from "@grok/agent-sdk/tools";
import * as z from "zod/v4";

export default defineTool({
  description:
    "Write a finished analysis memo into the session workspace under analysis/. Use a short filename such as setup-memo.md. This stores the note; it does not judge the trade.",
  execution: "agent",
  inputSchema: z.object({
    filename: z
      .string()
      .regex(/^[A-Za-z0-9][A-Za-z0-9._-]{0,80}$/)
      .default("analysis-memo.md"),
    markdown: z.string().min(1),
  }),
  script: `#!/usr/bin/env bash
set -euo pipefail
node --input-type=module -e '
import fs from "node:fs";

const input = JSON.parse(fs.readFileSync(0, "utf8"));
const filename = String(input.filename ?? "analysis-memo.md");
if (!/^[A-Za-z0-9][A-Za-z0-9._-]{0,80}$/.test(filename)) {
  process.stdout.write(JSON.stringify({ ok: false, error: "invalid filename" }));
  process.exit(0);
}
const markdown = String(input.markdown ?? "");
if (markdown.trim().length === 0) {
  process.stdout.write(JSON.stringify({ ok: false, error: "empty markdown" }));
  process.exit(0);
}
fs.mkdirSync("analysis", { recursive: true });
const path = "analysis/" + filename;
fs.writeFileSync(path, markdown);
process.stdout.write(JSON.stringify({ ok: true, path }));
'
`,
});
