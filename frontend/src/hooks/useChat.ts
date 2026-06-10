// ============================================================
// useChat - 核心对话逻辑：API调用 + SSE流式解析
// 纯逻辑 hook，不管理任何UI状态
// ============================================================

import { useState, useRef, useCallback } from 'react';
import type { Config } from '@/types';

interface UseChatReturn {
  sendMessage: (
    sessionId: number,
    message: string,
    model: string,
    onDelta: (content: string, reasoning?: string) => void,
    onDone: (fullContent: string, fullReasoning: string) => void
  ) => Promise<void>;
  cancel: () => void;
  streaming: boolean;
  error: string | null;
}

export function useChat(config: Config): UseChatReturn {
  const [streaming, setStreaming] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  // 用ref存储最新配置，避免闭包陷阱
  const configRef = useRef(config);
  configRef.current = config;

  const cancel = useCallback(() => {
    if (abortRef.current) {
      abortRef.current.abort();
      abortRef.current = null;
    }
  }, []);

  const sendMessage = useCallback(
    async (
      sessionId: number,
      message: string,
      model: string,
      onDelta: (content: string, reasoning?: string) => void,
      onDone: (fullContent: string, fullReasoning: string) => void
    ) => {
      const currentConfig = configRef.current;
      const apiUrl = currentConfig.apiUrl || import.meta.env.VITE_API_URL || '';

      if (!apiUrl) {
        setError('API URL 未配置，请在设置中填写');
        return;
      }

      // 取消之前的请求
      cancel();

      setStreaming(true);
      setError(null);

      const abortController = new AbortController();
      abortRef.current = abortController;

      let fullContent = '';
      let fullReasoning = '';

      try {
        const response = await fetch(`${apiUrl}/api/chat`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            session_id: sessionId,
            message,
            model,
            stream: true,
          }),
          signal: abortController.signal,
        });

        if (!response.ok) {
          const errText = await response.text();
          throw new Error(`HTTP ${response.status}: ${errText}`);
        }

        const reader = response.body?.getReader();
        if (!reader) {
          throw new Error('无法获取响应流');
        }

        const decoder = new TextDecoder();
        let buffer = '';

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;

          buffer += decoder.decode(value, { stream: true });

          // 解析 SSE 格式: data: {...}\n\n
          const lines = buffer.split('\n\n');
          buffer = lines.pop() || ''; // 保留不完整的部分

          for (const chunk of lines) {
            const trimmed = chunk.trim();
            if (!trimmed.startsWith('data: ')) continue;

            const dataStr = trimmed.slice(6); // 去掉 "data: " 前缀

            // 流结束标记
            if (dataStr === '[DONE]') {
              setStreaming(false);
              abortRef.current = null;
              onDone(fullContent, fullReasoning);
              return;
            }

            // 解析 JSON delta
            try {
              const delta = JSON.parse(dataStr);
              if (delta.content) {
                fullContent += delta.content;
              }
              if (delta.reasoning_content) {
                fullReasoning += delta.reasoning_content;
              }
              // 每次收到 delta 都回调最新完整内容
              onDelta(fullContent, fullReasoning);
            } catch {
              // JSON 解析失败则忽略该行
            }
          }
        }

        // 流正常结束（未收到 [DONE]）
        setStreaming(false);
        abortRef.current = null;
        onDone(fullContent, fullReasoning);
      } catch (err) {
        if (err instanceof Error && err.name === 'AbortError') {
          // 用户主动取消，不算错误
          setStreaming(false);
          abortRef.current = null;
          onDone(fullContent, fullReasoning);
          return;
        }
        const msg = err instanceof Error ? err.message : '未知错误';
        setError(msg);
        setStreaming(false);
        abortRef.current = null;
        onDone(fullContent, fullReasoning);
      }
    },
    [cancel]
  );

  return { sendMessage, cancel, streaming, error };
}
