"""지뢰찾기 - 빈칸을 열면 주변이 함께 열립니다 (10·12차시 확장: 중첩 반복, 집합, BFS)

실행 방법: python 06_minesweeper.py
자동 테스트: python 06_minesweeper.py test
"""

# =====================================================================
# 7 x 7 판에 지뢰 7개가 숨어 있어요. "행 열"을 입력해 칸을 열어요.
# 숫자는 주변 8칸에 있는 지뢰의 수. 지뢰가 아닌 칸을 모두 열면 성공!
# "f 행 열"은 깃발(F)을 꽂거나 뽑아요.
#
# 핵심 아이디어
#   - 0인 칸을 열면 이웃도 안전해요. 12차시 던전의 BFS로 옆으로 퍼지며 열어요.
#   - 지뢰는 첫 칸을 연 "다음에" 놓아요. 그래서 첫 칸에서는 절대 터지지 않아요.
# =====================================================================

import random
import sys
from collections import deque

SIZE, MINES = 7, 7


def neighbors(r, c):
    """판 안쪽에 있는 주변 8칸의 좌표"""
    return [(r + dr, c + dc) for dr in (-1, 0, 1) for dc in (-1, 0, 1)
            if (dr, dc) != (0, 0) and 0 <= r + dr < SIZE and 0 <= c + dc < SIZE]


def place_mines(first):
    """첫 칸과 그 주변을 피해 지뢰를 놓은 집합"""
    safe = {first, *neighbors(*first)}
    cells = [(r, c) for r in range(SIZE) for c in range(SIZE) if (r, c) not in safe]
    return set(random.sample(cells, MINES))


def count(mines, r, c):
    return sum(cell in mines for cell in neighbors(r, c))


def open_cells(mines, opened, start):
    """start 를 열고, 0인 칸이면 이웃으로 퍼져 나가며 연다 (BFS)"""
    queue = deque([start])
    opened.add(start)
    while queue:
        cell = queue.popleft()
        if count(mines, *cell) > 0:
            continue                             # 숫자 칸에서는 퍼지기를 멈춤
        for nxt in neighbors(*cell):
            if nxt not in opened:
                opened.add(nxt)
                queue.append(nxt)


def show(mines, opened, flags, reveal=False):
    print("\n    " + " ".join(str(c) for c in range(SIZE)))
    for r in range(SIZE):
        row = []
        for c in range(SIZE):
            if reveal and (r, c) in mines:
                row.append("*")
            elif (r, c) in opened:
                row.append(str(count(mines, r, c) or "."))   # 0 대신 점으로 표시
            else:
                row.append("F" if (r, c) in flags else "#")
        print(f"  {r} " + " ".join(row))


def ask():
    """('open' 또는 'flag', 행, 열)을 돌려준다"""
    while True:
        parts = input("행 열 (깃발은 f 행 열) > ").lower().split()
        action = "open"
        if parts and parts[0] == "f":
            action, parts = "flag", parts[1:]
        if len(parts) == 2 and all(p.isdigit() and int(p) < SIZE for p in parts):
            return action, int(parts[0]), int(parts[1])
        print(f"0~{SIZE - 1} 사이의 수 두 개를 띄어서 입력하세요. 예: 3 4")


def play():
    print(f"=== 지뢰찾기 === {SIZE} x {SIZE} 판에 지뢰 {MINES}개")
    mines, opened, flags = set(), set(), set()
    while len(opened) < SIZE * SIZE - MINES:
        show(mines, opened, flags)
        action, r, c = ask()
        if (r, c) in opened:
            print("이미 연 칸이에요.")
        elif action == "flag":
            flags ^= {(r, c)}                    # ^= : 없으면 넣고, 있으면 뺀다
        elif (r, c) in flags:
            print("깃발을 먼저 뽑으세요.")
        else:
            if not mines:
                mines = place_mines((r, c))
            if (r, c) in mines:
                show(mines, opened, flags, reveal=True)
                print("펑! 지뢰를 밟았습니다.")
                return
            open_cells(mines, opened, (r, c))
            flags -= opened
    show(mines, opened, flags, reveal=True)
    print("성공! 지뢰를 모두 피했습니다.")


def run_tests():
    assert len(neighbors(0, 0)) == 3 and len(neighbors(0, 3)) == 5 and len(neighbors(3, 3)) == 8
    for seed in range(300):
        random.seed(seed)
        first = (seed % SIZE, seed // SIZE % SIZE)
        mines, opened = place_mines(first), set()
        assert len(mines) == MINES and count(mines, *first) == 0
        open_cells(mines, opened, first)
        assert not opened & mines and len(opened) >= 4      # 지뢰는 절대 열리지 않음
    print("테스트 통과! 판 300개를 확인했습니다.")


if __name__ == "__main__":
    if "test" in sys.argv:
        run_tests()
    else:
        play()
