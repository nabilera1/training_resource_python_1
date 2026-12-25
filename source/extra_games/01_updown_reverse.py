"""거꾸로 업다운 - 내가 정한 수를 컴퓨터가 맞힙니다 (4·8차시 확장: 이진 탐색)

실행 방법: python 01_updown_reverse.py
자동 테스트: python 01_updown_reverse.py test
"""

# =====================================================================
# 업다운 게임의 역할을 바꾸었어요.
#   내가 1~100 중 하나를 마음속으로 정하면, 컴퓨터가 수를 말해요.
#   나는 "업"(더 커) / "다운"(더 작아) / "정답" 으로 대답해요.
#
# 핵심 아이디어: 이진 탐색
#   남은 범위의 한가운데를 고르면 후보가 매번 절반으로 줄어요.
#   100 → 50 → 25 → 12 → 6 → 3 → 1  그래서 7번 안에 반드시 맞혀요.
#   만약 후보가 0개가 되면? 대답 중에 잘못된 것이 있었다는 뜻이에요!
# =====================================================================

import sys

LOW, HIGH = 1, 100
ANSWERS = {"업": "up", "u": "up", "다운": "down", "d": "down", "정답": "yes", "y": "yes"}


def middle(low, high):
    """범위의 가운데 수 (소수가 되지 않도록 // 로 나눈다)"""
    return (low + high) // 2


def narrow(low, high, guess, answer):
    """대답을 듣고 좁아진 범위 (새 low, 새 high)를 돌려준다"""
    if answer == "up":
        return guess + 1, high
    return low, guess - 1


def ask(guess, turn):
    """업 / 다운 / 정답 중 하나가 들어올 때까지 다시 묻는다"""
    while True:
        text = input(f"[{turn}번째] 혹시 {guess}? (업/다운/정답) > ").strip().lower()
        if text in ANSWERS:
            return ANSWERS[text]
        print("업, 다운, 정답 중에서 대답해 주세요.")


def play():
    print(f"=== 거꾸로 업다운 === {LOW}~{HIGH} 중 하나를 마음속으로 정하세요!")
    low, high, turn = LOW, HIGH, 0
    while low <= high:                       # 후보가 하나라도 남아 있는 동안
        turn += 1
        guess = middle(low, high)
        answer = ask(guess, turn)
        if answer == "yes":
            print(f"{turn}번 만에 맞혔습니다!")
            return
        low, high = narrow(low, high, guess, answer)
        print(f"   남은 후보: {max(0, high - low + 1)}개")
    print("어? 남은 수가 없어요. 대답 중에 틀린 것이 있었나 봐요.")


def run_tests():
    """1~100 의 모든 수를 7번 안에 맞히는지 확인한다"""
    worst = 0
    for secret in range(LOW, HIGH + 1):
        low, high, turn = LOW, HIGH, 0
        while True:
            turn += 1
            guess = middle(low, high)
            if guess == secret:
                break
            low, high = narrow(low, high, guess, "up" if guess < secret else "down")
        worst = max(worst, turn)
    assert worst == 7, worst
    print(f"테스트 통과! 가장 오래 걸린 경우: {worst}번")


if __name__ == "__main__":
    if "test" in sys.argv:
        run_tests()
    else:
        play()
