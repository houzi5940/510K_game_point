import React, { useState, useEffect } from 'react';
import { setupGame, addRound, getCurrentScores, resetGame, updateRound, GameRound, GameData } from './api';
import { GameProvider, useGame } from './context/GameContext';
import { GameSetup } from './components/GameSetup';
import { RoundInput } from './components/RoundInput';
import { ScoreTable } from './components/ScoreTable';
import { LoadingOverlay, ErrorBanner } from './components/common/Feedback';
import './App.css';

// 主应用组件（使用 Context Provider 包裹）
const App: React.FC = () => {
  return (
    <GameProvider>
      <AppContent />
    </GameProvider>
  );
};

// 应用内容组件（使用 Context）
const AppContent: React.FC = () => {
  const { state, dispatch } = useGame();
  const { players, rounds, currentRound, baseAmount, gameStarted, loading, error } = state;
  
  // 本地状态
  const [activeTab, setActiveTab] = useState<'input' | 'scores'>('input');
  const [isEditingRound, setIsEditingRound] = useState(false);
  const [roundScores, setRoundScores] = useState<{[key: string]: {bomb_details: Record<string, number>, score: number, team_id?: string, team_bonus?: number}}>({});
  const [gameData, setGameData] = useState<GameData | null>(null);

  // 初始化玩家数据
  useEffect(() => {
    if (players.length > 0) {
      const initialScores: {[key: string]: {bomb_details: Record<string, number>, score: number}} = {};
      players.forEach(player => {
        initialScores[player.id] = { bomb_details: {}, score: 0 };
      });
      setRoundScores(initialScores);
    }
  }, [players]);

  // 获取当前分数
  const handleGetCurrentScores = async () => {
    try {
      dispatch({ type: 'SET_LOADING', payload: true });
      const data = await getCurrentScores();
      setGameData(data);
      dispatch({ type: 'LOAD_GAME_DATA', payload: data });
    } catch (error) {
      dispatch({ 
        type: 'SET_ERROR', 
        payload: error instanceof Error ? error.message : '获取分数失败' 
      });
    } finally {
      dispatch({ type: 'SET_LOADING', payload: false });
    }
  };

  // 处理添加/更新轮次
  const handleAddRound = async () => {
    try {
      dispatch({ type: 'SET_LOADING', payload: true });
      
      const scores = players.map(player => ({
        player_id: player.id,
        player_name: player.name,
        bomb_details: roundScores[player.id]?.bomb_details || {},
        score_change: 0, // 后端会计算
        team_id: roundScores[player.id]?.team_id,
        team_bonus: roundScores[player.id]?.team_bonus,
      }));

      const gameRound: GameRound = {
        round_number: currentRound,
        base_amount: baseAmount,
        scores,
      };

      if (isEditingRound) {
        await updateRound(currentRound, gameRound);
        dispatch({ type: 'UPDATE_ROUND', payload: gameRound });
      } else {
        await addRound(gameRound);
        dispatch({ type: 'ADD_ROUND', payload: gameRound });
      }

      // 刷新数据
      await handleGetCurrentScores();
      
      // 重置轮次输入
      const initialScores: {[key: string]: {bomb_details: Record<string, number>, score: number}} = {};
      players.forEach(player => {
        initialScores[player.id] = { bomb_details: {}, score: 0 };
      });
      setRoundScores(initialScores);
      setIsEditingRound(false);
      setActiveTab('scores');
    } catch (error) {
      dispatch({ 
        type: 'SET_ERROR', 
        payload: error instanceof Error ? error.message : '添加轮次失败' 
      });
    } finally {
      dispatch({ type: 'SET_LOADING', payload: false });
    }
  };

  // 开始游戏
  const handleStartGame = () => {
    setActiveTab('input');
  };

  // 重置游戏
  const handleResetGame = async () => {
    try {
      dispatch({ type: 'SET_LOADING', payload: true });
      await resetGame();
      dispatch({ type: 'RESET_GAME' });
      setGameData(null);
      setRoundScores({});
      setIsEditingRound(false);
    } catch (error) {
      dispatch({ 
        type: 'SET_ERROR', 
        payload: error instanceof Error ? error.message : '重置游戏失败' 
      });
    } finally {
      dispatch({ type: 'SET_LOADING', payload: false });
    }
  };

  // 修改上一轮
  const handleModifyLastRound = () => {
    if (rounds.length > 0) {
      const lastRound = rounds[rounds.length - 1];
      dispatch({ type: 'SET_CURRENT_ROUND', payload: lastRound.round_number });
      dispatch({ type: 'SET_BASE_AMOUNT', payload: lastRound.base_amount });
      
      const updatedScores: {[key: string]: {bomb_details: Record<string, number>, score: number, team_id?: string, team_bonus?: number}} = {};
      lastRound.scores.forEach(score => {
        updatedScores[score.player_id] = {
          bomb_details: score.bomb_details,
          score: score.score_change,
          team_id: score.team_id,
          team_bonus: score.team_bonus,
        };
      });
      setRoundScores(updatedScores);
      setIsEditingRound(true);
      setActiveTab('input');
    }
  };

  // 继续下一轮
  const handleContinueNextRound = () => {
    setIsEditingRound(false);
    setActiveTab('input');
  };

  // 关闭错误提示
  const handleErrorDismiss = () => {
    dispatch({ type: 'SET_ERROR', payload: null });
  };

  return (
    <div className="App">
      <header className="App-header">
        <h1>🃏 510K 扑克计算器</h1>
      </header>
      
      <main className="App-main">
        {/* 错误提示 */}
        <ErrorBanner message={error} onDismiss={handleErrorDismiss} />
        
        {/* 加载状态 */}
        <LoadingOverlay visible={loading} message={isEditingRound ? '保存中...' : '加载中...'} />
        
        {!gameStarted ? (
          <GameSetup onStartGame={handleStartGame} />
        ) : (
          <div className="game-section">
            {/* 标签页导航 */}
            <div className="tabs">
              <button 
                className={`tab-button ${activeTab === 'input' ? 'active' : ''}`} 
                onClick={() => setActiveTab('input')}
              >
                📝 输入本轮
              </button>
              <button 
                className={`tab-button ${activeTab === 'scores' ? 'active' : ''}`} 
                onClick={() => setActiveTab('scores')}
              >
                📊 总分情况
              </button>
            </div>

            {/* 输入本轮标签页 */}
            {activeTab === 'input' && (
              <RoundInput
                roundScores={roundScores}
                setRoundScores={setRoundScores}
                onAddRound={handleAddRound}
                isEditing={isEditingRound}
                loading={loading}
              />
            )}

            {/* 总分情况标签页 */}
            {activeTab === 'scores' && (
              <ScoreTable
                players={gameData?.players || []}
                rounds={gameData?.rounds || []}
                onModifyLastRound={handleModifyLastRound}
                onContinueNextRound={handleContinueNextRound}
                hasRounds={rounds.length > 0}
              />
            )}
            
            {/* 游戏控制 */}
            <div className="game-controls">
              <button 
                onClick={handleResetGame} 
                disabled={loading} 
                className="reset-button"
              >
                🔄 重新开始
              </button>
            </div>
          </div>
        )}
      </main>
    </div>
  );
};

export default App;
