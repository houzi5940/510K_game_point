from fastapi import FastAPI, HTTPException
from pydantic import BaseModel
from typing import List, Dict, Optional
import uvicorn
from fastapi.middleware.cors import CORSMiddleware

app = FastAPI(title="510K Poker Calculator", description="Calculator for 510K poker game scoring")

# 添加CORS中间件以允许前端访问
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # 在生产环境中应限制为特定域名
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

class Player(BaseModel):
    id: str
    name: str

class Team(BaseModel):
    id: str
    name: str
    player_ids: List[str]  # 队伍中的玩家ID列表

class TeamScore(BaseModel):
    team_id: str
    team_bonus: int = 0  # 团队加分，默认为0

class RoundScore(BaseModel):
    player_id: str
    bomb_details: Dict[str, int]  # 炸弹详情，键为炸弹类型，值为数量
    score_change: int  # 当前轮次得分变化
    round_notes: Optional[str] = None  # 轮次备注
    team_id: Optional[str] = None  # 玩家所属队伍ID
    team_bonus: Optional[int] = 0  # 团队得分加成

class GameRound(BaseModel):
    round_number: int
    base_amount: int  # 底金
    scores: List[RoundScore]

class GameSetup(BaseModel):
    players: List[Player]
    teams: Optional[List[Team]] = []  # 可选的团队设置

class ScoreCalculationRequest(BaseModel):
    player_scores: Dict[str, int]  # 玩家得分映射
    bomb_counts: Dict[str, int]    # 炸弹计数映射

class GameState(BaseModel):
    players: List[Player]
    teams: List[Team]  # 游戏中的队伍
    rounds: List[GameRound]
    
    def calculate_player_totals(self) -> Dict[str, int]:
        """计算每个玩家的总分，基于炸弹详情、底金和团队得分"""
        totals = {}
        for player in self.players:
            totals[player.id] = 0
            
        for round_idx in range(len(self.rounds)):
            round_scores = self.calculate_round_scores(round_idx)
            for player_id, score in round_scores.items():
                totals[player_id] += score
                
        return totals
    
    def calculate_round_scores(self, round_idx: int) -> Dict[str, int]:
        """获取单轮各玩家得分，包括炸弹得分和团队得分"""
        if round_idx >= len(self.rounds):
            raise ValueError("Round index out of range")
            
        current_round = self.rounds[round_idx]
        
        # 根据炸弹详情计算基础得分
        base_scores = {}
        for score in current_round.scores:
            # 计算基础得分，基于炸弹详情
            base_score = 0
            bomb_details = getattr(score, 'bomb_details', {})
            base_amount = current_round.base_amount
            
            for bomb_type, count in bomb_details.items():
                if bomb_type == "5炸":
                    base_score += count * (base_amount * 1)
                elif bomb_type == "6炸":
                    base_score += count * (base_amount * 2)
                elif bomb_type == "7炸":
                    base_score += count * (base_amount * 4)
                elif bomb_type == "8炸":
                    base_score += count * (base_amount * 8)
                elif bomb_type == "9炸":
                    base_score += count * (base_amount * 16)
            
            base_scores[score.player_id] = base_score
        
        # 根据510K规则计算最终得分变化
        # 每位玩家得分变化 = 自身基础得分 × 3 - 其他三位玩家基础得分之和
        round_scores = {}
        
        # 计算所有玩家的基础得分总和
        total_base_score = sum(base_scores.values())
        
        for player_id, player_base_score in base_scores.items():
            # 应用510K规则：自身基础得分 × 3 - 其他玩家基础得分之和
            round_scores[player_id] = player_base_score * 3 - (total_base_score - player_base_score)
        
        # 查找获胜团队（team_bonus > 0 的团队）
        winning_team_id = None
        for score in current_round.scores:
            if hasattr(score, 'team_bonus') and score.team_bonus and score.team_bonus > 0:
                winning_team_id = getattr(score, 'team_id', None)
                break
        
        # 如果存在获胜团队，则应用团队规则，同时保持零和性质
        if winning_team_id:
            # 计算团队得分调整，确保总体仍是零和
            winning_team_total_bonus = 0
            losing_team_total_penalty = 0
            
            for score in current_round.scores:
                player_team_id = getattr(score, 'team_id', None)
                if player_team_id == winning_team_id:
                    winning_team_total_bonus += current_round.base_amount
                elif player_team_id:
                    losing_team_total_penalty -= current_round.base_amount
            
            # 将团队得分调整应用到各个玩家
            for score in current_round.scores:
                player_team_id = getattr(score, 'team_id', None)
                if player_team_id == winning_team_id:
                    # 获胜团队成员获得底金分数
                    round_scores[score.player_id] += current_round.base_amount
                elif player_team_id:
                    # 失败团队成员扣除底金分数
                    round_scores[score.player_id] -= current_round.base_amount
        
        return round_scores

    def calculate_510k_score(self, score_request: ScoreCalculationRequest) -> Dict[str, int]:
        """
        根据510K游戏规则计算得分
        基于炸弹数量和其他因素计算每位玩家的得分变化
        """
        player_scores = score_request.player_scores.copy()
        bomb_counts = score_request.bomb_counts
        
        # 计算总炸弹数
        total_bombs = sum(bomb_counts.values())
        
        # 如果没有炸弹，则按常规方式分配分数
        if total_bombs == 0:
            return player_scores
        
        # 根据炸弹数量调整分数
        # 在510K游戏中，炸弹通常会带来额外的惩罚或奖励
        adjusted_scores = {}
        for player in self.players:
            player_id = player.id
            base_score = player_scores.get(player_id, 0)
            bomb_count = bomb_counts.get(player_id, 0)
            
            # 简化的炸弹影响计算（可根据具体规则调整）
            bomb_penalty = bomb_count * 10  # 每个炸弹扣10分作为示例
            adjusted_scores[player_id] = base_score - bomb_penalty
            
        return adjusted_scores

