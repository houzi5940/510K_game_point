#!/usr/bin/env python3
"""
全面测试团队分数计算逻辑
"""

import requests
import json

BASE_URL = "http://localhost:8000"

def test_comprehensive_scoring_logic():
    print("开始全面测试团队分数计算逻辑...")
    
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
    
    # 测试场景1: 红队获胜
    print("\n3. 测试场景1 - 红队获胜...")
    round_data_1 = {
        "round_number": 1,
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
        response = requests.post(f"{BASE_URL}/game/round", json=round_data_1)
        print(f"添加轮次1结果: {response.status_code}")
        if response.status_code == 200:
            print("成功添加第一轮")
        else:
            print(f"添加轮次失败: {response.text}")
    except Exception as e:
        print(f"添加轮次失败: {e}")
        return False
    
    # 获取当前分数
    try:
        response = requests.get(f"{BASE_URL}/game/scores")
        if response.status_code == 200:
            scores_data = response.json()
            print("当前分数 (场景1 - 红队获胜):")
            for player in scores_data["players"]:
                print(f"  {player['name']}: {player['total_score']}")
            
            # 验证团队分数计算逻辑
            # 红队获胜：张三(10+10=20)，李四(20+10=30)
            # 蓝队失败：王五(40-10=30)，赵六(80-10=70)
            expected_scores_1 = {
                "张三": 20,  # 基础10 + 胜利10 = 20
                "李四": 30,  # 基础20 + 胜利10 = 30
                "王五": 30,  # 基础40 - 失败10 = 30
                "赵六": 70   # 基础80 - 失败10 = 70
            }
            
            print("\n验证结果 (场景1):")
            all_correct = True
            for player in scores_data["players"]:
                expected = expected_scores_1[player['name']]
                actual = player['total_score']
                if actual == expected:
                    print(f"  ✓ {player['name']}: 期望 {expected}, 实际 {actual}")
                else:
                    print(f"  ✗ {player['name']}: 期望 {expected}, 实际 {actual}")
                    all_correct = False
                    
            if all_correct:
                print("  ✓ 场景1测试通过!")
            else:
                print("  ✗ 场景1测试失败!")
                return False
        else:
            print(f"获取分数失败: {response.status_code}, {response.text}")
            return False
    except Exception as e:
        print(f"获取分数失败: {e}")
        return False
    
    # 测试场景2: 蓝队获胜
    print("\n4. 测试场景2 - 蓝队获胜...")
    round_data_2 = {
        "round_number": 2,
        "base_amount": 15,  # 底金为15
        "scores": [
            {
                "player_id": "player_1",
                "bomb_details": {"5炸": 2},  # 张三有2个5炸，基础得分为15*2=30
                "score_change": 30,  # 基础得分
                "team_id": "team_red",  # 红队成员
                "team_bonus": -1  # 标记为失败团队成员
            },
            {
                "player_id": "player_2", 
                "bomb_details": {"6炸": 1},  # 李四有1个6炸，基础得分为15*2=30
                "score_change": 30,  # 基础得分
                "team_id": "team_red",  # 红队成员
                "team_bonus": -1  # 标记为失败团队成员
            },
            {
                "player_id": "player_3",
                "bomb_details": {"7炸": 1},  # 王五有1个7炸，基础得分为15*4=60
                "score_change": 60,  # 基础得分
                "team_id": "team_blue",  # 蓝队成员
                "team_bonus": 1  # 标记为获胜团队成员
            },
            {
                "player_id": "player_4",
                "bomb_details": {"8炸": 1},  # 赵六有1个8炸，基础得分为15*8=120
                "score_change": 120,  # 基础得分
                "team_id": "team_blue",  # 蓝队成员
                "team_bonus": 1  # 标记为获胜团队成员
            }
        ]
    }
    
    try:
        response = requests.post(f"{BASE_URL}/game/round", json=round_data_2)
        print(f"添加轮次2结果: {response.status_code}")
        if response.status_code == 200:
            print("成功添加第二轮")
        else:
            print(f"添加轮次失败: {response.text}")
    except Exception as e:
        print(f"添加轮次失败: {e}")
        return False
    
    # 获取当前分数
    try:
        response = requests.get(f"{BASE_URL}/game/scores")
        if response.status_code == 200:
            scores_data = response.json()
            print("当前分数 (场景2 - 蓝队获胜):")
            for player in scores_data["players"]:
                print(f"  {player['name']}: {player['total_score']}")
            
            # 计算期望分数
            # 轮次1: 张三20, 李四30, 王五30, 赵六70
            # 轮次2: 张三(20+30-15=35), 李四(30+30-15=45), 王五(30+60+15=105), 赵六(70+120+15=205)
            expected_scores_2 = {
                "张三": 35,  # 轮次1: 20 + 轮次2: (30-15) = 35
                "李四": 45,  # 轮次1: 30 + 轮次2: (30-15) = 45
                "王五": 105, # 轮次1: 30 + 轮次2: (60+15) = 105
                "赵六": 205  # 轮次1: 70 + 轮次2: (120+15) = 205
            }
            
            print("\n验证结果 (场景2):")
            all_correct = True
            for player in scores_data["players"]:
                expected = expected_scores_2[player['name']]
                actual = player['total_score']
                if actual == expected:
                    print(f"  ✓ {player['name']}: 期望 {expected}, 实际 {actual}")
                else:
                    print(f"  ✗ {player['name']}: 期望 {expected}, 实际 {actual}")
                    all_correct = False
                    
            if all_correct:
                print("  ✓ 场景2测试通过!")
            else:
                print("  ✗ 场景2测试失败!")
                return False
        else:
            print(f"获取分数失败: {response.status_code}, {response.text}")
            return False
    except Exception as e:
        print(f"获取分数失败: {e}")
        return False
    
    # 测试场景3: 没有团队获胜（平局）
    print("\n5. 测试场景3 - 无团队获胜...")
    round_data_3 = {
        "round_number": 3,
        "base_amount": 20,  # 底金为20
        "scores": [
            {
                "player_id": "player_1",
                "bomb_details": {"5炸": 1},  # 张三有1个5炸，基础得分为20*1=20
                "score_change": 20,  # 基础得分
                "team_id": "team_red",  # 红队成员
                "team_bonus": 0  # 无团队获胜
            },
            {
                "player_id": "player_2", 
                "bomb_details": {"6炸": 2},  # 李四有2个6炸，基础得分为20*4=80
                "score_change": 80,  # 基础得分
                "team_id": "team_red",  # 红队成员
                "team_bonus": 0  # 无团队获胜
            },
            {
                "player_id": "player_3",
                "bomb_details": {"7炸": 1},  # 王五有1个7炸，基础得分为20*4=80
                "score_change": 80,  # 基础得分
                "team_id": "team_blue",  # 蓝队成员
                "team_bonus": 0  # 无团队获胜
            },
            {
                "player_id": "player_4",
                "bomb_details": {"9炸": 1},  # 赵六有1个9炸，基础得分为20*16=320
                "score_change": 320,  # 基础得分
                "team_id": "team_blue",  # 蓝队成员
                "team_bonus": 0  # 无团队获胜
            }
        ]
    }
    
    try:
        response = requests.post(f"{BASE_URL}/game/round", json=round_data_3)
        print(f"添加轮次3结果: {response.status_code}")
        if response.status_code == 200:
            print("成功添加第三轮")
        else:
            print(f"添加轮次失败: {response.text}")
    except Exception as e:
        print(f"添加轮次失败: {e}")
        return False
    
    # 获取当前分数
    try:
        response = requests.get(f"{BASE_URL}/game/scores")
        if response.status_code == 200:
            scores_data = response.json()
            print("当前分数 (场景3 - 无团队获胜):")
            for player in scores_data["players"]:
                print(f"  {player['name']}: {player['total_score']}")
            
            # 计算期望分数
            # 前两轮: 张三35, 李四45, 王五105, 赵六205
            # 轮次3: 张三(35+20=55), 李四(45+80=125), 王五(105+80=185), 赵六(205+320=525)
            expected_scores_3 = {
                "张三": 55,  # 轮次1+2: 35 + 轮次3: 20 = 55
                "李四": 125, # 轮次1+2: 45 + 轮次3: 80 = 125
                "王五": 185, # 轮次1+2: 105 + 轮次3: 80 = 185
                "赵六": 525  # 轮次1+2: 205 + 轮次3: 320 = 525
            }
            
            print("\n验证结果 (场景3):")
            all_correct = True
            for player in scores_data["players"]:
                expected = expected_scores_3[player['name']]
                actual = player['total_score']
                if actual == expected:
                    print(f"  ✓ {player['name']}: 期望 {expected}, 实际 {actual}")
                else:
                    print(f"  ✗ {player['name']}: 期望 {expected}, 实际 {actual}")
                    all_correct = False
                    
            if all_correct:
                print("  ✓ 场景3测试通过!")
            else:
                print("  ✗ 场景3测试失败!")
                return False
        else:
            print(f"获取分数失败: {response.status_code}, {response.text}")
            return False
    except Exception as e:
        print(f"获取分数失败: {e}")
        return False
    
    return True

if __name__ == "__main__":
    success = test_comprehensive_scoring_logic()
    if success:
        print("\n✓ 所有测试通过！团队分数计算功能正常工作。")
    else:
        print("\n✗ 测试失败！请检查团队分数计算功能。")