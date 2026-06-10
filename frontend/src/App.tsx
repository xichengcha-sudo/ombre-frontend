// ============================================================
// App.tsx - Ombre Console 主组件
// 所有 UI 状态和渲染逻辑集中在此
// ============================================================

import { useState, useRef, useEffect, useCallback } from 'react';
import {
  Menu,
  X,
  Plus,
  MessageSquare,
  Settings,
  Brain,
  Search,
  Send,
  Square,
  ChevronDown,
  ChevronUp,
  Smile,
  Trash2,
  Edit3,
  RefreshCw,
  Bot,
  User,
  MemoryStick,
  Sparkles,
  // StackChan icons
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  ArrowDown,
  Meh,
  Frown,
  Timer,
} from 'lucide-react';

import type {
  Session,
  Message,
  Memory,
  Settings as SettingsType,
  Config,
  ModelConfig,
  SearchResponse,
} from '@/types';

import { useConfig } from '@/hooks/useConfig';
import { useChat } from '@/hooks/useChat';
import { useSessions } from '@/hooks/useSessions';
import { useMessages } from '@/hooks/useMessages';
import { useSettings } from '@/hooks/useSettings';
import { useSearch } from '@/hooks/useSearch';
import { useMCPStatus } from '@/hooks/useMCPStatus';

// ============================================================
// 工具函数
// ============================================================

/** 格式化时间戳 */
function formatTime(iso: string): string {
  const d = new Date(iso);
  return d.toLocaleTimeString('zh-CN', {
    hour: '2-digit',
    minute: '2-digit',
  });
}

/** 格式化日期 */
function formatDate(iso: string): string {
  const d = new Date(iso);
  return d.toLocaleDateString('zh-CN', {
    month: 'short',
    day: 'numeric',
  });
}

// ============================================================
// 子组件：消息操作按钮
// ============================================================

function MessageActions({
  role,
  onEdit,
  onRegenerate,
  onDelete,
}: {
  role: string;
  onEdit?: () => void;
  onRegenerate?: () => void;
  onDelete?: () => void;
}) {
  return (
    <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity">
      {role === 'user' && onEdit && (
        <button className="tool-btn" onClick={onEdit} title="编辑">
          <Edit3 size={14} />
        </button>
      )}
      {role === 'assistant' && onRegenerate && (
        <button className="tool-btn" onClick={onRegenerate} title="重新生成">
          <RefreshCw size={14} />
        </button>
      )}
      {onDelete && (
        <button className="tool-btn" onClick={onDelete} title="删除">
          <Trash2 size={14} />
        </button>
      )}
    </div>
  );
}

// ============================================================
// 主组件 App
// ============================================================

