export {};

export type AgentInfo = { enabled: boolean; command: string; script: string; platform: string };
export type AgentRequest = { id: number; method: string; params: Record<string, unknown> };
export type AgentTarget = { id: string; name: string; found: boolean; connected: boolean };

declare global {
  interface Window {
    EXCALIDRAW_ASSET_PATH: string;
    desktop?: {
      onOpenFile: (callback: (name: string, contents: string) => void) => () => void;
      agentInfo: () => Promise<AgentInfo>;
      setAgentAccess: (enabled: boolean) => Promise<AgentInfo>;
      agentTargets: () => Promise<AgentTarget[]>;
      connectAgent: (id: string) => Promise<{ ok: boolean; message: string }>;
      onAgentRequest: (callback: (request: AgentRequest) => void) => () => void;
      agentReply: (id: number, result: { text?: string; error?: string }) => void;
      readFile: (path: string) => Promise<{ dataURL: string; mimeType: string; text: string }>;
      writeExport: (name: string, data: string | Uint8Array) => Promise<string>;
      writePdf: (name: string, svg: string, width: number, height: number) => Promise<string>;
      saveExport: (name: string, text: string) => Promise<boolean>;
      savePdf: (name: string, svg: string, width: number, height: number) => Promise<boolean>;
    };
  }
}
