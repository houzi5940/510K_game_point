#!/usr/bin/env python3
"""
测试修复后的510K游戏计算逻辑，确保所有玩家得分之和为0
"""

import requests
import json

BASE_URL = "http://localhost:8000"

def test_zero_sum_logic():
    print("开始测试510K游戏零和逻辑...")
    
    # 1. 重置游戏
    print("\n1. 重置游戏状态...")
    try:
        response = requests.delete(f"{BASE_URL}/game/reset")
        print(f"重置结果: {response.status_code}")
    except Exception as e:
        print(f"重置游戏失败: {e}")
        return False
    
    # 2. 设置游戏（4个玩家，2个团队）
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
    
    # 3. 添加第一轮（测试基本510K规则）
    print("\n3. 添加第一轮（测试基本510K规则）...")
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
    
    # 4. 获取当前分数并验证零和性质
    print("\n4. 验证零和性质...")
    try:
        response = requests.get(f"{BASE_URL}/game/scores")
        if response.status_code == 200:
            scores_data = response.json()
            print("本轮各玩家得分:")
            total_score = 0
            for player in scores_data["rounds"][0]["scores"]:  # 获取第一轮的得分
                print(f"  {player['player_name']}: {player['score_change']}")
                total_score += player['score_change']
            
            print(f"\n总分: {total_score}")
            
            if abs(total_score) < 0.01:  # 考虑浮点数精度
                print("✓ 零和性质验证通过！所有玩家得分之和为0")
            else:
                print(f"✗ 零和性质验证失败！所有玩家得分之和为 {total_score}，不为0")
                return False
                
            # 验证510K规则: 每位玩家得分变化 = 自身基础得分 × 3 - 其他三位玩家基础得分之和
            print("\n5. 验证510K规则...")
            base_scores = [10, 20, 40, 80]  # 基础得分
            expected_scores = []
            
            for i, base_score in enumerate(base_scores):
                other_scores_sum = sum(base_scores) - base_score
                expected = base_score * 3 - other_scores_sum
                expected_scores.append(expected)
            
            actual_scores = []
            for player in scores_data["rounds"][0]["scores"]:
                actual_scores.append(player['score_change'])
            
            print(f"基础得分: {base_scores}")
            print(f"期望得分: {expected_scores}")
            print(f"实际得分: {actual_scores}")
            
            # 验证每个玩家的得分是否符合510K规则
            all_correct = True
            for i in range(len(expected_scores)):
                if abs(expected_scores[i] - actual_scores[i]) > 0.01:
                    print(f"✗ 玩家{i+1}得分不符合510K规则: 期望{expected_scores[i]}, 实际{actual_scores[i]}")
                    all_correct = False
            
            if all_correct:
                print("✓ 510K规则验证通过！")
            else:
                print("✗ 510K规则验证失败！")
                return False
        else:
            print(f"获取分数失败: {response.status_code}, {response.text}")
            return False
    except Exception as e:
        print(f"获取分数失败: {e}")
        return False
    
    # 5. 测试团队模式下的零和性质
    print("\n6. 测试团队模式下的零和性质...")
    round_data_team = {
        "round_number": 2,
        "base_amount": 10,  # 底金为10
        "scores": [
            {
                "player_id": "player_1",
                "bomb_details": {"5炸": 1},  # 张三有1个5炸，基础得分为10*1=10
                "score_change": 10,  # 基础得分
                "team_id": "team_red",  # 红队成员
                "team_bonus": 1  # 标记为获胜团队成员
            },
            {
                "player_id": "player_2", 
                "bomb_details": {"6炸": 1},  # 李四有1个6炸，基础得分为10*2=20
                "score_change": 20,  # 基础得分
                "team_id": "team_red",  # 红队成员
                "team_bonus": 1  # 标记为获胜团队成员
            },
            {
                "player_id": "player_3",
                "bomb_details": {"7炸": 1},  # 王五有1个7炸，基础得分为10*4=40
                "score_change": 40,  # 基础得分
                "team_id": "team_blue",  # 蓝队成员
                "team_bonus": -1  # 标记为失败团队成员
            },
            {
                "player_id": "player_4",
                "bomb_details": {"8炸": 1},  # 赵六有1个8炸，基础得分为10*8=80
                "score_change": 80,  # 基础得分
                "team_id": "team_blue",  # 蓝队成员
                "team_bonus": -1  # 标记为失败团队成员
            }
        ]
    }
    
    try:
        response = requests.post(f"{BASE_URL}/game/round", json=round_data_team)
        print(f"添加团队轮次结果: {response.status_code}")
        if response.status_code == 200:
            print("成功添加团队轮次")
        else:
            print(f"添加团队轮次失败: {response.text}")
    except Exception as e:
        print(f"添加团队轮次失败: {e}")
        return False
    
    # 7. 获取团队模式下的分数并验证零和性质
    print("\n7. 验证团队模式下的零和性质...")
    try:
        response = requests.get(f"{BASE_URL}/game/scores")
        if response.status_code == 200:
            scores_data = response.json()
            print("团队模式下各玩家最终得分:")
            total_score = 0
            for player in scores_data["players"]:  # 获取总分
                print(f"  {player['name']}: {player['total_score']}")
                total_score += player['total_score']
            
            print(f"\n总分: {total_score}")
            
            if abs(total_score) < 0.01:  # 考虑浮点数精度
                print("✓ 团队模式零和性质验证通过！所有玩家总分之和为0")
                return True
            else:
                print(f"✗ 团队模式零和性质验证失败！所有玩家总分之和为 {total_score}，不为0")
                return False
        else:
            print(f"获取分数失败: {response.status_code}, {response.text}")
            return False
    except Exception as e:
        print(f"获取分数失败: {e}")
        return False

if __name__ == "__main__":
    success = test_zero_sum_logic()
    if success:
        print("\n✓ 所有测试通过！510K游戏计算逻辑修复成功。")
    else:
        print("\n✗ 测试失败！请检查510K游戏计算逻辑。")