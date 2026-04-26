import React, { useState } from 'react';
import { useGame } from '../context/GameContext';
import { setupGame, Team } from '../api';

interface GameSetupProps {
  onStartGame: () => void;
}

export function GameSetup({ onStartGame }: GameSetupProps) {
  const { dispatch } = useGame();
  const [playerNames, setPlayerNames] = useState(['', '', '', '']);
  const [baseAmount, setBaseAmount] = useState(10);
  const [localError, setLocalError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handlePlayerNameChange = (index: number, value: string) => {
    const newNames = [...playerNames];
    newNames[index] = value;
    setPlayerNames(newNames);
    setLocalError(null);
  };

  const validateForm = (): boolean => {
    const emptyNames = playerNames.filter(name => name.trim() === '');
    if (emptyNames.length > 0) {
      setLocalError('请填写所有玩家的姓名');
      return false;
    }

    const duplicateNames = new Set(playerNames.filter(name => name.trim() !== ''));
    if (duplicateNames.size !== playerNames.filter(name => name.trim() !== '').length) {
      setLocalError('玩家姓名不能重复');
      return false;
    }

    if (baseAmount < 1) {
      setLocalError('底金必须大于 0');
      return false;
    }

    return true;
  };

  const handleStartGame = async () => {
    if (!validateForm()) {
      return;
    }

    setIsSubmitting(true);
    try {
      const players = playerNames.map((name, index) => ({
        id: `player_${index + 1}`,
        name: name.trim(),
      }));

      // 创建默认的红队和蓝队
      const teams: Team[] = [
        {
          id: 'team_red',
          name: '红队',
          player_ids: [],
        },
        {
          id: 'team_blue',
          name: '蓝队',
          player_ids: [],
        },
      ];

      await setupGame({ players, teams });
      
      dispatch({ type: 'SET_PLAYERS', payload: players });
      dispatch({ type: 'SET_TEAMS', payload: teams });
      dispatch({ type: 'SET_BASE_AMOUNT', payload: baseAmount });
      dispatch({ type: 'SET_GAME_STARTED', payload: true });
      dispatch({ type: 'SET_ERROR', payload: null });
      
      onStartGame();
    } catch (error) {
      dispatch({ 
        type: 'SET_ERROR', 
        payload: error instanceof Error ? error.message : '游戏设置失败' 
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="setup-section">
      <h2 className="setup-title">🎮 游戏设置</h2>
      
      <div className="setup-description">
        <p>请输入 4 位玩家的姓名和底金金额，开始游戏</p>
      </div>

      <div className="player-inputs">
        {playerNames.map((name, index) => (
          <div key={index} className="player-input">
            <label htmlFor={`player-${index}`}>
              <span className="player-label">玩家 {index + 1}</span>
            </label>
            <input
              id={`player-${index}`}
              type="text"
              value={name}
              onChange={(e) => handlePlayerNameChange(index, e.target.value)}
              placeholder={`请输入玩家 ${index + 1} 的姓名`}
              className="mobile-friendly-input"
              maxLength={20}
              disabled={isSubmitting}
            />
          </div>
        ))}
      </div>

      <div className="base-amount-input">
        <label htmlFor="base-amount">
          <span className="player-label">💰 底金</span>
        </label>
        <input
          id="base-amount"
          type="number"
          value={baseAmount}
          onChange={(e) => setBaseAmount(parseInt(e.target.value) || 0)}
          min="1"
          max="10000"
          placeholder="请输入底金金额"
          className="mobile-friendly-input"
          disabled={isSubmitting}
        />
      </div>

      {localError && (
        <div className="error-message">
          <span className="error-icon">⚠️</span>
          {localError}
        </div>
      )}

      <button 
        onClick={handleStartGame} 
        disabled={isSubmitting} 
        className="start-button"
      >
        {isSubmitting ? '设置中...' : '🚀 开始游戏'}
      </button>
    </div>
  );
}
