"""핑퐁 플러스 - 20차시의 확장 기능 3가지를 모두 넣은 버전 (공 가속, AI 패들, 최고 기록 저장)

실행 방법: python pong_plus.py          (같은 폴더의 game.py, ball.py, paddle.py 등이 필요합니다)
조작:      W / S 이동, R 다시 시작, ESC 종료. 오른쪽 패들은 컴퓨터가 움직입니다.
"""

# =====================================================================
# 원본 파일은 한 줄도 고치지 않았어요! 상속으로 기능을 덧붙였습니다.
#   FastBall(Ball)     : 패들에 맞을 때마다 빨라지고, 맞은 위치에 따라 각도가 달라져요.
#   AIPaddle(Paddle)   : 키보드 대신 공을 보고 움직여요.
#   PlusGame(Game)     : 랠리 횟수를 세고 최고 기록을 파일에 저장해요.
#
# 주의: pygame.Rect 는 좌표를 "정수"로만 기억해요.
#   rect.x += 6.6 을 하면 소수점 아래가 버려져서, 오른쪽으로는 6칸, 왼쪽으로는 7칸을 가요!
#   그래서 진짜 위치는 self.fx, self.fy (실수)에 따로 기억하고 Rect 에는 반올림해서 넣습니다.
# =====================================================================

import pygame

from ball import Ball
from constants import PADDLE_MARGIN, PADDLE_WIDTH, RIGHT_COLOR, SCREEN_HEIGHT, SCREEN_WIDTH, WIN_SCORE
from game import Game
from paddle import Paddle

# 이 값들을 바꿔 가며 난이도를 조절해 보세요.
SPEED_UP = 1.08        # 패들에 맞을 때마다 곱하는 배율
MAX_SPEED = 13         # 공의 최고 속력
CURVE = 9              # 패들 끝에 맞았을 때 위아래로 꺾이는 정도
AI_SPEED = 4           # 컴퓨터 패들의 속력 (공이 꺾이는 속력보다 느려야 이길 수 있어요)
DEAD_ZONE = 10         # 공과 이만큼 가까우면 움직이지 않음 (덜덜 떨림 방지)
BEST_FILE = "best.txt"


class FastBall(Ball):
    """점점 빨라지고 맞은 위치에 따라 꺾이는 공"""

    def reset(self, direction=1):
        super().reset(direction)                 # 원래 하던 일은 부모에게 맡기고
        self.fx, self.fy = self.rect.topleft     # 실수 위치만 새로 맞춘다

    def update(self):
        self.fx += self.vx
        self.fy += self.vy
        if self.fy <= 0 or self.fy + self.size >= SCREEN_HEIGHT:
            self.fy = min(max(self.fy, 0), SCREEN_HEIGHT - self.size)
            self.vy *= -1
        self.rect.topleft = (round(self.fx), round(self.fy))

    def bounce_paddle(self, paddle):
        coming = self.vx < 0 if paddle.rect.centerx < SCREEN_WIDTH // 2 else self.vx > 0
        if not coming or not super().bounce_paddle(paddle):
            return False                         # 멀어지는 중이거나 닿지 않았다
        direction = 1 if self.vx > 0 else -1     # 방향(부호)과 속력(크기)을 따로 계산
        self.vx = direction * min(abs(self.vx) * SPEED_UP, MAX_SPEED)
        # 패들 가운데에 맞으면 0, 끝에 맞으면 -1 또는 1 에 가까운 값
        offset = (self.rect.centery - paddle.rect.centery) / (paddle.rect.height / 2)
        self.vy = CURVE * offset
        self.fx, self.fy = self.rect.topleft
        return True


class AIPaddle(Paddle):
    """공의 높이를 따라가는 컴퓨터 패들"""

    def __init__(self, x, y, color):
        super().__init__(x, y, color, keys={})
        self.speed = AI_SPEED

    def follow(self, ball):
        target = ball.rect.centery if ball.vx > 0 else SCREEN_HEIGHT // 2   # 공이 멀어지면 가운데로
        if target < self.rect.centery - DEAD_ZONE:
            self.rect.y -= self.speed
        elif target > self.rect.centery + DEAD_ZONE:
            self.rect.y += self.speed
        self.rect.clamp_ip(pygame.Rect(0, 0, SCREEN_WIDTH, SCREEN_HEIGHT))


def load_best(path=BEST_FILE):
    """저장된 최고 기록. 파일이 없거나 내용이 이상하면 0"""
    try:
        with open(path, encoding="utf-8") as f:
            return int(f.read())
    except (FileNotFoundError, ValueError):
        return 0


def save_best(value, path=BEST_FILE):
    with open(path, "w", encoding="utf-8") as f:
        f.write(str(value))


class PlusGame(Game):
    """원래 게임에 AI, 가속, 랠리 기록을 더한 게임"""

    def __init__(self):
        super().__init__()
        pygame.display.set_caption("핑퐁 플러스")
        self.right_paddle = AIPaddle(SCREEN_WIDTH - PADDLE_MARGIN - PADDLE_WIDTH, self.left_paddle.rect.y, RIGHT_COLOR)
        self.ball = FastBall()
        self.rally = 0
        self.best = load_best()
        self.message = f"최고 랠리 {self.best}회에 도전하세요!"

    def restart(self):
        super().restart()
        self.rally = 0

    def update(self):
        if self.scoreboard.winner(WIN_SCORE):
            return
        self.left_paddle.handle_input(pygame.key.get_pressed())
        self.right_paddle.follow(self.ball)
        self.ball.update()
        if self.ball.bounce_paddle(self.left_paddle) or self.ball.bounce_paddle(self.right_paddle):
            self.rally += 1
            self.message = f"랠리 {self.rally}회 (최고 {self.best}회)"
            if self.rally > self.best:
                self.best = self.rally
                save_best(self.best)
        if self.ball.out_on_left():
            self.point("right", 1)
        elif self.ball.out_on_right():
            self.point("left", -1)

    def point(self, side, direction):
        """득점을 올리고 공을 다시 가운데에서 출발시킨다"""
        self.scoreboard.add_point(side)
        self.ball.reset(direction)
        self.rally = 0
        who = self.scoreboard.winner(WIN_SCORE)
        if who:
            self.message = ("이겼습니다!" if who == "left" else "컴퓨터 승리!") + " R 키로 다시 시작"


if __name__ == "__main__":
    PlusGame().run()
