"""퀴즈 배틀 - 파이썬 문제를 맞혀 몬스터를 물리칩니다 (9·13차시 확장: 딕셔너리, 클래스)

실행 방법: python 04_quiz_battle.py
자동 테스트: python 04_quiz_battle.py test
"""

# =====================================================================
# 문제를 맞히면 몬스터를 공격하고, 틀리면 공격을 받아요.
# 연속으로 맞히면 콤보가 쌓여 피해가 커져요.
#
# 핵심 아이디어
#   - 문제는 코드가 아니라 데이터예요. QUIZ 에 딕셔너리를 한 줄 더하면 문제가 늘어요.
#     모둠별로 다른 과목의 문제를 넣어 우리 반 게임을 만들어 보세요!
#   - Fighter 클래스 하나로 나와 몬스터를 모두 만들어요. (13차시 붕어빵 틀)
# =====================================================================

import random
import sys

QUIZ = [
    {"q": "print(7 // 2) 의 결과는?", "a": ["3"], "why": "// 는 몫만 구합니다."},
    {"q": "print(7 % 2) 의 결과는?", "a": ["1"], "why": "% 는 나머지입니다."},
    {"q": "print('3' * 3) 의 결과는?", "a": ["333"], "why": "문자열 * 정수는 반복입니다."},
    {"q": "print(len('python')) 의 결과는?", "a": ["6"], "why": "len 은 글자 수를 셉니다."},
    {"q": "리스트 맨 뒤에 값을 추가하는 메서드 이름은?", "a": ["append", "append()"], "why": "리스트.append(값)"},
    {"q": "반복문을 즉시 빠져나가는 키워드는?", "a": ["break"], "why": "continue 는 다음 반복으로 건너뜁니다."},
    {"q": "print([10, 20, 30][1]) 의 결과는?", "a": ["20"], "why": "인덱스는 0부터 시작합니다."},
    {"q": "print(2 ** 5) 의 결과는?", "a": ["32"], "why": "** 는 거듭제곱입니다."},
    {"q": "함수가 값을 돌려줄 때 쓰는 키워드는?", "a": ["return"], "why": "print 는 화면에 보여 줄 뿐입니다."},
    {"q": "print(bool('')) 의 결과는?", "a": ["false"], "why": "빈 문자열은 거짓으로 취급됩니다."},
    {"q": "list(range(1, 4)) 의 원소는 몇 개?", "a": ["3", "3개"], "why": "1, 2, 3 이고 4는 들어가지 않습니다."},
    {"q": "키와 값을 짝지어 저장하는 자료형은?", "a": ["딕셔너리", "dict", "dictionary"], "why": "{'가위': '보'} 처럼 씁니다."},
]


class Fighter:
    """이름과 체력을 가진 전투 참가자. 나와 몬스터가 같은 설계도를 쓴다"""

    def __init__(self, name, hp):
        self.name = name
        self.hp = self.max_hp = hp

    def hurt(self, amount):
        self.hp = max(0, self.hp - amount)       # 0 아래로 내려가지 않게

    def alive(self):
        return self.hp > 0

    def bar(self):
        """체력 막대. 예) 나       [#######...] 21/30"""
        filled = round(self.hp / self.max_hp * 10)
        return f"{self.name:<6} [{'#' * filled}{'.' * (10 - filled)}] {self.hp}/{self.max_hp}"


def is_right(item, text):
    """대소문자와 앞뒤 공백을 무시하고 정답인지 확인한다"""
    return text.strip().lower() in item["a"]


def damage(combo):
    """콤보가 1이면 8, 2면 11, 3 이상이면 14"""
    return 5 + 3 * min(combo, 3)


def play():
    print("=== 퀴즈 배틀 === 문제를 맞혀 버그 몬스터를 물리치세요!")
    me, monster = Fighter("나", 30), Fighter("버그", 45)
    deck = random.sample(QUIZ, len(QUIZ))        # 원본은 그대로 두고 섞은 새 리스트
    combo = 0
    for item in deck:
        print("\n" + me.bar() + "\n" + monster.bar())
        if is_right(item, input(item["q"] + " > ")):
            combo += 1
            monster.hurt(damage(combo))
            print(f"정답! {damage(combo)} 피해" + (f" ({combo}콤보)" if combo > 1 else ""))
        else:
            combo = 0
            me.hurt(10)
            print(f"아쉬워요. 정답은 {item['a'][0]}. {item['why']} (10 피해를 받음)")
        if not (me.alive() and monster.alive()):
            break
    if not monster.alive():
        print("\n버그를 물리쳤습니다!")
    elif not me.alive():
        print("\n쓰러졌습니다. 틀린 문제를 복습하고 다시 도전하세요.")
    else:
        print("\n문제가 모두 떨어졌습니다. 남은 체력이 많은 쪽:", me.name if me.hp > monster.hp else monster.name)


def run_tests():
    hero = Fighter("나", 30)
    hero.hurt(50)
    assert hero.hp == 0 and not hero.alive()
    assert [damage(n) for n in (1, 2, 3, 9)] == [8, 11, 14, 14]
    assert is_right(QUIZ[9], " False ") and not is_right(QUIZ[9], "True")
    # 문제 데이터 검사: 빠진 항목이 없는지, print(...) 문제의 정답이 실제 결과와 같은지
    for item in QUIZ:
        assert set(item) == {"q", "a", "why"} and item["a"]
        if item["q"].startswith("print("):
            code = item["q"][6:item["q"].rindex(") 의")]
            assert str(eval(code)).lower() == item["a"][0], item["q"]
    print(f"테스트 통과! 문제 {len(QUIZ)}개를 확인했습니다.")


if __name__ == "__main__":
    if "test" in sys.argv:
        run_tests()
    else:
        play()
