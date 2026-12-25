"""틱택토 - 지지 않는 컴퓨터와 대결합니다 (10·12차시 확장: 2차원 리스트, 재귀)

실행 방법: python 03_tictactoe.py
자동 테스트: python 03_tictactoe.py test
"""

# =====================================================================
# 3 x 3 판에 번갈아 표시해서 먼저 한 줄을 만들면 이겨요. 나는 O, 컴퓨터는 X.
# 칸은 "행 열"로 골라요. 맨 위 왼쪽이 0 0, 맨 아래 오른쪽이 2 2 입니다.
#
# 핵심 아이디어: 미니맥스(minimax)
#   컴퓨터는 놓을 수 있는 칸마다 "끝까지 두면 어떻게 될까?"를 모두 상상해 봐요.
#   컴퓨터 차례에는 가장 좋은 결과(max)를, 내 차례에는 컴퓨터에게 가장 나쁜 결과(min)를
#   고른다고 가정해요. 함수가 자기 자신을 다시 부르는 "재귀"를 사용합니다.
# =====================================================================

import sys

ME, COM, EMPTY = "O", "X", "."


def new_board():
    return [[EMPTY] * 3 for _ in range(3)]      # [[EMPTY] * 3] * 3 으로 쓰면 세 행이 함께 바뀌어요!


def lines(board):
    """가로 3줄, 세로 3줄, 대각선 2줄을 모두 모은 리스트"""
    rows = [row[:] for row in board]
    cols = [[board[r][c] for r in range(3)] for c in range(3)]
    diagonals = [[board[i][i] for i in range(3)], [board[i][2 - i] for i in range(3)]]
    return rows + cols + diagonals


def winner(board):
    """이긴 쪽의 표시(O 또는 X)를, 아직 없으면 None 을 돌려준다"""
    for line in lines(board):
        if line[0] != EMPTY and line.count(line[0]) == 3:
            return line[0]
    return None


def empty_cells(board):
    return [(r, c) for r in range(3) for c in range(3) if board[r][c] == EMPTY]


def minimax(board, turn):
    """이 상황에서 끝까지 두었을 때의 결과: 컴퓨터 승 1, 무승부 0, 컴퓨터 패 -1"""
    who = winner(board)
    if who:
        return 1 if who == COM else -1
    cells = empty_cells(board)
    if not cells:
        return 0
    scores = []
    for r, c in cells:
        board[r][c] = turn                       # 한 번 놓아 보고
        scores.append(minimax(board, ME if turn == COM else COM))
        board[r][c] = EMPTY                      # 다시 되돌려 놓기
    return max(scores) if turn == COM else min(scores)


def best_move(board):
    """컴퓨터에게 가장 유리한 칸"""
    best_score, best_cell = -2, None
    for r, c in empty_cells(board):
        board[r][c] = COM
        value = minimax(board, ME)
        board[r][c] = EMPTY
        if value > best_score:
            best_score, best_cell = value, (r, c)
    return best_cell


def show(board):
    print("\n    0 1 2")
    for r, row in enumerate(board):
        print(f"  {r} " + " ".join(row))


def ask(board):
    """비어 있는 칸을 고를 때까지 다시 묻는다"""
    while True:
        parts = input("놓을 칸 (행 열) > ").split()
        if len(parts) == 2 and all(p in ("0", "1", "2") for p in parts):
            r, c = map(int, parts)
            if board[r][c] == EMPTY:
                return r, c
            print("이미 놓인 칸이에요.")
        else:
            print("0~2 사이의 수 두 개를 띄어서 입력하세요. 예: 1 1")


def play():
    print("=== 틱택토 === 나는 O, 컴퓨터는 X. 컴퓨터를 이길 수 있을까요?")
    board, turn = new_board(), ME
    while winner(board) is None and empty_cells(board):
        if turn == ME:
            show(board)
            r, c = ask(board)
        else:
            r, c = best_move(board)
            print(f"컴퓨터: {r} {c}")
        board[r][c] = turn
        turn = COM if turn == ME else ME
    show(board)
    print({ME: "이겼습니다!", COM: "컴퓨터가 이겼습니다.", None: "비겼습니다. 이 컴퓨터에게는 최고의 결과예요!"}[winner(board)])


def run_tests():
    """사람이 둘 수 있는 모든 방법을 시험해도 컴퓨터가 지지 않는지 확인한다"""
    count = {"승": 0, "무": 0}

    def explore(board):
        for r, c in empty_cells(board):
            next_board = [row[:] for row in board]
            next_board[r][c] = ME
            assert winner(next_board) != ME, next_board
            if not empty_cells(next_board):
                count["무"] += 1
                continue
            cr, cc = best_move(next_board)
            next_board[cr][cc] = COM
            if winner(next_board) == COM:
                count["승"] += 1
            else:
                explore(next_board)

    explore(new_board())
    print("테스트 통과! 컴퓨터가 지는 경우 0가지,", count)


if __name__ == "__main__":
    if "test" in sys.argv:
        run_tests()
    else:
        play()