# 全局游戏状态存储（实际应用中应使用数据库）
current_game_state: Optional[GameState] = None

@app.get("/")
def read_root():
    return {"message": "510K Poker Calculator API", "status": "running"}

@app.post("/game/setup")
def setup_game(game_setup: GameSetup):
    global current_game_state
    # 如果没有提供团队信息，则创建默认团队（每人一队）
    teams = game_setup.teams if game_setup.teams else []
    if not teams:
        # 默认情况下，每个玩家单独成队
        for player in game_setup.players:
            teams.append(Team(id=f"team_{player.id}", name=f"{player.name}队", player_ids=[player.id]))
    
    current_game_state = GameState(players=game_setup.players, teams=teams, rounds=[])
    return {"message": "Game setup successful", "players": game_setup.players, "teams": teams}

@app.post("/game/round")
def add_round(game_round: GameRound):
    global current_game_state
    if current_game_state is None:
        raise HTTPException(status_code=400, detail="Game not initialized. Please setup game first.")
    
    # 验证轮次号
    expected_round = len(current_game_state.rounds) + 1
    if game_round.round_number != expected_round:
        raise HTTPException(status_code=400, detail=f"Invalid round number. Expected {expected_round}, got {game_round.round_number}")
    
    # 验证所有玩家都提供了分数
    player_ids = {p.id for p in current_game_state.players}
    score_player_ids = {s.player_id for s in game_round.scores}
    if player_ids != score_player_ids:
        raise HTTPException(status_code=400, detail="Scores must be provided for all players")
    
    # 验证团队信息（如果提供了team_id）
    for score in game_round.scores:
        if score.team_id:
            team_exists = any(team.id == score.team_id for team in current_game_state.teams)
            if not team_exists:
                raise HTTPException(status_code=400, detail=f"Team {score.team_id} does not exist")
    
    # 将游戏轮次添加到状态中，但不修改score_change，因为会在calculate_round_scores中计算
    current_game_state.rounds.append(game_round)
    return {"message": f"Round {game_round.round_number} added successfully"}

@app.put("/game/round/{round_number}")
def update_round(round_number: int, game_round: GameRound):
    global current_game_state
    if current_game_state is None:
        raise HTTPException(status_code=400, detail="Game not initialized. Please setup game first.")
    
    # 验证轮次号是否匹配
    if game_round.round_number != round_number:
        raise HTTPException(status_code=400, detail="Round number in URL does not match round number in payload")
    
    # 检查轮次是否存在
    round_index = next((i for i, r in enumerate(current_game_state.rounds) if r.round_number == round_number), None)
    if round_index is None:
        raise HTTPException(status_code=404, detail=f"Round {round_number} not found")
    
    # 验证所有玩家都提供了分数
    player_ids = {p.id for p in current_game_state.players}
    score_player_ids = {s.player_id for s in game_round.scores}
    if player_ids != score_player_ids:
        raise HTTPException(status_code=400, detail="Scores must be provided for all players")
    
    # 验证团队信息（如果提供了team_id）
    for score in game_round.scores:
        if score.team_id:
            team_exists = any(team.id == score.team_id for team in current_game_state.teams)
            if not team_exists:
                raise HTTPException(status_code=400, detail=f"Team {score.team_id} does not exist")
    
    # 更新轮次
    current_game_state.rounds[round_index] = game_round
    return {"message": f"Round {round_number} updated successfully"}

@app.post("/game/calculate-scores")
def calculate_510k_scores(score_request: ScoreCalculationRequest):
    """根据510K规则计算得分"""
    global current_game_state
    if current_game_state is None:
        raise HTTPException(status_code=400, detail="Game not initialized. Please setup game first.")
    
    calculated_scores = current_game_state.calculate_510k_score(score_request)
    return {"calculated_scores": calculated_scores}

@app.get("/game/scores")
def get_current_scores():
    global current_game_state
    if current_game_state is None:
        raise HTTPException(status_code=400, detail="Game not initialized. Please setup game first.")
    
    totals = current_game_state.calculate_player_totals()
    player_names = {p.id: p.name for p in current_game_state.players}
    
    result = {
        "players": [
            {
                "id": pid,
                "name": player_names[pid],
                "total_score": totals[pid]
            } 
            for pid in totals
        ],
        "rounds": []
    }
    
    # 为每个轮次计算得分
    for round_idx, r in enumerate(current_game_state.rounds):
        # 使用calculate_round_scores函数计算该轮次的得分
        calculated_scores = current_game_state.calculate_round_scores(round_idx)
        
        round_data = {
            "round_number": r.round_number,
            "base_amount": r.base_amount,
            "scores": []
        }
        
        # 为该轮次中的每个玩家添加得分数据
        # 注意：我们需要保持与原始scores相同的顺序
        for s in r.scores:
            round_data["scores"].append({
                "player_id": s.player_id,
                "player_name": player_names[s.player_id],
                "bomb_details": s.bomb_details,
                "score_change": calculated_scores[s.player_id],  # 使用计算后的得分
                "notes": s.round_notes
            })
        
        result["rounds"].append(round_data)
    
    return result

@app.delete("/game/reset")
def reset_game():
    global current_game_state
    current_game_state = None
    return {"message": "Game reset successfully"}

if __name__ == "__main__":
    uvicorn.run(app, host="0.0.0.0", port=8000)