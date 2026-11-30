export type Args = Record<string, unknown>;
export type Tool = {
    name: string;
    description: string;
    inputSchema: {
        type: 'object';
        properties: Record<string, unknown>;
        required?: string[];
    };
};
export declare function serve(name: string, version: string, tools: Tool[], handle: (tool: string, args: Args) => Promise<Record<string, unknown>>): Promise<void>;
