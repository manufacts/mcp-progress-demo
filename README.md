# Progress Demo — Progress reporting and notifications

<p>
  <a href="https://github.com/mcp-use/mcp-use">Built with <b>mcp-use</b></a>
  &nbsp;
  <a href="https://github.com/mcp-use/mcp-use">
    <img src="https://img.shields.io/github/stars/mcp-use/mcp-use?style=social" alt="mcp-use stars">
  </a>
</p>

Showcase of a v2 MCP App View with live progress polling, tool annotations, and MCP error handling patterns.

![Progress Demo](./repo-assets/demo.gif)

## Try it now

Connect to the hosted instance:

```
https://crimson-river-pzsz1.run.mcp-use.com/mcp
```

Or open the [Inspector](https://inspector.manufact.com/inspector?autoConnect=https%3A%2F%2Fcrimson-river-pzsz1.run.mcp-use.com%2Fmcp) to test it interactively.

### Setup on ChatGPT

1. Open **Settings** > **Apps and Connectors** > **Advanced Settings** and enable **Developer Mode**
2. Go to **Connectors** > **Create**, name it "Progress Demo", paste the URL above
3. In a new chat, click **+** > **More** and select the Progress Demo connector

### Setup on Claude

1. Open **Settings** > **Connectors** > **Add custom connector**
2. Paste the URL above and save

## Features

- **Progress View** — request-independent job state powers a live progress bar
- **Tool annotations** — safe, destructive, and open-world hints remain visible to clients
- **Error handling** — `isError` MCP result demonstrated by `failing-tool`

## Tools

| Tool | Description |
|------|-------------|
| `process-data` | Long-running task with a live progress View |
| `fetch-report` | Fetch a read-only report |
| `delete-dataset` | Demonstrate a destructive action annotation |
| `search-external` | Demonstrate an open-world read-only annotation |
| `failing-tool` | Intentionally failing tool to demonstrate error handling |

## Available View

| View | Preview |
|--------|---------|
| `progress-view` | <img src="./repo-assets/widget-progress-tracker.png" width="500" /> |

## Local development

```bash
git clone https://github.com/mcp-use/mcp-progress-demo.git
cd mcp-progress-demo
npm install
npm run dev
```

## Deploy

```bash
npx mcp-use deploy
```

## Built with

- [mcp-use](https://github.com/mcp-use/mcp-use) — MCP server framework

## License

MIT
