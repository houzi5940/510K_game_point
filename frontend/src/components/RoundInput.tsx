import React, { useState, useMemo } from 'react';
import { useGame } from '../context/GameContext';
import { Player, Team, GameRound } from '../api';

interface RoundScoreData {
  bomb_details: Record<string, number>;
  score: number;
  team_id?: string;
  team_bonus?: number;
}

interface RoundInputProps {
  roundScores: Record<string, RoundScoreData>;
  setRoundScores: React.Dispatch<React.SetStateAction<Record<string, RoundScoreData>>>;
  onAddRound: () => void;
  isEditing: boolean;
  loading: boolean;
}

const BOMB_TYPES = ['5 炸', '6 炸', '7 炸', '8 炸', '9 炸'];

export function RoundInput({ 
  roundScores, 
  setRoundScores, 
  onAddRound, 
  isEditing,
  loading 
}: RoundInputProps) {
  const { state } = useGame();
  const { players, currentRound, baseAmount } = state;
  const [activeUserTab, setActiveUserTab] = useState(0);
  
  // 根据 roundScores 计算当前获胜团队
  const winningTeam = useMemo(() => {
    for (const playerId of Object.keys(roundScores)) {
      const playerData = roundScores[playerId];
      if (playerData?.team_bonus && playerData.team_bonus > 0 && playerData.team_id) {
        return playerData.team_id;
      }
    }
    return '';
  }, [roundScores]);

  // 计算基础得分
  const calculateBaseScore = (bombDetails: Record<string, number>): number => {
    let baseScore = 0;
    baseScore += (bombDetails['5 炸'] || 0) * (baseAmount * 1);
    baseScore += (bombDetails['6 炸'] || 0) * (baseAmount * 2);
    baseScore += (bombDetails['7 炸'] || 0) * (baseAmount * 4);
    baseScore += (bombDetails['8 炸'] || 0) * (baseAmount * 8);
    baseScore += (bombDetails['9 炸'] || 0) * (baseAmount * 16);
    return baseScore;
  };

  // 计算得分变化
  const scoreChanges = useMemo(() => {
    const baseScores: Record<string, number> = {};
    players.forEach(player => {
      baseScores[player.id] = calculateBaseScore(
        roundScores[player.id]?.bomb_details || {}
      );
    });

    const totalBaseScore = Object.values(baseScores).reduce((sum, score) => sum + score, 0);
    const changes: Record<string, number> = {};
    
    players.forEach(player => {
      const playerBaseScore = baseScores[player.id] || 0;
      changes[player.id] = playerBaseScore * 3 - (totalBaseScore - playerBaseScore);
    });

    // 应用团队加成
    if (winningTeam) {
      players.forEach(player => {
        const playerTeam = roundScores[player.id]?.team_id;
        if (playerTeam === winningTeam) {
          changes[player.id] += baseAmount;
        } else if (playerTeam) {
          changes[player.id] -= baseAmount;
        }
      });
    }

    return changes;
  }, [roundScores, players, baseAmount, winningTeam]);

  // 处理炸弹详情变化
  const handleBombDetailChange = (playerId: string, bombType: string, value: string) => {
    setRoundScores(prev => {
      const updated = { ...prev };
      if (!updated[playerId]) {
        updated[playerId] = { bomb_details: {}, score: 0 };
      }
      const bombCount = parseInt(value) || 0;
      updated[playerId] = {
        ...updated[playerId],
        bomb_details: {
          ...updated[playerId].bomb_details,
          [bombType]: Math.max(0, Math.min(10, bombCount)), // 限制 0-10
        },
      };
      return updated;
    });
  };

  // 处理团队分配
  const handleAddToTeam = (playerId: string, teamId: string) => {
    if (!playerId) return;
    setRoundScores(prev => {
      const updated = { ...prev };
      if (!updated[playerId]) {
        updated[playerId] = { bomb_details: {}, score: 0, team_id: teamId, team_bonus: 0 };
      } else {
        updated[playerId] = { ...updated[playerId], team_id: teamId };
      }
      return updated;
    });
  };

  const handleRemoveFromTeam = (playerId: string) => {
    setRoundScores(prev => {
      const updated = { ...prev };
      if (updated[playerId]) {
        updated[playerId] = { ...updated[playerId], team_id: undefined };
      }
      return updated;
    });
  };

  // 处理获胜团队选择
  const handleWinningTeamChange = (teamId: string) => {
    setRoundScores(prev => {
      const updated = { ...prev };
      Object.keys(updated).forEach(playerId => {
        const playerTeamId = updated[playerId].team_id;
        if (playerTeamId === teamId && teamId !== '') {
          updated[playerId] = { ...updated[playerId], team_bonus: 1 };
        } else if (playerTeamId && teamId !== '') {
          updated[playerId] = { ...updated[playerId], team_bonus: -1 };
        } else {
          updated[playerId] = { ...updated[playerId], team_bonus: 0 };
        }
      });
      return updated;
    });
  };

  // 快捷操作：清空所有炸弹
  const handleClearAllBombs = () => {
    setRoundScores(prev => {
      const updated = { ...prev };
      Object.keys(updated).forEach(playerId => {
        updated[playerId] = { ...updated[playerId], bomb_details: {} };
      });
      return updated;
    });
  };

  // 快捷操作：设置相同炸弹数量
  const handleQuickSetBombs = (playerId: string, bombType: string, count: number) => {
    setRoundScores(prev => {
      const updated = { ...prev };
      if (!updated[playerId]) {
        updated[playerId] = { bomb_details: {}, score: 0 };
      }
      updated[playerId] = {
        ...updated[playerId],
        bomb_details: { ...updated[playerId].bomb_details, [bombType]: count },
      };
      return updated;
    });
  };

  return (
    <div className="tab-content">
      <div className="round-header">
        <h2>第 {currentRound} 轮</h2>
        <div className="base-amount-display">
          <span className="label">底金：</span>
          <span className="value">¥{baseAmount}</span>
        </div>
      </div>

      {/* 快捷操作栏 */}
      <div className="quick-actions">
        <button onClick={handleClearAllBombs} className="quick-action-btn">
          🗑️ 清空所有
        </button>
        <span className="quick-action-hint">💡 点击数字快速设置炸弹数量</span>
      </div>

      {/* 团队分配 */}
      {players.length > 0 && (
        <div className="team-allocation-section">
          <h3>👥 团队分配</h3>
          <div className="team-setup">
            <div className="team-column team-red">
              <h4>🔴 红队</h4>
              {players
                .filter(player => roundScores[player.id]?.team_id === 'team_red')
                .map(player => (
                  <div key={player.id} className="team-player">
                    <span className="player-name">{player.name}</span>
                    <button
                      onClick={() => handleRemoveFromTeam(player.id)}
                      className="remove-from-team-btn"
                      title="移除"
                    >
                      ✕
                    </button>
                  </div>
                ))}
              <select
                onChange={(e) => handleAddToTeam(e.target.value, 'team_red')}
                value=""
                className="mobile-friendly-select"
              >
                <option value="">+ 添加到红队</option>
                {players
                  .filter(
                    player =>
                      !roundScores[player.id]?.team_id ||
                      roundScores[player.id]?.team_id !== 'team_red'
                  )
                  .map(player => (
                    <option key={player.id} value={player.id}>
                      {player.name}
                    </option>
                  ))}
              </select>
            </div>

            <div className="team-column team-blue">
              <h4>🔵 蓝队</h4>
              {players
                .filter(player => roundScores[player.id]?.team_id === 'team_blue')
                .map(player => (
                  <div key={player.id} className="team-player">
                    <span className="player-name">{player.name}</span>
                    <button
                      onClick={() => handleRemoveFromTeam(player.id)}
                      className="remove-from-team-btn"
                      title="移除"
                    >
                      ✕
                    </button>
                  </div>
                ))}
              <select
                onChange={(e) => handleAddToTeam(e.target.value, 'team_blue')}
                value=""
                className="mobile-friendly-select"
              >
                <option value="">+ 添加到蓝队</option>
                {players
                  .filter(
                    player =>
                      !roundScores[player.id]?.team_id ||
                      roundScores[player.id]?.team_id !== 'team_blue'
                  )
                  .map(player => (
                    <option key={player.id} value={player.id}>
                      {player.name}
                    </option>
                  ))}
              </select>
            </div>
          </div>
        </div>
      )}

      {/* 玩家标签页 */}
      <div className="mobile-user-tabs">
        <div className="mobile-user-tab-buttons">
          {players.map((player, index) => (
            <button
              key={player.id}
              className={`mobile-user-tab-button ${activeUserTab === index ? 'active' : ''}`}
              onClick={() => setActiveUserTab(index)}
            >
              {player.name}
              {roundScores[player.id]?.team_id && (
                <span className="team-badge">
                  {roundScores[player.id]?.team_id === 'team_red' ? '🔴' : '🔵'}
                </span>
              )}
            </button>
          ))}
        </div>

        {players.map((player, index) => (
          <div
            key={player.id}
            className={`mobile-user-tab-content ${activeUserTab === index ? 'active' : ''}`}
          >
            {activeUserTab === index && (
              <>
                {/* 本轮得分汇总 */}
                <div className="all-scores-summary-mobile">
                  <h4>📊 本轮得分汇总</h4>
                  <div className="all-scores-grid">
                    {players.map(p => (
                      <div
                        key={p.id}
                        className={`score-card ${scoreChanges[p.id] >= 0 ? 'positive' : 'negative'}`}
                      >
                        <div className="player-name-small">{p.name}</div>
                        <div className="score-value-large">
                          {scoreChanges[p.id] >= 0 ? '+' : ''}{scoreChanges[p.id] || 0}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* 玩家信息 */}
                <div className="player-name">
                  {player.name}
                  {roundScores[player.id]?.team_id && (
                    <span className="team-indicator">
                      ({roundScores[player.id]?.team_id === 'team_red' ? '红队' : '蓝队'})
                    </span>
                  )}
                </div>

                {/* 炸弹输入 */}
                <div className="input-group">
                  <label>💣 炸弹详情:</label>
                  <div className="bomb-types-input">
                    {BOMB_TYPES.map(bombType => (
                      <div key={bombType} className="bomb-type-input">
                        <span className="bomb-label">{bombType}:</span>
                        <div className="bomb-input-group">
                          <input
                            type="number"
                            min="0"
                            max="10"
                            value={roundScores[player.id]?.bomb_details[bombType] || 0}
                            onChange={(e) =>
                              handleBombDetailChange(player.id, bombType, e.target.value)
                            }
                            className="mobile-friendly-input small-input"
                          />
                          <div className="quick-set-buttons">
                            {[0, 1, 2].map(num => (
                              <button
                                key={num}
                                onClick={() => handleQuickSetBombs(player.id, bombType, num)}
                                className="quick-set-btn"
                                type="button"
                              >
                                {num}
                              </button>
                            ))}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* 得分显示 */}
                <div className="input-group">
                  <label>📈 得分变化:</label>
                  <input
                    type="text"
                    value={`${scoreChanges[player.id] >= 0 ? '+' : ''}${scoreChanges[player.id] || 0}`}
                    readOnly
                    className={`mobile-friendly-input readonly-input ${
                      scoreChanges[player.id] >= 0 ? 'score-positive' : 'score-negative'
                    }`}
                  />
                </div>
              </>
            )}
          </div>
        ))}
      </div>

      {/* 获胜团队选择 */}
      <div className="winning-team-section">
        <h3>🏆 选择获胜团队</h3>
        <div className="winning-team-options">
          <label className="team-option">
            <input
              type="radio"
              name="winning-team"
              checked={winningTeam === 'team_red'}
              onChange={() => handleWinningTeamChange('team_red')}
            />
            <span className="option-text">🔴 红队获胜</span>
          </label>
          <label className="team-option">
            <input
              type="radio"
              name="winning-team"
              checked={winningTeam === 'team_blue'}
              onChange={() => handleWinningTeamChange('team_blue')}
            />
            <span className="option-text">🔵 蓝队获胜</span>
          </label>
          <label className="team-option">
            <input
              type="radio"
              name="winning-team"
              checked={winningTeam === ''}
              onChange={() => handleWinningTeamChange('')}
            />
            <span className="option-text">⚖️ 无获胜团队</span>
          </label>
        </div>
      </div>

      {/* 操作按钮 */}
      <div className="round-actions">
        <button 
          onClick={onAddRound} 
          disabled={loading} 
          className="add-round-button"
        >
          {isEditing ? '💾 保存修改' : '✅ 添加本轮'}
        </button>
      </div>
    </div>
  );
}
