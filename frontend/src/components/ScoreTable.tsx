import React from 'react';
import { GameRound, PlayerWithTotalScore } from '../api';

interface ScoreTableProps {
  players: PlayerWithTotalScore[];
  rounds: GameRound[];
  onModifyLastRound: () => void;
  onContinueNextRound: () => void;
  hasRounds: boolean;
}

export function ScoreTable({ 
  players, 
  rounds, 
  onModifyLastRound, 
  onContinueNextRound,
  hasRounds 
}: ScoreTableProps) {
  return (
    <div className="tab-content scores-tab">
      <h2>📊 总分情况</h2>

      <div className="scores-actions">
        {hasRounds && (
          <button
            onClick={onModifyLastRound}
            className="modify-round-button"
          >
            ✏️ 修改上一轮
          </button>
        )}
        <button
          onClick={onContinueNextRound}
          className="continue-round-button"
        >
          ➡️ 继续下一轮
        </button>
      </div>

      {players.length > 0 && rounds.length > 0 ? (
        <div className="scores-display">
          <h3>📈 当前总分</h3>
          
          {/* 总分表格 */}
          <div className="overview-scores-table-container">
            <table className="overview-scores-table">
              <thead>
                <tr>
                  <th>玩家</th>
                  {players.map(player => (
                    <th key={player.id}>{player.name}</th>
                  ))}
                </tr>
              </thead>
            </table>

            <div className="overview-scores-table-body-wrapper">
              <table className="overview-scores-table-body">
                <tbody>
                  {rounds.map((round, roundIndex) => (
                    <tr key={round.round_number}>
                      <td className="round-label">第{round.round_number}轮</td>
                      {players.map(player => {
                        const roundScore = round.scores.find(s => s.player_id === player.id);
                        const scoreChange = roundScore?.score_change || 0;
                        return (
                          <td 
                            key={`${round.round_number}-${player.id}`}
                            className={scoreChange >= 0 ? 'score-positive' : 'score-negative'}
                          >
                            {scoreChange >= 0 ? '+' : ''}{scoreChange}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <table className="overview-scores-table">
              <tfoot>
                <tr>
                  <td className="total-label"><strong>🏆 总分</strong></td>
                  {players.map(player => (
                    <td 
                      key={player.id} 
                      className={`total-score ${player.total_score >= 0 ? 'score-positive' : 'score-negative'}`}
                    >
                      <strong>{player.total_score >= 0 ? '+' : ''}{player.total_score}</strong>
                    </td>
                  ))}
                </tr>
              </tfoot>
            </table>
          </div>

          {/* 各轮详情 */}
          <h3>📋 各轮详情</h3>
          <div className="rounds-details">
            {rounds.map(round => (
              <div key={round.round_number} className="round-detail">
                <div className="round-detail-header">
                  <h4>第 {round.round_number} 轮</h4>
                  <span className="base-amount-badge">底金：¥{round.base_amount}</span>
                </div>
                <table className="scores-table">
                  <thead>
                    <tr>
                      <th>玩家</th>
                      <th>💣 炸弹详情</th>
                      <th>📈 得分变化</th>
                      {round.scores.some(s => s.team_id) && <th>👥 团队</th>}
                    </tr>
                  </thead>
                  <tbody>
                    {round.scores.map(score => (
                      <tr key={`${round.round_number}-${score.player_id}`}>
                        <td className="player-name-cell">{score.player_name}</td>
                        <td className="bomb-details-cell">
                          {Object.entries(score.bomb_details).length > 0 ? (
                            <div className="bomb-tags">
                              {Object.entries(score.bomb_details)
                                .filter(([_, count]) => count > 0)
                                .map(([type, count]) => (
                                  <span key={type} className="bomb-tag">
                                    {type}: {count}
                                  </span>
                                ))}
                            </div>
                          ) : (
                            <span className="no-bombs">无</span>
                          )}
                        </td>
                        <td className={`score-change-cell ${score.score_change >= 0 ? 'score-positive' : 'score-negative'}`}>
                          {score.score_change >= 0 ? '+' : ''}{score.score_change}
                        </td>
                        {round.scores.some(s => s.team_id) && (
                          <td className="team-cell">
                            {score.team_id && (
                              <span className={`team-badge-small ${score.team_id === 'team_red' ? 'team-red' : 'team-blue'}`}>
                                {score.team_id === 'team_red' ? '🔴 红队' : '🔵 蓝队'}
                              </span>
                            )}
                          </td>
                        )}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="no-scores-message">
          <div className="empty-state">
            <span className="empty-icon">📝</span>
            <p>暂无分数数据，请先添加游戏轮次。</p>
          </div>
        </div>
      )}
    </div>
  );
}