export default function App() {
  // ---------- 配置 hook ----------
  const { config, updateConfig } = useConfig();
  const configRef = useRef(config);
  configRef.current = config;

  // ---------- 业务 hooks ----------
  const sessionsHook = useSessions(config);
  const messagesHook = useMessages(config);
  const settingsHook = useSettings(config);
  const searchHook = useSearch(config);
  const mcpHook = useMCPStatus(config);
  const chatHook = useChat(config);

  // ---------- 所有 UI 状态（集中在 App 顶层） ----------
  const [currentSessionId, setCurrentSessionId] = useState<number | null>(null);
  const [input, setInput] = useState('');
  const [sidebarOpen, setSidebarOpen] = useState(config.sidebarOpen);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [searchEnabled, setSearchEnabled] = useState(config.searchEnabled);
  const [editingMsgId, setEditingMsgId] = useState<number | null>(null);
  const [editContent, setEditContent] = useState('');
  const [expandedReasoning, setExpandedReasoning] = useState<Set<number>>(new Set());
  const [memoriesOpen, setMemoriesOpen] = useState(false);
  const [memoryList, setMemoryList] = useState<Memory[]>([]);
  const [modelSelectorOpen, setModelSelectorOpen] = useState(false);
  const [addingModel, setAddingModel] = useState(false);
  const [newModelName, setNewModelName] = useState('');
  const [newModelId, setNewModelId] = useState('');
  const [renamingSessionId, setRenamingSessionId] = useState<number | null>(null);
  const [renameValue, setRenameValue] = useState('');

  // ---------- ref 切断闭包 ----------
  const sessionsRef = useRef(sessionsHook.sessions);
  sessionsRef.current = sessionsHook.sessions;
  const messagesRef = useRef(messagesHook.messages);
  messagesRef.current = messagesHook.messages;
  const currentSessionIdRef = useRef(currentSessionId);
  currentSessionIdRef.current = currentSessionId;

  // ---------- 自动滚动 ----------
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const scrollToBottom = useCallback(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, []);

  useEffect(() => {
    scrollToBottom();
  }, [messagesHook.messages, scrollToBottom]);

  // ---------- 初始加载 ----------
  useEffect(() => {
    sessionsHook.refresh();
    settingsHook.load();
    mcpHook.refresh();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ---------- 切换会话时加载消息 ----------
  useEffect(() => {
    if (currentSessionId) {
      messagesHook.load(currentSessionId);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentSessionId]);

  // ---------- 侧边栏状态同步到配置 ----------
  useEffect(() => {
    updateConfig({ sidebarOpen });
  }, [sidebarOpen, updateConfig]);

  // ---------- 搜索状态同步到配置 ----------
  useEffect(() => {
    updateConfig({ searchEnabled });
  }, [searchEnabled, updateConfig]);

  // ---------- 获取当前选中的模型 ----------
  const selectedModel = config.models.find(m => m.id === config.selectedModelId) || config.models[0];

  // ==========================================================
  // 处理函数
  // ==========================================================

  /** 创建新会话 */
  const handleCreateSession = async () => {
    const newSession = await sessionsHook.create();
    if (newSession) {
      setCurrentSessionId(newSession.id);
    }
  };

  /** 切换会话 */
  const handleSwitchSession = (id: number) => {
    setCurrentSessionId(id);
    setEditingMsgId(null);
    setEditContent('');
  };

  /** 删除会话 */
  const handleDeleteSession = async (id: number) => {
    await sessionsHook.remove(id);
    if (currentSessionId === id) {
      setCurrentSessionId(null);
      messagesHook.setMessages([]);
    }
  };

  /** 重命名会话 */
  const handleRenameSession = async (id: number) => {
    const name = renameValue.trim();
    if (!name) {
      setRenamingSessionId(null);
      return;
    }
    await sessionsHook.rename(id, name);
    setRenamingSessionId(null);
    setRenameValue('');
  };

  /** 开始重命名 */
  const startRename = (session: Session) => {
    setRenamingSessionId(session.id);
    setRenameValue(session.name);
  };

  /** 切换思考链展开状态 */
  const toggleReasoning = (msgId: number) => {
    setExpandedReasoning(prev => {
      const next = new Set(prev);
      if (next.has(msgId)) {
        next.delete(msgId);
      } else {
        next.add(msgId);
      }
      return next;
    });
  };

  /** 开始编辑消息 */
  const startEdit = (msg: Message) => {
    setEditingMsgId(msg.id);
    setEditContent(msg.content);
  };

  /** 取消编辑 */
  const cancelEdit = () => {
    setEditingMsgId(null);
    setEditContent('');
  };

  /** 保存编辑后的消息 */
  const saveEdit = async (msgId: number) => {
    const content = editContent.trim();
    if (!content || !currentSessionId) return;

    // 找到被编辑的消息索引
    const idx = messagesRef.current.findIndex(m => m.id === msgId);
    if (idx === -1) return;

    // 删除该消息及之后的所有消息
    const msgsToDelete = messagesRef.current.slice(idx);
    // 逐个删除后端消息（简单起见，重新创建会话的方式更干净）
    // 实际做法：更新消息内容，然后重新发送

    // 更新本地消息内容
    const updatedMessages = messagesRef.current.slice(0, idx).map(m => ({ ...m }));
    const editedMsg: Message = {
      ...messagesRef.current[idx],
      content,
    };
    updatedMessages.push(editedMsg);

    // 删除该消息之后的所有消息
    // 重新发送到AI
    setEditingMsgId(null);
    setEditContent('');
    messagesHook.setMessages(updatedMessages);

    // 重新发送编辑后的消息到AI
    await handleSendMessage(content);
  };

  /** 重新生成 AI 回复 */
  const handleRegenerate = async (aiMsgId: number) => {
    const msgs = messagesRef.current;
    const aiIdx = msgs.findIndex(m => m.id === aiMsgId);
    if (aiIdx === -1) return;

    // 找到该 AI 消息前最近的一条用户消息
    let userIdx = -1;
    for (let i = aiIdx - 1; i >= 0; i--) {
      if (msgs[i].role === 'user') {
        userIdx = i;
        break;
      }
    }
    if (userIdx === -1) return;

    const userContent = msgs[userIdx].content;

    // 删除该 AI 消息及之后的所有消息
    const keptMessages = msgs.slice(0, aiIdx).map(m => ({ ...m }));
    messagesHook.setMessages(keptMessages);

    // 重新发送
    await handleSendMessage(userContent);
  };

  /** 删除单条消息 */
  const handleDeleteMessage = async (msgId: number) => {
    await messagesHook.remove(msgId);
  };

  /** 添加自定义模型 */
  const handleAddModel = () => {
    const name = newModelName.trim();
    const modelId = newModelId.trim();
    if (!name || !modelId) return;

    const newModel: ModelConfig = {
      id: `custom-${Date.now()}`,
      name,
      endpoint: 'custom',
      model: modelId,
    };
    updateConfig({
      models: [...config.models, newModel],
    });
    setAddingModel(false);
    setNewModelName('');
    setNewModelId('');
  };

  /** 发送消息（核心逻辑） */
  const handleSendMessage = async (msgContent?: string) => {
    const content = msgContent || input;
    if (!content.trim() || !currentSessionIdRef.current) return;

    const sessionId = currentSessionIdRef.current;
    const currentModel = selectedModel?.model || 'deepseek-chat';

    // 1. 如果搜索开启，先调用搜索
    let searchResult: SearchResponse | null = null;
    if (searchEnabled) {
      searchResult = await searchHook.search(content);
    }

    // 2. 保存用户消息到后端
    const userMsg = await messagesHook.save(sessionId, 'user', content);
    if (!userMsg) return;

    // 3. 清空输入
    if (!msgContent) {
      setInput('');
    }

    // 4. 开始流式
    const tempAiId = Date.now();

    // 先在消息列表末尾放一个空的 AI 消息
    messagesHook.setMessages(prev => [
      ...prev,
      {
        id: tempAiId,
        session_id: sessionId,
        role: 'assistant',
        content: '',
        created_at: new Date().toISOString(),
        visible: true,
        reasoning_content: '',
      } as Message,
    ]);

    // 5. 调用 useChat 发送
    const messageToSend = searchResult
      ? `【搜索结果】${searchResult.answer}\n\n用户问题：${content}`
      : content;

    await chatHook.sendMessage(
      sessionId,
      messageToSend,
      currentModel,
      (deltaContent, deltaReasoning) => {
        // onDelta: 逐字更新
        messagesHook.setMessages(prev =>
          prev.map(m =>
            m.id === tempAiId
              ? {
                  ...m,
                  content: deltaContent,
                  reasoning_content: deltaReasoning || '',
                }
              : m
          )
        );
      },
      async (fullContent, fullReasoning) => {
        // onDone: 保存完整回复到后端
        if (fullContent.trim()) {
          await messagesHook.save(sessionId, 'assistant', fullContent, fullReasoning);
        }
        // 移除临时消息，刷新列表
        messagesHook.setMessages(prev => prev.filter(m => m.id !== tempAiId));
        // 刷新消息列表以获取后端保存的完整数据
        setTimeout(() => {
          messagesHook.load(sessionId);
          sessionsHook.refresh(); // 更新会话列表的 updated_at
        }, 100);
      }
    );
  };

  /** 取消流式输出 */
  const handleCancel = () => {
    chatHook.cancel();
  };

  /** 加载记忆 */
  const handleLoadMemories = async () => {
    const apiUrl = config.apiUrl || import.meta.env.VITE_API_URL || '';
    if (!apiUrl) return;

    setMemoriesOpen(prev => !prev);
    if (!memoriesOpen) {
      try {
        const res = await fetch(`${apiUrl}/api/memories`);
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const json = await res.json();
        setMemoryList(json.data || []);
      } catch {
        setMemoryList([]);
      }
    }
  };

  /** 处理键盘事件 */
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  // ==========================================================
  // 渲染
  // ==========================================================

  return (
    <div className="flex flex-col h-screen w-screen overflow-hidden" style={{ background: '#1a1a1a', color: '#f0e6d3' }}>
      {/* ==================== 顶部栏 ==================== */}
      <header
        className="flex items-center justify-between px-4 h-12 shrink-0"
        style={{
          background: '#232320',
          borderBottom: '1px solid #3d3830',
        }}
      >
        <div className="flex items-center gap-3">
          <button
            className="tool-btn"
            onClick={() => setSidebarOpen(prev => !prev)}
            title="切换侧边栏"
          >
            {sidebarOpen ? <X size={18} /> : <Menu size={18} />}
          </button>
          <span
            className="text-lg tracking-wider font-vt323"
            style={{ color: '#d4a030' }}
          >
            Ombre Console
          </span>
        </div>

        <div className="flex items-center gap-2">
          {/* 模型选择器 */}
          <div className="relative">
            <button
              className="flex items-center gap-1 px-2 py-1 rounded text-sm"
              style={{
                background: '#2d2a26',
                border: '1px solid #3d3830',
                color: '#f0e6d3',
              }}
              onClick={() => setModelSelectorOpen(prev => !prev)}
            >
              <Sparkles size={14} style={{ color: '#d4a030' }} />
              <span>{selectedModel?.name || '选择模型'}</span>
              <ChevronDown size={14} />
            </button>

            {modelSelectorOpen && (
              <>
                <div
                  className="fixed inset-0 z-10"
                  onClick={() => setModelSelectorOpen(false)}
                />
                <div
                  className="absolute right-0 top-10 z-20 rounded overflow-hidden shadow-xl"
                  style={{
                    background: '#2d2a26',
                    border: '1px solid #3d3830',
                    minWidth: 220,
                  }}
                >
                  {config.models.map(m => (
                    <button
                      key={m.id}
                      className="flex items-center gap-2 w-full px-3 py-2 text-left text-sm hover:bg-[rgba(255,160,60,0.08)] transition-colors"
                      style={{
                        color: m.id === config.selectedModelId ? '#d4a030' : '#f0e6d3',
                        borderBottom: '1px solid #3d3830',
                      }}
                      onClick={() => {
                        updateConfig({ selectedModelId: m.id });
                        setModelSelectorOpen(false);
                      }}
                    >
                      <Bot size={14} />
                      <span>{m.name}</span>
                      {m.id === config.selectedModelId && (
                        <Sparkles size={12} style={{ color: '#d4a030', marginLeft: 'auto' }} />
                      )}
                    </button>
                  ))}

                  <hr style={{ borderColor: '#3d3830' }} />

                  {!addingModel ? (
                    <button
                      className="flex items-center gap-2 w-full px-3 py-2 text-left text-sm hover:bg-[rgba(255,160,60,0.08)]"
                      style={{ color: '#8a8278' }}
                      onClick={() => setAddingModel(true)}
                    >
                      <Plus size={14} />
                      <span>添加自定义模型</span>
                    </button>
                  ) : (
                    <div className="p-3 space-y-2">
                      <input
                        className="w-full px-2 py-1 text-sm"
                        placeholder="模型显示名称"
                        value={newModelName}
                        onChange={e => setNewModelName(e.target.value)}
                        style={{ background: '#232320' }}
                      />
                      <input
                        className="w-full px-2 py-1 text-sm"
                        placeholder="模型ID (如 gpt-4o)"
                        value={newModelId}
                        onChange={e => setNewModelId(e.target.value)}
                        style={{ background: '#232320' }}
                      />
                      <div className="flex gap-2">
                        <button
                          className="flex-1 py-1 text-sm rounded"
                          style={{ background: '#d4a030', color: '#1a1a1a' }}
                          onClick={handleAddModel}
                        >
                          添加
                        </button>
                        <button
                          className="flex-1 py-1 text-sm rounded"
                          style={{ background: '#3d3830', color: '#8a8278' }}
                          onClick={() => {
                            setAddingModel(false);
                            setNewModelName('');
                            setNewModelId('');
                          }}
                        >
                          取消
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </>
            )}
          </div>

          {/* 设置按钮 */}
          <button
            className="tool-btn"
            onClick={() => setSettingsOpen(prev => !prev)}
            title="设置"
            style={{
              color: settingsOpen ? '#d4a030' : '#8a8278',
              background: settingsOpen ? 'rgba(255,160,60,0.08)' : 'transparent',
            }}
          >
            <Settings size={18} />
          </button>
        </div>
      </header>

      {/* ==================== 主体区域 ==================== */}
      <div className="flex flex-1 overflow-hidden">
        {/* ---------- 侧边栏 ---------- */}
        {sidebarOpen && (
          <aside
            className="flex flex-col shrink-0 overflow-hidden"
            style={{
              width: 240,
              background: '#232320',
              borderRight: '1px solid #3d3830',
            }}
          >
            {/* 新建会话按钮 */}
            <div className="p-3">
              <button
                className="flex items-center justify-center gap-2 w-full py-2 rounded text-sm transition-all hover:opacity-90"
                style={{
                  background: 'rgba(212,160,48,0.12)',
                  border: '1px solid #d4a030',
                  color: '#d4a030',
                }}
                onClick={handleCreateSession}
              >
                <Plus size={16} />
                <span>新会话</span>
              </button>
            </div>

            {/* API URL 设置 */}
            <div className="px-3 pb-2">
              <input
                className="w-full px-2 py-1 text-sm"
                placeholder="API URL (如 https://...)"
                value={config.apiUrl}
                onChange={e => updateConfig({ apiUrl: e.target.value })}
                style={{ background: '#1a1a1a', fontSize: 13 }}
              />
            </div>

            <hr style={{ borderColor: '#3d3830' }} />

            {/* 会话列表 */}
            <div className="flex-1 overflow-y-auto py-2">
              {sessionsHook.loading && (
                <div className="px-4 py-2 text-sm" style={{ color: '#8a8278' }}>
                  加载中...
                </div>
              )}
              {sessionsHook.sessions.map(session => (
                <div
                  key={session.id}
                  className="group flex items-center gap-2 px-3 py-2 mx-2 rounded cursor-pointer transition-all"
                  style={{
                    background:
                      session.id === currentSessionId
                        ? 'rgba(255,160,60,0.08)'
                        : 'transparent',
                    border:
                      session.id === currentSessionId
                        ? '1px solid #d4a030'
                        : '1px solid transparent',
                  }}
                  onClick={() => handleSwitchSession(session.id)}
                >
                  <MessageSquare
                    size={14}
                    style={{
                      color:
                        session.id === currentSessionId ? '#d4a030' : '#8a8278',
                      shrink: 0,
                    }}
                  />

                  {renamingSessionId === session.id ? (
                    <div className="flex-1 flex items-center gap-1">
                      <input
                        className="flex-1 text-sm px-1 py-0.5"
                        value={renameValue}
                        onChange={e => setRenameValue(e.target.value)}
                        onKeyDown={e => {
                          if (e.key === 'Enter') handleRenameSession(session.id);
                          if (e.key === 'Escape') {
                            setRenamingSessionId(null);
                            setRenameValue('');
                          }
                        }}
                        autoFocus
                        onClick={e => e.stopPropagation()}
                        style={{ background: '#1a1a1a' }}
                      />
                    </div>
                  ) : (
                    <>
                      <span
                        className="flex-1 text-sm truncate"
                        style={{
                          color:
                            session.id === currentSessionId
                              ? '#f0e6d3'
                              : '#8a8278',
                        }}
                      >
                        {session.name}
                      </span>
                      {/* 悬停操作 */}
                      <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100">
                        <button
                          className="tool-btn"
                          onClick={e => {
                            e.stopPropagation();
                            startRename(session);
                          }}
                          title="重命名"
                        >
                          <Edit3 size={12} />
                        </button>
                        <button
                          className="tool-btn"
                          onClick={e => {
                            e.stopPropagation();
                            handleDeleteSession(session.id);
                          }}
                          title="删除"
                        >
                          <Trash2 size={12} />
                        </button>
                      </div>
                    </>
                  )}
                </div>
              ))}

              {sessionsHook.sessions.length === 0 && !sessionsHook.loading && (
                <div className="px-4 py-4 text-center text-sm" style={{ color: '#8a8278' }}>
                  暂无会话，点击上方创建
                </div>
              )}
            </div>

            <hr style={{ borderColor: '#3d3830' }} />

            {/* 底部功能入口 */}
            <div className="p-2 space-y-1">
              <button
                className="flex items-center gap-2 w-full px-3 py-2 rounded text-sm transition-colors hover:bg-[rgba(255,160,60,0.08)]"
                style={{ color: memoriesOpen ? '#d4a030' : '#8a8278' }}
                onClick={handleLoadMemories}
              >
                <MemoryStick size={16} />
                <span>记忆摘要</span>
              </button>
              <button
                className="flex items-center gap-2 w-full px-3 py-2 rounded text-sm transition-colors hover:bg-[rgba(255,160,60,0.08)]"
                style={{ color: settingsOpen ? '#d4a030' : '#8a8278' }}
                onClick={() => setSettingsOpen(prev => !prev)}
              >
                <Settings size={16} />
                <span>系统设置</span>
              </button>
            </div>
          </aside>
        )}

        {/* ---------- 主内容区 ---------- */}
        <main className="flex flex-col flex-1 overflow-hidden relative">
          {/* 消息区域 */}
          <div
            className="flex-1 overflow-y-auto px-4 py-4"
            style={{ background: '#1a1a1a' }}
          >
            {!currentSessionId ? (
              /* 空状态 */
              <div className="flex flex-col items-center justify-center h-full">
                <Bot size={48} style={{ color: '#3d3830', marginBottom: 16 }} />
                <p style={{ color: '#8a8278', fontSize: 18 }}>
                  选择一个会话开始对话，或创建新会话
                </p>
                {/* API URL 输入 */}
                <div className="mt-6 flex items-center gap-2">
                  <span style={{ color: '#8a8278', fontSize: 14 }}>API URL:</span>
                  <input
                    className="px-3 py-2 text-sm"
                    style={{ width: 320, background: '#232320' }}
                    placeholder="https://ombre-api.onrender.com"
                    value={config.apiUrl}
                    onChange={e => updateConfig({ apiUrl: e.target.value })}
                  />
                </div>
              </div>
            ) : messagesHook.messages.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-full">
                <MessageSquare
                  size={48}
                  style={{ color: '#3d3830', marginBottom: 16 }}
                />
                <p style={{ color: '#8a8278', fontSize: 18 }}>
                  发送第一条消息开始对话
                </p>
              </div>
            ) : (
              /* 消息列表 */
              <div className="space-y-4 max-w-4xl mx-auto">
                {messagesHook.messages.map((msg, index) => (
                  <div
                    key={`${msg.id}-${index}`}
                    className="msg-enter group"
                    style={{ animationDelay: `${Math.min(index * 30, 300)}ms` }}
                  >
                    {/* 消息头部 */}
                    <div className="flex items-center gap-2 mb-1">
                      {msg.role === 'user' ? (
                        <User size={14} style={{ color: '#8a8278' }} />
                      ) : (
                        <Bot size={14} style={{ color: '#d4a030' }} />
                      )}
                      <span
                        className="text-xs"
                        style={{
                          color: msg.role === 'user' ? '#8a8278' : '#d4a030',
                        }}
                      >
                        {msg.role === 'user' ? 'You' : 'AI'}
                      </span>
                      <span
                        className="text-xs"
                        style={{ color: '#5a5448' }}
                      >
                        {formatTime(msg.created_at)}
                      </span>

                      {/* 消息操作按钮 */}
                      <MessageActions
                        role={msg.role}
                        onEdit={
                          msg.role === 'user'
                            ? () => startEdit(msg)
                            : undefined
                        }
                        onRegenerate={
                          msg.role === 'assistant'
                            ? () => handleRegenerate(msg.id)
                            : undefined
                        }
                        onDelete={() => handleDeleteMessage(msg.id)}
                      />
                    </div>

                    {/* 消息内容 */}
                    {editingMsgId === msg.id ? (
                      /* 编辑模式 */
                      <div className="flex flex-col gap-2">
                        <textarea
                          className="w-full p-3 text-sm resize-none"
                          style={{
                            background: '#2d2a26',
                            border: '1px solid #d4a030',
                            minHeight: 80,
                            color: '#f0e6d3',
                          }}
                          value={editContent}
                          onChange={e => setEditContent(e.target.value)}
                          onKeyDown={e => {
                            if (e.key === 'Enter' && e.ctrlKey) {
                              saveEdit(msg.id);
                            }
                            if (e.key === 'Escape') {
                              cancelEdit();
                            }
                          }}
                        />
                        <div className="flex gap-2">
                          <button
                            className="px-3 py-1 text-sm rounded"
                            style={{
                              background: '#d4a030',
                              color: '#1a1a1a',
                            }}
                            onClick={() => saveEdit(msg.id)}
                          >
                            保存并重新发送
                          </button>
                          <button
                            className="px-3 py-1 text-sm rounded"
                            style={{
                              background: '#3d3830',
                              color: '#8a8278',
                            }}
                            onClick={cancelEdit}
                          >
                            取消
                          </button>
                        </div>
                      </div>
                    ) : (
                      /* 普通显示 */
                      <div
                        className="msg-bubble"
                        style={{
                          background:
                            msg.role === 'user' ? '#2a2824' : '#353028',
                          border: `1px solid ${msg.role === 'user' ? '#3d3830' : '#3d3830'}`,
                        }}
                      >
                        <div
                          className="text-sm whitespace-pre-wrap leading-relaxed"
                          style={{ color: '#f0e6d3' }}
                        >
                          {msg.content || (
                            <span
                              className="typing-cursor"
                              style={{ color: '#8a8278' }}
                            >
                              思考中
                            </span>
                          )}
                        </div>

                        {/* 思考链区域 */}
                        {msg.reasoning_content && (
                          <div className="mt-2">
                            <button
                              className="flex items-center gap-1 text-xs py-1 px-2 rounded transition-colors hover:bg-[rgba(94,196,217,0.1)]"
                              style={{ color: '#5ec4d9' }}
                              onClick={() => toggleReasoning(msg.id)}
                            >
                              {expandedReasoning.has(msg.id) ? (
                                <ChevronUp size={12} />
                              ) : (
                                <ChevronDown size={12} />
                              )}
                              <Brain size={12} />
                              <span>思考过程</span>
                            </button>

                            {expandedReasoning.has(msg.id) && (
                              <div className="reasoning-box mt-1">
                                <div className="text-sm whitespace-pre-wrap leading-relaxed">
                                  {msg.reasoning_content}
                                </div>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                ))}

                {/* 流式中的打字光标 */}
                {chatHook.streaming && (
                  <div className="flex items-center gap-2 py-2">
                    <Bot size={14} style={{ color: '#d4a030' }} />
                    <span
                      className="typing-cursor text-sm"
                      style={{ color: '#8a8278' }}
                    >
                      正在输出
                    </span>
                  </div>
                )}

                {/* 错误显示 */}
                {chatHook.error && (
                  <div
                    className="p-3 rounded text-sm"
                    style={{
                      background: 'rgba(220,50,50,0.1)',
                      border: '1px solid rgba(220,50,50,0.3)',
                      color: '#e05555',
                    }}
                  >
                    错误: {chatHook.error}
                  </div>
                )}

                <div ref={messagesEndRef} />
              </div>
            )}
          </div>

          {/* ---------- 底部输入区 ---------- */}
          <div
            className="shrink-0 px-4 py-3"
            style={{
              background: '#232320',
              borderTop: '1px solid #3d3830',
            }}
          >
            {/* StackChan 控制区 */}
            <div className="flex items-center justify-between mb-2 max-w-4xl mx-auto">
              <div className="flex items-center gap-1">
                <button className="stack-btn" title="左转">
                  <ArrowLeft size={14} />
                </button>
                <button className="stack-btn" title="右转">
                  <ArrowRight size={14} />
                </button>
                <button className="stack-btn" title="抬头">
                  <ArrowUp size={14} />
                </button>
                <button className="stack-btn" title="低头">
                  <ArrowDown size={14} />
                </button>
                <button className="stack-btn" title="表情:开心">
                  <Smile size={14} />
                </button>
                <button className="stack-btn" title="表情:平静">
                  <Meh size={14} />
                </button>
                <button className="stack-btn" title="表情:难过">
                  <Frown size={14} />
                </button>
              </div>

              {/* MCP 状态 */}
              {mcpHook.status && (
                <div
                  className="flex items-center gap-1 text-xs"
                  style={{ color: '#8a8278' }}
                >
                  <Brain size={12} />
                  <span>
                    MCP: {mcpHook.status.connected}/{mcpHook.status.total}
                  </span>
                </div>
              )}
            </div>

            {/* 输入框行 */}
            <div className="flex items-end gap-2 max-w-4xl mx-auto">
              {/* 搜索开关 */}
              <button
                className={`toggle-btn shrink-0 ${searchEnabled ? 'active' : ''}`}
                onClick={() => setSearchEnabled(prev => !prev)}
                title={searchEnabled ? '关闭搜索' : '开启搜索'}
              >
                <Search size={16} />
              </button>

              {/* 输入框 */}
              <div className="flex-1 relative">
                <textarea
                  className="w-full px-3 py-2 text-sm resize-none rounded"
                  style={{
                    background: '#2d2a26',
                    border: '1px solid #3d3830',
                    minHeight: 40,
                    maxHeight: 120,
                    color: '#f0e6d3',
                  }}
                  placeholder={
                    searchEnabled
                      ? '输入消息（搜索已开启）...'
                      : '输入消息...'
                  }
                  value={input}
                  onChange={e => setInput(e.target.value)}
                  onKeyDown={handleKeyDown}
                  rows={1}
                />
              </div>

              {/* 发送/取消按钮 */}
              {chatHook.streaming ? (
                <button
                  className="shrink-0 flex items-center justify-center w-10 h-10 rounded"
                  style={{
                    background: 'rgba(220,50,50,0.15)',
                    border: '1px solid rgba(220,50,50,0.3)',
                    color: '#e05555',
                  }}
                  onClick={handleCancel}
                  title="停止"
                >
                  <Square size={16} />
                </button>
              ) : (
                <button
                  className="shrink-0 flex items-center justify-center w-10 h-10 rounded transition-all hover:opacity-90"
                  style={{
                    background: input.trim()
                      ? 'rgba(212,160,48,0.2)'
                      : 'rgba(212,160,48,0.05)',
                    border: `1px solid ${input.trim() ? '#d4a030' : '#3d3830'}`,
                    color: input.trim() ? '#d4a030' : '#5a5448',
                  }}
                  onClick={() => handleSendMessage()}
                  disabled={!input.trim() || !currentSessionId}
                  title="发送"
                >
                  <Send size={16} />
                </button>
              )}
            </div>

            {/* 搜索状态提示 */}
            {searchEnabled && (
              <div
                className="text-xs mt-1 text-center"
                style={{ color: '#5a5448' }}
              >
                Tavily 搜索已开启，消息将自动附加上下文
              </div>
            )}
          </div>

          {/* ---------- 设置面板（覆盖层） ---------- */}
          {settingsOpen && (
            <>
              <div
                className="absolute inset-0 z-30"
                style={{ background: 'rgba(0,0,0,0.4)' }}
                onClick={() => setSettingsOpen(false)}
              />
              <div
                className="absolute right-4 top-14 z-40 rounded-lg overflow-hidden"
                style={{
                  width: 420,
                  maxHeight: 'calc(100vh - 80px)',
                  background: '#232320',
                  border: '1px solid #3d3830',
                }}
              >
                <div
                  className="flex items-center justify-between px-4 py-3"
                  style={{
                    borderBottom: '1px solid #3d3830',
                    background: '#2d2a26',
                  }}
                >
                  <h3
                    className="text-lg"
                    style={{ color: '#d4a030' }}
                  >
                    系统设置
                  </h3>
                  <button
                    className="tool-btn"
                    onClick={() => setSettingsOpen(false)}
                  >
                    <X size={16} />
                  </button>
                </div>

                <div className="p-4 overflow-y-auto space-y-4">
                  {settingsHook.settings ? (
                    <>
                      {/* System Prompt */}
                      <div>
                        <label
                          className="block text-sm mb-1"
                          style={{ color: '#8a8278' }}
                        >
                          系统提示词 (System Prompt)
                        </label>
                        <textarea
                          className="w-full p-2 text-sm rounded"
                          style={{
                            background: '#1a1a1a',
                            border: '1px solid #3d3830',
                            minHeight: 80,
                            color: '#f0e6d3',
                          }}
                          value={settingsHook.settings.system_prompt}
                          onChange={e =>
                            settingsHook.update({
                              system_prompt: e.target.value,
                            })
                          }
                        />
                      </div>

                      {/* Temperature */}
                      <div>
                        <label
                          className="block text-sm mb-1"
                          style={{ color: '#8a8278' }}
                        >
                          Temperature: {settingsHook.settings.temperature}
                        </label>
                        <input
                          type="range"
                          min={0}
                          max={2}
                          step={0.1}
                          className="w-full"
                          value={settingsHook.settings.temperature}
                          onChange={e =>
                            settingsHook.update({
                              temperature: parseFloat(e.target.value),
                            })
                          }
                        />
                        <div
                          className="flex justify-between text-xs mt-1"
                          style={{ color: '#5a5448' }}
                        >
                          <span>精确 (0)</span>
                          <span>平衡 (1)</span>
                          <span>创意 (2)</span>
                        </div>
                      </div>

                      {/* Max Context Rounds */}
                      <div>
                        <label
                          className="block text-sm mb-1"
                          style={{ color: '#8a8278' }}
                        >
                          最大上下文轮数: {settingsHook.settings.max_context_rounds}
                        </label>
                        <input
                          type="range"
                          min={1}
                          max={50}
                          step={1}
                          className="w-full"
                          value={settingsHook.settings.max_context_rounds}
                          onChange={e =>
                            settingsHook.update({
                              max_context_rounds: parseInt(e.target.value),
                            })
                          }
                        />
                      </div>

                      {/* Max Reply Tokens */}
                      <div>
                        <label
                          className="block text-sm mb-1"
                          style={{ color: '#8a8278' }}
                        >
                          最大回复长度: {settingsHook.settings.max_reply_tokens}
                        </label>
                        <input
                          type="range"
                          min={256}
                          max={8192}
                          step={256}
                          className="w-full"
                          value={settingsHook.settings.max_reply_tokens}
                          onChange={e =>
                            settingsHook.update({
                              max_reply_tokens: parseInt(e.target.value),
                            })
                          }
                        />
                      </div>

                      {/* Compress Threshold */}
                      <div>
                        <label
                          className="block text-sm mb-1"
                          style={{ color: '#8a8278' }}
                        >
                          压缩阈值: {settingsHook.settings.compress_threshold}
                        </label>
                        <input
                          type="range"
                          min={10}
                          max={100}
                          step={5}
                          className="w-full"
                          value={settingsHook.settings.compress_threshold}
                          onChange={e =>
                            settingsHook.update({
                              compress_threshold: parseInt(e.target.value),
                            })
                          }
                        />
                      </div>

                      {/* Compress Keep Rounds */}
                      <div>
                        <label
                          className="block text-sm mb-1"
                          style={{ color: '#8a8278' }}
                        >
                          压缩保留轮数: {settingsHook.settings.compress_keep_rounds}
                        </label>
                        <input
                          type="range"
                          min={1}
                          max={20}
                          step={1}
                          className="w-full"
                          value={settingsHook.settings.compress_keep_rounds}
                          onChange={e =>
                            settingsHook.update({
                              compress_keep_rounds: parseInt(e.target.value),
                            })
                          }
                        />
                      </div>

                      {/* 更新时间 */}
                      <div
                        className="text-xs pt-2"
                        style={{
                          color: '#5a5448',
                          borderTop: '1px solid #3d3830',
                        }}
                      >
                        最后更新:{' '}
                        {settingsHook.settings.updated_at
                          ? formatTime(settingsHook.settings.updated_at)
                          : '未知'}
                      </div>
                    </>
                  ) : settingsHook.loading ? (
                    <div style={{ color: '#8a8278' }}>加载设置中...</div>
                  ) : (
                    <div style={{ color: '#8a8278' }}>
                      无法加载设置，请检查 API 连接
                    </div>
                  )}
                </div>
              </div>
            </>
          )}

          {/* ---------- 记忆面板（覆盖层） ---------- */}
          {memoriesOpen && (
            <>
              <div
                className="absolute inset-0 z-30"
                style={{ background: 'rgba(0,0,0,0.4)' }}
                onClick={() => setMemoriesOpen(false)}
              />
              <div
                className="absolute left-4 top-14 z-40 rounded-lg overflow-hidden"
                style={{
                  width: 400,
                  maxHeight: 'calc(100vh - 80px)',
                  background: '#232320',
                  border: '1px solid #3d3830',
                }}
              >
                <div
                  className="flex items-center justify-between px-4 py-3"
                  style={{
                    borderBottom: '1px solid #3d3830',
                    background: '#2d2a26',
                  }}
                >
                  <h3
                    className="text-lg"
                    style={{ color: '#d4a030' }}
                  >
                    记忆摘要
                  </h3>
                  <button
                    className="tool-btn"
                    onClick={() => setMemoriesOpen(false)}
                  >
                    <X size={16} />
                  </button>
                </div>

                <div className="p-4 overflow-y-auto">
                  {memoryList.length === 0 ? (
                    <div
                      className="text-center py-8"
                      style={{ color: '#8a8278' }}
                    >
                      <MemoryStick
                        size={32}
                        style={{ color: '#3d3830', margin: '0 auto 8px' }}
                      />
                      <p>暂无记忆摘要</p>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {memoryList.map(mem => (
                        <div
                          key={mem.id}
                          className="p-3 rounded"
                          style={{
                            background: '#2d2a26',
                            border: '1px solid #3d3830',
                          }}
                        >
                          <p
                            className="text-sm leading-relaxed"
                            style={{ color: '#f0e6d3' }}
                          >
                            {mem.summary}
                          </p>
                          <div
                            className="flex items-center gap-2 mt-2 text-xs"
                            style={{ color: '#5a5448' }}
                          >
                            <Timer size={10} />
                            <span>{formatDate(mem.timestamp)}</span>
                            {mem.conversation_id && (
                              <span>· {mem.conversation_id.slice(0, 8)}</span>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </>
          )}
        </main>
      </div>
    </div>
  );
}
