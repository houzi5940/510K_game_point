#!/usr/bin/env python3
"""
调试API返回的数据
"""

import requests
import json

BASE_URL = "http://localhost:8000"

def debug_api_response():
    print("调试API响应...")
    
    # 1. 重置游戏
    print("\n1. 重置游戏状态...")
    try:
        response = requests.delete(f"{BASE_URL}/game/reset")
        print(f"重置结果: {response.status_code}")
    except Exception as e:
        print(f"重置游戏失败: {e}")
        return False
    
    # 2. 设置游戏
    print("\n2. 设置游戏...")
    game_setup_data = {
        "players": [
            {"id": "player_1", "name": "张三"},
            {"id": "player_2", "name": "李四"},
            {"id": "player_3", "name": "王五"},
            {"id": "player_4", "name": "赵六"}
        ],
        "teams": [
            {"id": "team_red", "name": "红队", "player_ids": []},
            {"id": "team_blue", "name": "蓝队", "player_ids": []}
        ]
    }
    
    try:
        response = requests.post(f"{BASE_URL}/game/setup", json=game_setup_data)
        print(f"游戏设置结果: {response.status_code}")
    except Exception as e:
        print(f"设置游戏失败: {e}")
        return False
    
    # 3. 添加第一轮
    print("\n3. 添加第一轮...")
    round_data = {
        "round_number": 1,
        "base_amount": 10,  # 底金为10
        "scores": [
            {
                "player_id": "player_1",
                "bomb_details": {"5炸": 1},  # 张三有1个5炸，基础得分为10*1=10
                "score_change": 10,  # 基础得分
                "team_id": "team_red",  # 红队成员
                "team_bonus": 0  # 暂时不考虑团队胜负
            },
            {
                "player_id": "player_2", 
                "bomb_details": {"6炸": 1},  # 李四有1个6炸，基础得分为10*2=20
                "score_change": 20,  # 基础得分
                "team_id": "team_red",  # 红队成员
                "team_bonus": 0  # 暂时不考虑团队胜负
            },
            {
                "player_id": "player_3",
                "bomb_details": {"7炸": 1},  # 王五有1个7炸，基础得分为10*4=40
                "score_change": 40,  # 基础得分
                "team_id": "team_blue",  # 蓝队成员
                "team_bonus": 0  # 暂时不考虑团队胜负
            },
            {
                "player_id": "player_4",
                "bomb_details": {"8炸": 1},  # 赵六有1个8炸，基础得分为10*8=80
                "score_change": 80,  # 基础得分
                "team_id": "team_blue",  # 蓝队成员
                "team_bonus": 0  # 暂时不考虑团队胜负
            }
        ]
    }
    
    try:
        response = requests.post(f"{BASE_URL}/game/round", json=round_data)
        print(f"添加轮次结果: {response.status_code}")
        if response.status_code == 200:
            print("成功添加第一轮")
        else:
            print(f"添加轮次失败: {response.text}")
    except Exception as e:
        print(f"添加轮次失败: {e}")
        return False
    
    # 4. 获取当前分数
    print("\n4. 获取当前分数...")
    try:
        response = requests.get(f"{BASE_URL}/game/scores")
        if response.status_code == 200:
            scores_data = response.json()
            print("完整响应数据:")
            print(json.dumps(scores_data, indent=2, ensure_ascii=False))
            
            print("\n本轮各玩家得分:")
            total_score = 0
            for player in scores_data["rounds"][0]["scores"]:  # 获取第一轮的得分
                print(f"  {player['player_name']}: {player['score_change']}")
                total_score += player['score_change']
            
            print(f"\n总分: {total_score}")
            
            # 计算理论得分
            base_scores = [10, 20, 40, 80]  # 基础得分
            expected_scores = []
            total_base = sum(base_scores)
            
            for i, base_score in enumerate(base_scores):
                other_scores_sum = total_base - base_score
                expected = base_score * 3 - other_scores_sum
                expected_scores.append(expected)
            
            print(f"\n基础得分: {base_scores}")
            print(f"理论510K得分: {expected_scores}")
            print(f"理论总分: {sum(expected_scores)}")
        else:
            print(f"获取分数失败: {response.status_code}, {response.text}")
            return False
    except Exception as e:
        print(f"获取分数失败: {e}")
        return False

if __name__ == "__main__":
    debug_api_response()