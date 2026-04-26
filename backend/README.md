# 510K 扑克计算器 - 后端

基于FastAPI的510K扑克游戏得分计算后端服务。

## 功能

- 管理游戏玩家信息
- 记录游戏轮次数据
- 支持底金设置和5-9炸记录
- 根据底金和炸弹类型自动计算得分
- 支持团队模式，可选择获胜团队
- 获胜团队成员获得底金分数，失败团队成员扣除底金分数
- 计算实时得分
- 提供REST API接口

## API端点

### `GET /`
返回API状态信息

### `POST /game/setup`
初始化游戏，设置玩家信息
- 请求体: `{"players": [{"id": "string", "name": "string"}]}`
- 返回: 成功消息及玩家信息

### `POST /game/round`
添加游戏轮次数据
- 请求体: `{"round_number": int, "base_amount": int, "scores": [{"player_id": "string", "bomb_details": {"炸类型": 数量}, "score_change": int, "round_notes": "string"}]}`
- 返回: 成功消息
- 得分计算规则：5炸数量*(底金*1) + 6炸数量*(底金*2) + 7炸数量*(底金*4) + 8炸数量*(底金*8) + 9炸数量*(底金*16)

### `GET /game/scores`
获取当前游戏得分情况
- 返回: 包含玩家总分和各轮详情的数据

### `DELETE /game/reset`
重置游戏状态
- 返回: 成功消息

### `POST /game/calculate-scores`
根据510K规则计算得分
- 请求体: `{"player_scores": {"player_id": int}, "bomb_counts": {"player_id": int}}`
- 返回: 计算后的得分

## 安装依赖

```bash
pip install -r requirements.txt
```

## 启动服务

```bash
uvicorn main:app --host 0.0.0.0 --port 8000
```

服务将在 `http://localhost:8000` 上运行，并且可以通过 `/docs` 端点访问交互式API文档。