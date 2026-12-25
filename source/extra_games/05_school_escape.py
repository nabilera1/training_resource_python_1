"""방과 후 학교 탈출 - 방을 옮겨 다니는 이야기 게임 (9·20차시 확장: 딕셔너리 지도, 파일 저장)

실행 방법: python 05_school_escape.py
자동 테스트: python 05_school_escape.py test
"""

# =====================================================================
# 늦은 저녁, 학교 문이 잠겼어요. 물건을 찾아 현관문을 열고 나가세요.
#
# 명령:  북 / 남 / 동 / 서   이동
#        줍기 물건   쓰기 물건   가방   저장   불러오기   끝
#
# 핵심 아이디어
#   - 지도는 딕셔너리 안의 딕셔너리예요. ROOMS["복도"]["길"]["북"] → "정보실"
#   - 게임 상태(state)도 딕셔너리 하나에 모아 두어서, json 으로 그대로 저장할 수 있어요.
#   - ROOMS 만 바꾸면 우리 학교, 우주선, 고성 등 다른 이야기가 돼요.
# =====================================================================

import json
import sys

SAVE_FILE = "escape_save.json"

ROOMS = {
    "교실": {"설명": "불 꺼진 교실. 책상 위에 무언가 반짝인다.", "길": {"동": "복도"}, "물건": ["손전등"]},
    "복도": {"설명": "긴 복도. 북쪽은 정보실, 동쪽은 현관, 남쪽은 과학실이다.",
             "길": {"서": "교실", "북": "정보실", "동": "현관", "남": "과학실"}, "물건": []},
    "정보실": {"설명": "모니터에 '비밀번호는 이진수 1010'이라고 적혀 있다.", "길": {"남": "복도"}, "물건": ["메모"]},
    "과학실": {"설명": "너무 어두워 아무것도 보이지 않는다.", "길": {"북": "복도"}, "물건": []},
    "현관": {"설명": "현관문이 잠겨 있다. 열쇠 구멍과 숫자판이 보인다.", "길": {"서": "복도"}, "물건": []},
}


def new_game():
    """처음 상태. 물건 위치는 게임 중에 바뀌므로 ROOMS 와 따로 복사해 둔다"""
    return {"방": "교실", "가방": [], "물건": {name: room["물건"][:] for name, room in ROOMS.items()},
            "불": False, "열쇠": False, "탈출": False, "걸음": 0}


def move(state, direction):
    """그쪽으로 길이 있으면 이동하고, 보여 줄 문장을 돌려준다"""
    road = ROOMS[state["방"]]["길"]
    if direction not in road:
        return "그쪽으로는 갈 수 없다."
    state["방"] = road[direction]
    state["걸음"] += 1
    return look(state)


def look(state):
    room = state["방"]
    text = f"[{room}] {ROOMS[room]['설명']}"
    if room == "과학실" and state["불"]:
        text = "[과학실] 손전등 불빛 아래 실험대가 보인다."
    items = state["물건"][room]
    return text + (f"\n보이는 물건: {', '.join(items)}" if items else "")


def take(state, item):
    here = state["물건"][state["방"]]
    if item not in here:
        return "그런 물건은 보이지 않는다."
    here.remove(item)
    state["가방"].append(item)
    return f"{item}을(를) 가방에 넣었다."


def use(state, item):
    """물건을 쓴다. (방, 물건) 짝에 따라 다른 일이 일어난다"""
    if item not in state["가방"]:
        return "가방에 그 물건이 없다."
    where = (state["방"], item)
    if where == ("과학실", "손전등") and not state["불"]:
        state["불"] = True
        state["물건"]["과학실"].append("열쇠")
        return "손전등을 켰다. 실험대 위에 열쇠가 있다!"
    if where == ("현관", "열쇠"):
        state["열쇠"] = True
        return "열쇠가 돌아갔다. 이제 숫자판에 비밀번호를 입력해야 한다. (예: 번호 1234)"
    if item == "메모":
        return "메모: 이진수를 십진수로 바꿔서 누를 것."
    return "여기서는 쓸모가 없어 보인다."


def dial(state, number):
    if state["방"] != "현관" or not state["열쇠"]:
        return "지금은 번호를 누를 수 없다."
    if number != str(int("1010", 2)):            # int(문자열, 2): 이진수 → 십진수
        return "삑! 틀린 번호다."
    state["탈출"] = True
    return f"철컥, 문이 열렸다! {state['걸음']}걸음 만에 탈출했다."


def command(state, text):
    """명령 한 줄을 처리하고, 화면에 보여 줄 문장을 돌려준다"""
    verb, _, noun = text.strip().partition(" ")  # "줍기 손전등" → "줍기", " ", "손전등"
    noun = noun.strip()
    if verb in ("북", "남", "동", "서"):
        return move(state, verb)
    if verb == "줍기":
        return take(state, noun)
    if verb == "쓰기":
        return use(state, noun)
    if verb == "번호":
        return dial(state, noun)
    if verb == "가방":
        return "가방: " + (", ".join(state["가방"]) or "비어 있음")
    if verb == "저장":
        with open(SAVE_FILE, "w", encoding="utf-8") as f:
            json.dump(state, f, ensure_ascii=False)
        return "저장했다."
    if verb == "불러오기":
        try:
            with open(SAVE_FILE, encoding="utf-8") as f:
                state.update(json.load(f))
            return "불러왔다.\n" + look(state)
        except (FileNotFoundError, json.JSONDecodeError):
            return "저장된 게임이 없다."
    return "알 수 없는 명령이다. 북/남/동/서, 줍기, 쓰기, 가방, 저장, 불러오기, 끝"


def play():
    state = new_game()
    print("=== 방과 후 학교 탈출 ===")
    print("명령: 북/남/동/서, 줍기 물건, 쓰기 물건, 가방, 저장, 불러오기, 끝\n")
    print(look(state))
    while not state["탈출"]:
        text = input("\n> ")
        if text.strip() == "끝":
            print("다음에 다시 도전하세요.")
            break
        print(command(state, text))


def run_tests():
    # 1) 지도 검사: 모든 길이 진짜 방으로 이어지고, 되돌아올 수 있는지
    opposite = {"북": "남", "남": "북", "동": "서", "서": "동"}
    for name, room in ROOMS.items():
        for direction, target in room["길"].items():
            assert ROOMS[target]["길"][opposite[direction]] == name, (name, direction)
    # 2) 정답대로 진행하면 탈출할 수 있는지
    state = new_game()
    for text in ["줍기 손전등", "동", "남", "쓰기 손전등", "줍기 열쇠", "북", "동", "번호 10", "쓰기 열쇠", "번호 1010"]:
        command(state, text)
    assert not state["탈출"]
    command(state, "번호 10")
    assert state["탈출"] and state["걸음"] == 4
    # 3) 새 게임을 시작하면 물건이 제자리에 있는지
    assert new_game()["물건"]["교실"] == ["손전등"]
    print("테스트 통과! 지도와 탈출 경로를 확인했습니다.")


if __name__ == "__main__":
    if "test" in sys.argv:
        run_tests()
    else:
        play()
