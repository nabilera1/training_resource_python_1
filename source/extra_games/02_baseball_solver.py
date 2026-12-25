"""숫자 야구 해결사 - 컴퓨터가 후보를 지워 가며 맞힙니다 (6·8차시 확장: 완전 탐색)

실행 방법: python 02_baseball_solver.py
자동 테스트: python 02_baseball_solver.py test
"""

# =====================================================================
# 내가 서로 다른 숫자 3개(1~9)를 정하면 컴퓨터가 맞혀요.
# 컴퓨터가 수를 말하면 나는 스트라이크와 볼의 수를 "1 2"처럼 대답해요.
#
# 핵심 아이디어: 가능한 답을 모두 적어 두고, 대답과 맞지 않는 것을 지운다.
#   처음 후보는 9 x 8 x 7 = 504개.
#   "471은 1S 1B" 라는 대답을 들으면, 471과 비교해서 1S 1B 가 나오는 수만 남겨요.
#   6차시에 만든 스트라이크·볼 계산을 그대로 다시 사용한다는 점이 중요해요!
# =====================================================================

import random
import sys
from itertools import permutations


def score(guess, answer):
    """(스트라이크, 볼)을 튜플로 돌려준다"""
    strike = sum(g == a for g, a in zip(guess, answer))      # zip: 같은 자리끼리 짝짓기
    common = len(set(guess) & set(answer))                   # &: 두 집합에 모두 있는 숫자
    return strike, common - strike


def all_candidates():
    """서로 다른 숫자 3개로 만들 수 있는 모든 경우 (504개)"""
    return ["".join(p) for p in permutations("123456789", 3)]


def keep(candidates, guess, result):
    """guess 에 대한 대답 result 와 맞는 후보만 남긴다"""
    return [c for c in candidates if score(guess, c) == result]


def ask(guess, turn):
    """스트라이크와 볼을 올바르게 입력할 때까지 다시 묻는다"""
    while True:
        parts = input(f"[{turn}번째] {guess}! 스트라이크와 볼은? (예: 1 2) > ").split()
        if len(parts) == 2 and all(p in ("0", "1", "2", "3") for p in parts):
            strike, ball = map(int, parts)
            if strike + ball <= 3 and (strike, ball) != (2, 1):   # 2S 1B 는 나올 수 없어요. 왜일까요?
                return strike, ball
        print("스트라이크 수와 볼 수를 띄어서 입력하세요. 예: 0 1")


def play():
    print("=== 숫자 야구 해결사 === 1~9 중 서로 다른 숫자 3개를 종이에 적어 두세요!")
    candidates, turn = all_candidates(), 0
    while candidates:
        turn += 1
        guess = random.choice(candidates)
        result = ask(guess, turn)
        if result == (3, 0):
            print(f"{turn}번 만에 맞혔습니다!")
            return
        candidates = keep(candidates, guess, result)
        print(f"   남은 후보: {len(candidates)}개", candidates if len(candidates) <= 5 else "")
    print("남은 후보가 없어요. 스트라이크와 볼을 다시 확인해 보세요.")


def run_tests():
    assert score("175", "471") == (1, 1)
    assert score("538", "358") == (1, 2)
    assert score("456", "123") == (0, 0)
    assert len(all_candidates()) == 504
    random.seed(1)
    turns = []
    for answer in all_candidates():
        candidates, turn = all_candidates(), 0
        while True:
            turn += 1
            guess = random.choice(candidates)
            if guess == answer:
                break
            candidates = keep(candidates, guess, score(guess, answer))
            assert answer in candidates          # 정답은 절대로 지워지면 안 돼요.
        turns.append(turn)
    print(f"테스트 통과! 평균 {sum(turns) / len(turns):.2f}번, 최대 {max(turns)}번")


if __name__ == "__main__":
    if "test" in sys.argv:
        run_tests()
    else:
        play()
