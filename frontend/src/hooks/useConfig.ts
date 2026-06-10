// ============================================================
// useConfig - localStorage 配置读写
// ============================================================

import { useState, useCallback, useEffect } from 'react';
import type { Config } from '@/types';

const STORAGE_KEY = 'ombre_config';

// 默认预填的模型列表
const DEFAULT_MODELS = [
  { id: 'deepseek-chat', name: 'DeepSeek Chat', endpoint: 'deepseek' as const, model: 'deepseek-chat' },
  { id: 'deepseek-reasoner', name: 'DeepSeek R1', endpoint: 'deepseek' as const, model: 'deepseek-reasoner' },
  { id: 'openrouter-claude', name: 'Claude 3.5 Sonnet', endpoint: 'openrouter' as const, model: 'anthropic/claude-3.5-sonnet' },
  { id: 'openrouter-gpt4', name: 'GPT-4o', endpoint: 'openrouter' as const, model: 'openai/gpt-4o' },
  { id: 'openrouter-gemini', name: 'Gemini Pro', endpoint: 'openrouter' as const, model: 'google/gemini-pro' },
];

const DEFAULT_CONFIG: Config = {
  apiUrl: '',
  apiKey: '',
  selectedModelId: 'deepseek-chat',
  models: DEFAULT_MODELS,
  searchEnabled: false,
  sidebarOpen: true,
};

function loadFromStorage(): Config {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      return { ...DEFAULT_CONFIG, ...parsed };
    }
  } catch {
    // 解析失败则使用默认配置
  }
  return { ...DEFAULT_CONFIG };
}

function saveToStorage(config: Config): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(config));
  } catch {
    // 存储失败静默处理
  }
}

export function useConfig() {
  const [config, setConfigState] = useState<Config>(loadFromStorage);

  // 同步更新 localStorage
  useEffect(() => {
    saveToStorage(config);
  }, [config]);

  /** 更新配置（支持部分更新） */
  const updateConfig = useCallback((partial: Partial<Config>) => {
    setConfigState(prev => {
      const next = { ...prev, ...partial };
      saveToStorage(next);
      return next;
    });
  }, []);

  /** 重新从 localStorage 加载 */
  const loadConfig = useCallback(() => {
    const loaded = loadFromStorage();
    setConfigState(loaded);
  }, []);

  return { config, updateConfig, loadConfig };
}
