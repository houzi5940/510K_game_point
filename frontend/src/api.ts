// api.ts
// Docker 部署时通过 Nginx 代理 /api -> 后端，无需硬编码地址
// 本地开发可改为 'http://localhost:5656'
const API_BASE_URL = '/api';

export interface Player {
  id: string;
  name: string;
}

export interface Team {
  id: string;
  name: string;
  player_ids: string[];  // 队伍中的玩家ID列表
}

export interface GameSetup {
  players: Player[];
  teams?: Team[];  // 可选的团队设置
}

export interface RoundScore {
  player_id: string;
  player_name: string;
  bomb_details: Record<string, number>;  // 炸弹详情，键为炸弹类型，值为数量
  score_change: number;
  round_notes?: string;
  team_id?: string;  // 玩家所属队伍ID
  team_bonus?: number;  // 团队得分加成
}

export interface GameRound {
  round_number: number;
  base_amount: number;  // 底金
  scores: RoundScore[];
}

export interface ScoreCalculationRequest {
  player_scores: Record<string, number>;
  bomb_counts: Record<string, number>;
}

// 游戏设置
export const setupGame = async (gameSetup: GameSetup): Promise<any> => {
  const response = await fetch(`${API_BASE_URL}/game/setup`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(gameSetup),
  });

  if (!response.ok) {
    throw new Error(`HTTP error! status: ${response.status}`);
  }

  return response.json();
};

// 添加一轮
export const addRound = async (gameRound: GameRound): Promise<any> => {
  const response = await fetch(`${API_BASE_URL}/game/round`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(gameRound),
  });

  if (!response.ok) {
    throw new Error(`HTTP error! status: ${response.status}`);
  }

  // 返回响应内容，如果响应为空则返回 undefined
  const contentType = response.headers.get('content-type');
  if (contentType && contentType.includes('application/json')) {
    return await response.json();
  }
  return undefined;
};

// 更新一轮
export const updateRound = async (roundNumber: number, gameRound: GameRound): Promise<any> => {
  const response = await fetch(`${API_BASE_URL}/game/round/${roundNumber}`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(gameRound),
  });

  if (!response.ok) {
    throw new Error(`HTTP error! status: ${response.status}`);
  }

  return response.json();
};

// 获取当前分数
export interface GameData {
  players: PlayerWithTotalScore[];
  rounds: GameRound[];
}

export interface PlayerWithTotalScore extends Player {
  total_score: number;
}

export const getCurrentScores = async (): Promise<GameData> => {
  const response = await fetch(`${API_BASE_URL}/game/scores`);

  if (!response.ok) {
    throw new Error(`HTTP error! status: ${response.status}`);
  }

  return response.json();
};

// 重置游戏
export const resetGame = async (): Promise<any> => {
  const response = await fetch(`${API_BASE_URL}/game/reset`, {
    method: 'DELETE',
  });

  if (!response.ok) {
    throw new Error(`HTTP error! status: ${response.status}`);
  }

  return response.json();
};

// 计算510K得分
export const calculate510kScores = async (calculationRequest: ScoreCalculationRequest): Promise<any> => {
  const response = await fetch(`${API_BASE_URL}/game/calculate-scores`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(calculationRequest),
  });

  if (!response.ok) {
    throw new Error(`HTTP error! status: ${response.status}`);
  }

  return response.json();
};