// ============================================================
// useSearch - Tavily 搜索 API
// ============================================================

import { useState, useRef, useCallback } from 'react';
import type { Config, SearchResponse } from '@/types';

interface UseSearchReturn {
  search: (query: string, maxResults?: number, searchDepth?: string) => Promise<SearchResponse | null>;
  loading: boolean;
  error: string | null;
  lastResult: SearchResponse | null;
}

export function useSearch(config: Config): UseSearchReturn {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastResult, setLastResult] = useState<SearchResponse | null>(null);

  // ref 切断闭包陷阱
  const configRef = useRef(config);
  configRef.current = config;

  const search = useCallback(
    async (
      query: string,
      maxResults?: number,
      searchDepth?: string
    ): Promise<SearchResponse | null> => {
      const apiUrl =
        configRef.current.apiUrl || import.meta.env.VITE_API_URL || '';
      if (!apiUrl) {
        setError('API URL 未配置');
        return null;
      }

      setLoading(true);
      setError(null);
      try {
        const res = await fetch(`${apiUrl}/api/search`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            query,
            max_results: maxResults ?? 5,
            search_depth: searchDepth ?? 'basic',
          }),
        });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const json: SearchResponse = await res.json();
        setLastResult(json);
        return json;
      } catch (err) {
        const msg = err instanceof Error ? err.message : '搜索失败';
        setError(msg);
        return null;
      } finally {
        setLoading(false);
      }
    },
    []
  );

  return { search, loading, error, lastResult };
}
