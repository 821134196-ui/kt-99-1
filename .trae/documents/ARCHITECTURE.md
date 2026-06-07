## 1. 架构设计

纯前端单页应用，采用分层架构：UI 组件层 → 状态管理层 → 业务逻辑层（解析器/匹配引擎/可视化渲染/模板库）→ 工具函数层。数据仅存储于浏览器 localStorage，无后端服务。

```mermaid
flowchart TD
    subgraph "UI 组件层 (React Components)"
        A1["TabBar 标签栏"]
        A2["EditorPanel 编辑面板"]
        A3["TestPanel 测试面板"]
        A4["VisualizerPanel 可视化面板"]
        A5["ToolboxPanel 工具箱"]
        A6["HistoryDrawer 历史抽屉"]
    end
    subgraph "状态管理层 (Zustand Store)"
        B1["useRegexStore 正则状态"]
        B2["useTabStore 标签状态"]
        B3["useHistoryStore 历史记录"]
    end
    subgraph "业务逻辑层 (Core Modules)"
        C1["regexParser 解析器"]
        C2["regexMatcher 匹配引擎"]
        C3["regexVisualizer 可视化渲染"]
        C4["templateLibrary 模板库"]
        C5["codeGenerator 代码生成器"]
    end
    subgraph "工具函数层 (Utils)"
        D1["escape 转义工具"]
        D2["storage 本地存储"]
        D3["types 类型定义"]
    end
    A1 & A2 & A3 & A4 & A5 & A6 --> B1 & B2 & B3
    B1 --> C1 & C2 & C3 & C5
    A5 --> C4
    C1 & C2 & C3 & C4 & C5 --> D1 & D2 & D3
```

## 2. 技术描述

- **前端框架**：React 18 + TypeScript 5
- **构建工具**：Vite 5
- **样式方案**：Tailwind CSS 3 + 原生 CSS 变量
- **状态管理**：Zustand
- **路由**：单页应用无需路由（react-router-dom 仅保留依赖暂不使用）
- **图标库**：lucide-react
- **数据持久化**：localStorage（封装自定义 storage 工具）
- **后端**：无
- **数据库**：无（纯本地存储）

## 3. 目录结构

```
src/
├── components/           # UI 组件
│   ├── panels/          # 各功能面板
│   │   ├── EditorPanel.tsx
│   │   ├── TestPanel.tsx
│   │   ├── VisualizerPanel.tsx
│   │   └── ToolboxPanel.tsx
│   ├── TabBar.tsx
│   ├── HistoryDrawer.tsx
│   ├── PerformanceBanner.tsx
│   └── ui/              # 基础 UI 组件
├── core/                # 核心业务模块（禁止堆叠单文件）
│   ├── parser/          # 正则解析器
│   │   ├── index.ts
│   │   ├── lexer.ts     # 词法分析
│   │   ├── ast.ts       # AST 节点类型定义
│   │   └── parser.ts    # 语法分析
│   ├── matcher/         # 匹配引擎
│   │   ├── index.ts
│   │   ├── types.ts
│   │   └── engine.ts
│   ├── visualizer/      # 可视化渲染
│   │   ├── index.ts
│   │   ├── syntaxTree.ts
│   │   └── railroad.ts
│   └── templates/       # 模板库与代码生成
│       ├── index.ts
│       ├── library.ts   # 常用正则模板
│       ├── generators/  # 各语言代码生成器
│       │   ├── index.ts
│       │   ├── javascript.ts
│       │   ├── typescript.ts
│       │   ├── python.ts
│       │   ├── java.ts
│       │   └── go.ts
│       └── types.ts     # 生成器扩展接口
├── store/               # Zustand 状态管理
│   ├── useRegexStore.ts
│   ├── useTabStore.ts
│   └── useHistoryStore.ts
├── hooks/               # 自定义 Hooks
├── utils/               # 工具函数
│   ├── escape.ts
│   ├── storage.ts
│   └── index.ts
├── types/               # 全局类型定义
│   └── index.ts
├── App.tsx
├── main.tsx
└── index.css
```

## 4. 核心模块扩展点 —— 新增导出语言模板

### 4.1 扩展点位置
`src/core/templates/generators/` 目录下新增语言文件，并在 `index.ts` 中注册。

### 4.2 实现步骤

1. **在 `src/core/templates/types.ts` 中确认 `CodeGenerator` 接口**（已存在）：

```typescript
export interface CodeGenerator {
  language: string;
  languageLabel: string;
  generate: (pattern: string, flags: string[], options?: CodeGenOptions) => string;
}

export interface CodeGenOptions {
  testString?: string;
  replacement?: string;
}
```

2. **新建生成器文件**，例如 `src/core/templates/generators/rust.ts`：

```typescript
import { CodeGenerator } from '../types';

export const rustGenerator: CodeGenerator = {
  language: 'rust',
  languageLabel: 'Rust',
  generate: (pattern, flags, options) => {
    // 具体生成逻辑
    return `use regex::Regex;\nlet re = Regex::new("${pattern}").unwrap();`;
  },
};
```

3. **在 `src/core/templates/generators/index.ts` 中注册**：

```typescript
import { rustGenerator } from './rust';

export const codeGenerators: CodeGenerator[] = [
  // ...已有生成器
  rustGenerator,
];
```

4. **无需修改 UI 层**，ToolboxPanel 会自动读取 `codeGenerators` 数组并渲染语言下拉选项。

## 5. 数据模型

### 5.1 数据模型定义

```mermaid
erDiagram
    TAB ||--o{ REGEX_CONFIG : contains
    HISTORY ||--o{ REGEX_CONFIG : records
    REGEX_CONFIG {
        string id PK
        string pattern
        string flags
        string testText
        string replacement
        string label
        number createdAt
        number updatedAt
    }
    TAB {
        string id PK
        string regexConfigId FK
        string title
        boolean active
    }
    HISTORY {
        string id PK
        string regexConfigId FK
        number timestamp
    }
```

### 5.2 localStorage 存储键

| Key | 类型 | 说明 |
|-----|------|------|
| `regex_visualizer_tabs` | Tab[] | 标签页列表 |
| `regex_visualizer_history` | HistoryItem[] | 历史记录（上限 50 条） |
| `regex_visualizer_active_tab` | string | 当前激活标签 ID |
