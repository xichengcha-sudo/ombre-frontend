// ============================================================
// main.tsx - Ombre Console 入口
// 不使用 StrictMode
// ============================================================

import { createRoot } from 'react-dom/client';
import App from './App';
import './index.css';

// 直接挂载，不包 StrictMode
const root = createRoot(document.getElementById('root')!);
root.render(<App />);
