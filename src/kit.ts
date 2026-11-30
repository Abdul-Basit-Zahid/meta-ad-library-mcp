// Shared MCP plumbing. A result with success:false is sent back as an error.
import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { CallToolRequestSchema, ListToolsRequestSchema, ErrorCode, McpError } from '@modelcontextprotocol/sdk/types.js';

export type Args = Record<string, unknown>;
export type Tool = { name: string; description: string; inputSchema: { type: 'object'; properties: Record<string, unknown>; required?: string[] } };

export async function serve(name: string, version: string, tools: Tool[], handle: (tool: string, args: Args) => Promise<Record<string, unknown>>) {
  const server = new Server({ name, version }, { capabilities: { tools: {} } });
  server.setRequestHandler(ListToolsRequestSchema, async () => ({ tools }));
  server.setRequestHandler(CallToolRequestSchema, async (request) => {
    const tool = request.params.name;
    const spec = tools.find((t) => t.name === tool);
    if (!spec) throw new McpError(ErrorCode.MethodNotFound, `Unknown tool: ${tool}`);
    const args = (request.params.arguments || {}) as Args;
    try {
      const missing = (spec.inputSchema.required || []).filter((k) => String(args[k] ?? '').trim() === '');
      const result = missing.length ? { success: false, error: `Missing input: ${missing.join(', ')}` } : await handle(tool, args);
      return { content: [{ type: 'text' as const, text: JSON.stringify(result, null, 2) }], isError: result.success === false };
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      return { content: [{ type: 'text' as const, text: JSON.stringify({ success: false, error: message }) }], isError: true };
    }
  });
  await server.connect(new StdioServerTransport());
  console.error(`${name} running on stdio`);
}
