// ============================================================
// useSessions - 会话 CRUD
// ============================================================

import { useState, useRef, useCallback } from 'react';
import type { Session, Config } from '@/types';

interface UseSessionsReturn {
  sessions: Session[];
  loading: boolean;
  error: string | null;
  create: (name?: string) => Promise<Session | null>;
  rename: (id: number, name: string) => Promise<boolean>;
  remove: (id: number) => Promise<boolean>;
  refresh: () => Promise<void>;
}

export function useSessions(config: Config): UseSessionsReturn {
  const [sessions, setSessions] = useState<Session[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // ref 切断闭包陷阱
  const configRef = useRef(config);
  configRef.current = config;

  const getApiUrl = useCallback(() => {
    return configRef.current.apiUrl || import.meta.env.VITE_API_URL || '';
  }, []);

  /** 获取会话列表 */
  const refresh = useCallback(async () => {
    const apiUrl = getApiUrl();
    if (!apiUrl) return;

    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`${apiUrl}/api/sessions`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json = await res.json();
      // 按 updated_at 倒序排列
      const list: Session[] = (json.data || []).sort(
        (a: Session, b: Session) =>
          new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime()
      );
      setSessions(list);
    } catch (err) {
      setError(err instanceof Error ? err.message : '获取会话失败');
    } finally {
      setLoading(false);
    }
  }, [getApiUrl]);

  /** 创建会话 */
  const create = useCallback(
    async (name?: string): Promise<Session | null> => {
      const apiUrl = getApiUrl();
      if (!apiUrl) return null;

      setError(null);
      try {
        const res = await fetch(`${apiUrl}/api/sessions`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name: name || `会话 ${new Date().toLocaleString('zh-CN')}`,
          }),
        });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const json = await res.json();
        const newSession: Session = json.data;
        // 函数式 setState，新会话放最前面
        setSessions(prev => [newSession, ...prev]);
        return newSession;
      } catch (err) {
        setError(err instanceof Error ? err.message : '创建会话失败');
        return null;
      }
    },
    [getApiUrl]
  );

  /** 重命名会话 */
  const rename = useCallback(
    async (id: number, name: string): Promise<boolean> => {
      const apiUrl = getApiUrl();
      if (!apiUrl) return false;

      setError(null);
      try {
        const res = await fetch(`${apiUrl}/api/sessions/${id}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ name }),
        });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        // 更新本地状态
        setSessions(prev =>
          prev.map(s => (s.id === id ? { ...s, name } : s))
        );
        return true;
      } catch (err) {
        setError(err instanceof Error ? err.message : '重命名失败');
        return false;
      }
    },
    [getApiUrl]
  );

  /** 删除会话 */
  const remove = useCallback(
    async (id: number): Promise<boolean> => {
      const apiUrl = getApiUrl();
      if (!apiUrl) return false;

      setError(null);
      try {
        const res = await fetch(`${apiUrl}/api/sessions/${id}`, {
          method: 'DELETE',
        });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        // 从本地状态中移除
        setSessions(prev => prev.filter(s => s.id !== id));
        return true;
      } catch (err) {
        setError(err instanceof Error ? err.message : '删除会话失败');
        return false;
      }
    },
    [getApiUrl]
  );

  return { sessions, loading, error, create, rename, remove, refresh };
}
