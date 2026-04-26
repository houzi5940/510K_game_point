import React, { createContext, useContext, useReducer, ReactNode } from 'react';
import { Player, Team, GameRound, PlayerWithTotalScore } from '../api';

// 状态类型定义
interface GameState {
  players: Player[];
  teams: Team[];
  rounds: GameRound[];
  currentRound: number;
  baseAmount: number;
  gameStarted: boolean;
  loading: boolean;
  error: string | null;
}

// 动作类型定义
type Action =
  | { type: 'SET_PLAYERS'; payload: Player[] }
  | { type: 'SET_TEAMS'; payload: Team[] }
  | { type: 'ADD_ROUND'; payload: GameRound }
  | { type: 'UPDATE_ROUND'; payload: GameRound }
  | { type: 'SET_CURRENT_ROUND'; payload: number }
  | { type: 'SET_BASE_AMOUNT'; payload: number }
  | { type: 'SET_GAME_STARTED'; payload: boolean }
  | { type: 'SET_LOADING'; payload: boolean }
  | { type: 'SET_ERROR'; payload: string | null }
  | { type: 'RESET_GAME' }
  | { type: 'LOAD_GAME_DATA'; payload: { players: PlayerWithTotalScore[]; rounds: GameRound[] } };

// 初始状态
const initialState: GameState = {
  players: [],
  teams: [],
  rounds: [],
  currentRound: 1,
  baseAmount: 10,
  gameStarted: false,
  loading: false,
  error: null,
};

// Reducer 函数
function gameReducer(state: GameState, action: Action): GameState {
  switch (action.type) {
    case 'SET_PLAYERS':
      return { ...state, players: action.payload };
    case 'SET_TEAMS':
      return { ...state, teams: action.payload };
    case 'ADD_ROUND':
      return { 
        ...state, 
        rounds: [...state.rounds, action.payload],
        currentRound: state.currentRound + 1 
      };
    case 'UPDATE_ROUND':
      return {
        ...state,
        rounds: state.rounds.map(r => 
          r.round_number === action.payload.round_number ? action.payload : r
        )
      };
    case 'SET_CURRENT_ROUND':
      return { ...state, currentRound: action.payload };
    case 'SET_BASE_AMOUNT':
      return { ...state, baseAmount: action.payload };
    case 'SET_GAME_STARTED':
      return { ...state, gameStarted: action.payload };
    case 'SET_LOADING':
      return { ...state, loading: action.payload };
    case 'SET_ERROR':
      return { ...state, error: action.payload };
    case 'RESET_GAME':
      return { ...initialState };
    case 'LOAD_GAME_DATA':
      return { 
        ...state, 
        players: action.payload.players,
        rounds: action.payload.rounds,
        gameStarted: true,
        currentRound: action.payload.rounds.length + 1
      };
    default:
      return state;
  }
}

// Context 类型
interface GameContextType {
  state: GameState;
  dispatch: React.Dispatch<Action>;
}

// 创建 Context
const GameContext = createContext<GameContextType | undefined>(undefined);

// Provider 组件
export function GameProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(gameReducer, initialState);
  return (
    <GameContext.Provider value={{ state, dispatch }}>
      {children}
    </GameContext.Provider>
  );
}

// 自定义 Hook
export function useGame() {
  const context = useContext(GameContext);
  if (context === undefined) {
    throw new Error('useGame must be used within a GameProvider');
  }
  return context;
}
