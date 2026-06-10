// ============================================================
// useMessages - 消息读写
// ============================================================

import { useState, useRef, useCallback } from 'react';
import type { Message, Config } from '@/types';

interface UseMessagesReturn {
  messages: Message[];
  loading: boolean;
  error: string | null;
  load: (sessionId: number) => Promise<void>;
  save: (sessionId: number, role: string, content: string, reasoningContent?: string) => Promise<Message | null>;
  remove: (messageId: number) => Promise<boolean>;
  setMessages: React.Dispatch<React.SetStateAction<Message[]>>;
}

export function useMessages(config: Config): UseMessagesReturn {
  const [messages, setMessages] = useState<Message[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // ref 切断闭包陷阱
  const configRef = useRef(config);
  configRef.current = config;

  const getApiUrl = useCallback(() => {
    return configRef.current.apiUrl || import.meta.env.VITE_API_URL || '';
  }, []);

  /** 加载指定会话的消息 */
  const load = useCallback(async (sessionId: number) => {
    const apiUrl = getApiUrl();
    if (!apiUrl) return;

    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`${apiUrl}/api/sessions/${sessionId}/messages`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json = await res.json();
      const list: Message[] = json.data || [];
      // 按时间正序排列（最早的在前）
      list.sort(
        (a: Message, b: Message) =>
          new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
      );
      setMessages(list);
    } catch (err) {
      setError(err instanceof Error ? err.message : '加载消息失败');
    } finally {
      setLoading(false);
    }
  }, [getApiUrl]);

  /** 保存消息到后端 */
  const save = useCallback(
    async (
      sessionId: number,
      role: string,
      content: string,
      reasoningContent?: string
    ): Promise<Message | null> => {
      const apiUrl = getApiUrl();
      if (!apiUrl) return null;

      setError(null);
      try {
        const body: Record<string, unknown> = { role, content };
        if (reasoningContent !== undefined && reasoningContent !== '') {
          body.reasoning_content = reasoningContent;
        }
        const res = await fetch(`${apiUrl}/api/sessions/${sessionId}/messages`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(body),
        });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const json = await res.json();
        const newMsg: Message = json.data;
        // 函数式 setState 追加
        setMessages(prev => [...prev, newMsg]);
        return newMsg;
      } catch (err) {
        setError(err instanceof Error ? err.message : '保存消息失败');
        return null;
      }
    },
    [getApiUrl]
  );

  /** 删除单条消息 */
  const remove = useCallback(
    async (messageId: number): Promise<boolean> => {
      const apiUrl = getApiUrl();
      if (!apiUrl) return false;

      setError(null);
      try {
        const res = await fetch(`${apiUrl}/api/messages/${messageId}`, {
          method: 'DELETE',
        });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        // 从本地状态移除
        setMessages(prev => prev.filter(m => m.id !== messageId));
        return true;
      } catch (err) {
        setError(err instanceof Error ? err.message : '删除消息失败');
        return false;
      }
    },
    [getApiUrl]
  );

  return { messages, loading, error, load, save, remove, setMessages };
}
