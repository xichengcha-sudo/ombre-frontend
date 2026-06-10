// ============================================================
// Ombre Console - TypeScript 类型定义
// ============================================================

/** 会话 */
export interface Session {
  id: number;
  name: string;
  created_at: string;
  updated_at: string;
}

/** 消息 */
export interface Message {
  id: number;
  session_id: number;
  role: 'user' | 'assistant' | 'system' | 'tool';
  content: string;
  created_at: string;
  visible: boolean;
  reasoning_content?: string;
}

/** 记忆摘要 */
export interface Memory {
  id: number;
  summary: string;
  timestamp: string;
  conversation_id: string | null;
  metadata: Record<string, unknown>;
}

/** 系统设置 */
export interface Settings {
  id: number;
  system_prompt: string;
  temperature: number;
  max_context_rounds: number;
  compress_threshold: number;
  compress_keep_rounds: number;
  max_reply_tokens: number;
  updated_at: string;
}

/** 模型配置 */
export interface ModelConfig {
  id: string;
  name: string;
  endpoint: 'openrouter' | 'deepseek' | 'custom';
  model: string;
}

/** 本地存储配置 */
export interface Config {
  apiUrl: string;
  apiKey: string;
  selectedModelId: string;
  models: ModelConfig[];
  searchEnabled: boolean;
  sidebarOpen: boolean;
}

/** 搜索结果 */
export interface SearchResult {
  title: string;
  url: string;
  content: string;
  score: number;
}

/** 搜索结果完整响应 */
export interface SearchResponse {
  query: string;
  answer: string;
  results: SearchResult[];
}

/** MCP 服务器状态 */
export interface MCPServerStatus {
  connected: boolean;
  url: string;
  tools: string[];
}

/** MCP 整体状态 */
export interface MCPStatus {
  connected: number;
  total: number;
  servers: Record<string, MCPServerStatus>;
}

/** SSE 流式响应数据 */
export interface SSEDelta {
  content?: string;
  reasoning_content?: string;
}
