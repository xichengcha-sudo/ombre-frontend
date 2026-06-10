// ============================================================
// useSettings - 系统设置读写
// ============================================================

import { useState, useRef, useCallback } from 'react';
import type { Settings, Config } from '@/types';

interface UseSettingsReturn {
  settings: Settings | null;
  loading: boolean;
  error: string | null;
  load: () => Promise<void>;
  update: (partial: Partial<Settings>) => Promise<boolean>;
}

export function useSettings(config: Config): UseSettingsReturn {
  const [settings, setSettings] = useState<Settings | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // ref 切断闭包陷阱
  const configRef = useRef(config);
  configRef.current = config;

  const getApiUrl = useCallback(() => {
    return configRef.current.apiUrl || import.meta.env.VITE_API_URL || '';
  }, []);

  /** 获取设置 */
  const load = useCallback(async () => {
    const apiUrl = getApiUrl();
    if (!apiUrl) return;

    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`${apiUrl}/api/settings`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json = await res.json();
      setSettings(json.data);
    } catch (err) {
      setError(err instanceof Error ? err.message : '获取设置失败');
    } finally {
      setLoading(false);
    }
  }, [getApiUrl]);

  /** 更新设置 */
  const update = useCallback(
    async (partial: Partial<Settings>): Promise<boolean> => {
      const apiUrl = getApiUrl();
      if (!apiUrl) return false;

      setError(null);
      try {
        const res = await fetch(`${apiUrl}/api/settings`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(partial),
        });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const json = await res.json();
        setSettings(json.data);
        return true;
      } catch (err) {
        setError(err instanceof Error ? err.message : '更新设置失败');
        return false;
      }
    },
    [getApiUrl]
  );

  return { settings, loading, error, load, update };
}
