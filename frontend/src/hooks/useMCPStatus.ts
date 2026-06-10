// ============================================================
// useMCPStatus - MCP 状态查询
// ============================================================

import { useState, useRef, useCallback } from 'react';
import type { Config, MCPStatus } from '@/types';

interface UseMCPStatusReturn {
  status: MCPStatus | null;
  loading: boolean;
  error: string | null;
  refresh: () => Promise<void>;
}

export function useMCPStatus(config: Config): UseMCPStatusReturn {
  const [status, setStatus] = useState<MCPStatus | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // ref 切断闭包陷阱
  const configRef = useRef(config);
  configRef.current = config;

  const refresh = useCallback(async () => {
    const apiUrl = configRef.current.apiUrl || import.meta.env.VITE_API_URL || '';
    if (!apiUrl) return;

    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`${apiUrl}/api/mcp/status`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json = await res.json();
      setStatus(json.data);
    } catch (err) {
      setError(err instanceof Error ? err.message : '获取 MCP 状态失败');
    } finally {
      setLoading(false);
    }
  }, []);

  return { status, loading, error, refresh };
}
