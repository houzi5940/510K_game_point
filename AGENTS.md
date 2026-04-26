# 510K 扑克计算器项目智能体配置

## 项目概述

这是一个用于计算510K扑克游戏得分的应用程序，采用前后端分离架构。该应用支持4人游戏设置，能够记录每轮的炸弹数量和得分变化，并实时计算总分。

### 核心功能
- 支持4人游戏设置
- 动态输入玩家姓名
- 记录每轮的炸弹数量和得分变化
- 实时计算总分
- 查看历史轮次详情
- 游戏重置功能

## 技术架构

### 前端技术栈
- **框架**: React v19.2.5 + TypeScript
- **构建工具**: Create React App (react-scripts v5.0.1)
- **测试库**: @testing-library 系列
- **样式**: CSS
- **API通信**: Fetch API

### 后端技术栈
- **框架**: FastAPI
- **语言**: Python 3.10+
- **数据验证**: Pydantic v2.5.0
- **服务器**: Uvicorn ASGI服务器
- **跨域处理**: CORS中间件

## 项目结构

```
poker-calculator/
├── backend/
│   ├── main.py                 # FastAPI主应用文件
│   ├── requirements.txt        # Python依赖列表
│   └── __pycache__/           # Python缓存目录
└── frontend/
    ├── public/
    │   ├── index.html          # 主页面模板
    │   └── ...
    ├── src/
    │   ├── App.tsx             # 主React组件
    │   ├── api.ts              # API接口定义
    │   ├── App.css             # 主样式文件
    │   └── ...
    ├── package.json            # Node.js依赖和脚本
    └── ...
```

## API 接口规范

### 基础信息
- **基础URL**: http://localhost:8000
- **数据格式**: JSON
- **认证**: 无（开发环境）

### 接口详情

#### GET /
- **描述**: 获取API基本信息
- **响应**: `{ "message": "510K Poker Calculator API", "status": "running" }`

#### POST /game/setup
- **描述**: 设置游戏玩家
- **请求体**: 
  ```json
  {
    "players": [
      { "id": "player_1", "name": "玩家姓名" }
    ]
  }
  ```
- **响应**: `{ "message": "Game setup successful", "players": [...] }`

#### POST /game/round
- **描述**: 添加游戏轮次
- **请求体**:
  ```json
  {
    "round_number": 1,
    "base_amount": 10,
    "scores": [
      { "player_id": "player_1", "bomb_details": {"5炸": 2, "6炸": 1}, "score_change": 30, "round_notes": "可选备注" }
    ]
  }
  ```
- **响应**: `{ "message": "Round X added successfully" }`

#### GET /game/scores
- **描述**: 获取当前分数
- **响应**:
  ```json
  {
    "players": [
      { "id": "player_1", "name": "玩家名", "total_score": 50 }
    ],
    "rounds": [
      {
        "round_number": 1,
        "scores": [****
          { "player_id": "player_1", "player_name": "玩家名", "bombs": 2, "score_change": 10 }
        ]
      }
    ]
  }
  ```

#### POST /game/calculate-scores
- **描述**: 根据510K规则计算得分
- **请求体**:
  ```json
  {
    "player_scores": { "player_1": 50, "player_2": 30 },
    "bomb_counts": { "player_1": 2, "player_2": 1 }
  }
  ```
- **响应**: `{ "calculated_scores": { "player_1": 30, "player_2": 20 } }`

#### DELETE /game/reset
- **描述**: 重置游戏
- **响应**: `{ "message": "Game reset successfully" }`

## 数据模型

### Player (玩家)
```typescript
interface Player {
  id: string;      // 玩家唯一标识符
  name: string;    // 玩家姓名
}
```

### RoundScore (轮次得分)
```typescript
interface RoundScore {
  player_id: string;              // 玩家ID
  player_name: string;            // 玩家姓名
  bomb_details: Record<string, number>;  // 炸弹详情，键为炸弹类型，值为数量
  score_change: number;           // 得分变化
  round_notes?: string;           // 轮次备注（可选）
}
```

### GameRound (游戏轮次)
```typescript
interface GameRound {
  round_number: number;    // 轮次数
  base_amount: number;     // 底金
  scores: RoundScore[];    // 该轮次各玩家得分
}
```

### 得分计算规则
前端根据以下规则自动计算每位玩家的得分变化：
1. 首先计算每位玩家的基础得分：
   - 5炸数量 × (底金 × 1) + 6炸数量 × (底金 × 2) + 7炸数量 × (底金 × 4) + 8炸数量 × (底金 × 8) + 9炸数量 × (底金 × 16)
2. 然后应用新规则计算最终得分变化：
   - 每位玩家得分变化 = 自身基础得分 × 3 - 其他三位玩家基础得分之和
3. 此规则确保四位玩家的得分变化之和为0
```

### GameData (游戏数据)
```typescript
interface GameData {
  players: PlayerWithTotalScore[];  // 玩家及总分
  rounds: GameRound[];              // 所有轮次数据
}
```

## 开发环境配置

### 后端设置
```bash
# 进入后端目录
cd backend

# 安装依赖
pip install -r requirements.txt

# 启动服务器
uvicorn main:app --host 0.0.0.0 --port 8000
```

### 前端设置
```bash
# 进入前端目录
cd frontend

# 安装依赖
npm install

# 启动开发服务器
npm start
```

## 依赖管理

### 前端依赖
- react: ^19.2.5
- react-dom: ^19.2.5
- react-scripts: 5.0.1
- typescript: ^4.9.5
- @testing-library/jest-dom: ^6.9.1
- @testing-library/react: ^16.3.2
- @testing-library/user-event: ^13.5.0

### 后端依赖
- fastapi: 0.104.1
- uvicorn: 0.24.0
- pydantic: 2.5.0

## 开发实践

### 前端开发规范
- 使用TypeScript进行类型安全编程
- 组件状态管理采用React Hooks
- API调用封装在独立的api.ts文件中
- 使用CSS进行样式设计

### 后端开发规范
- 使用Pydantic进行数据验证
- 采用FastAPI的路径操作装饰器定义路由
- 使用全局变量存储游戏状态（生产环境建议使用数据库）
- 实现了完整的错误处理机制

## 部署指南

### 本地开发部署
1. 确保Python 3.10+已安装
2. 确保Node.js和npm已安装
3. 分别启动后端和前端服务
4. 前端默认运行在 http://localhost:3000
5. 后端API运行在 http://localhost:5656

### 生产环境注意事项
- 在生产环境中应限制CORS策略，而不是使用通配符
- 应使用数据库替代全局变量来存储游戏状态
- 应配置适当的日志记录
- 应实施身份验证和授权机制

## 故障排除

### 常见问题
1. **前端无法连接后端**: 确保后端服务正在运行且URL正确
2. **API调用失败**: 检查网络连接和防火墙设置
3. **类型错误**: 确保前后端数据结构保持一致

### 调试方法
- 使用浏览器开发者工具检查网络请求
- 查看后端控制台输出
- 检查API响应格式是否符合预期