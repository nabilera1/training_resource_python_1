## 어떤 자료인가요?

22차시에서 배운 내용을 조합해 만든 텍스트 게임 6개와, 20차시 확장 기능을 모두 넣은 핑퐁입니다. 19차시에 프로젝트 주제를 고를 때 예시로 쓰거나, 진도가 빠른 학생에게 도전 과제로 줄 수 있습니다.

| 게임 | 이어지는 차시 | 새로 쓰는 생각 | 코드 | 바로 해 보기 |
| --- | --- | --- | --- | --- |
| 거꾸로 업다운 | 4, 8차시 | 이진 탐색, 범위 좁히기 | [01_updown_reverse.py](https://github.com/nabilera1/training_resource_python_1/blob/main/source/extra_games/01_updown_reverse.py) | [실습실](https://nabilera1.github.io/training_resource_python_1/site/play.html?g=extra_games/01_updown_reverse) |
| 숫자 야구 해결사 | 6, 8차시 | 완전 탐색, 집합, itertools | [02_baseball_solver.py](https://github.com/nabilera1/training_resource_python_1/blob/main/source/extra_games/02_baseball_solver.py) | [실습실](https://nabilera1.github.io/training_resource_python_1/site/play.html?g=extra_games/02_baseball_solver) |
| 틱택토 | 10, 12차시 | 2차원 리스트, 재귀(미니맥스) | [03_tictactoe.py](https://github.com/nabilera1/training_resource_python_1/blob/main/source/extra_games/03_tictactoe.py) | [실습실](https://nabilera1.github.io/training_resource_python_1/site/play.html?g=extra_games/03_tictactoe) |
| 퀴즈 배틀 | 9, 13차시 | 딕셔너리 리스트, 클래스 | [04_quiz_battle.py](https://github.com/nabilera1/training_resource_python_1/blob/main/source/extra_games/04_quiz_battle.py) | [실습실](https://nabilera1.github.io/training_resource_python_1/site/play.html?g=extra_games/04_quiz_battle) |
| 방과 후 학교 탈출 | 9, 20차시 | 딕셔너리 지도, json 저장 | [05_school_escape.py](https://github.com/nabilera1/training_resource_python_1/blob/main/source/extra_games/05_school_escape.py) | [실습실](https://nabilera1.github.io/training_resource_python_1/site/play.html?g=extra_games/05_school_escape) |
| 지뢰찾기 | 10, 12차시 | 중첩 반복, 집합, BFS | [06_minesweeper.py](https://github.com/nabilera1/training_resource_python_1/blob/main/source/extra_games/06_minesweeper.py) | [실습실](https://nabilera1.github.io/training_resource_python_1/site/play.html?g=extra_games/06_minesweeper) |
| 핑퐁 플러스 | 15, 16, 20차시 | 상속, 실수 좌표, 파일 저장 | [pong_plus.py](https://github.com/nabilera1/training_resource_python_1/blob/main/source/pingpong/pong_plus.py) | [핑퐁 실험실](https://nabilera1.github.io/training_resource_python_1/site/pong.html) |

## 자동 테스트로 확인하며 고치기

여섯 게임에는 모두 18차시에서 배운 자동 테스트가 들어 있습니다. 규칙을 고친 뒤 아래처럼 실행하면, 잘되던 기능이 망가지지 않았는지 확인할 수 있습니다.

```bash
cd source/extra_games
python 03_tictactoe.py
python 03_tictactoe.py test
```

| 게임 | 테스트가 확인하는 것 |
| --- | --- |
| 거꾸로 업다운 | 1~100의 모든 수를 7번 안에 맞히는가 |
| 숫자 야구 해결사 | 504가지 정답을 모두 찾고, 정답이 후보에서 지워지지 않는가 |
| 틱택토 | 사람이 둘 수 있는 모든 방법에 대해 컴퓨터가 지지 않는가 |
| 퀴즈 배틀 | 문제의 정답이 실제 실행 결과와 같은가 |
| 방과 후 학교 탈출 | 모든 방이 이어져 있고, 정답대로 하면 탈출할 수 있는가 |
| 지뢰찾기 | 첫 칸은 안전하고, 빈칸이 퍼질 때 지뢰가 열리지 않는가 |

## 핵심 코드 읽기: 후보를 지우는 컴퓨터

숫자 야구 해결사는 가능한 답 504개를 모두 적어 두고, 대답과 맞지 않는 것을 지웁니다.

```python
def score(guess, answer):
    strike = sum(g == a for g, a in zip(guess, answer))
    common = len(set(guess) & set(answer))
    return strike, common - strike

def keep(candidates, guess, result):
    return [c for c in candidates if score(guess, c) == result]

candidates = ["471", "175", "123", "417"]
print(keep(candidates, "471", (1, 1)))
```

6차시에 만든 스트라이크·볼 계산을 그대로 다시 씁니다. **함수로 나누어 두면 사람이 맞히는 게임과 컴퓨터가 맞히는 게임이 같은 부품을 쓸 수 있습니다.**

## 핵심 코드 읽기: 공이 왼쪽으로 더 빨리 가는 까닭

20차시 예제처럼 속도에 1.1을 곱하면 `vx`가 6.6 같은 실수가 됩니다. 그런데 `pygame.Rect`는 좌표를 정수로만 기억해서 소수점 아래를 버립니다.

```python
x = 100
print(int(x + 6.6) - x)
print(int(x - 6.6) - x)
```

오른쪽으로는 6칸, 왼쪽으로는 7칸을 가게 됩니다. 핑퐁 플러스는 진짜 위치를 `self.fx`, `self.fy`에 실수로 기억하고, `Rect`에는 반올림한 값을 넣어 이 문제를 해결합니다.

## 프로젝트로 발전시키기

1. **데이터만 바꾸기**: 퀴즈 배틀의 `QUIZ`나 학교 탈출의 `ROOMS`를 우리 모둠의 내용으로 바꿉니다.
2. **규칙 하나 더하기**: 난이도, 제한 횟수, 점수 가운데 하나를 더하고 테스트도 한 줄 늘립니다.
3. **두 게임 합치기**: 방을 이동하다가 퀴즈 배틀이 열리게 하는 식으로 함수를 불러와 연결합니다.

무엇을 바꾸었는지, 왜 그렇게 바꾸었는지를 [19차시 활동지](https://github.com/nabilera1/training_resource_python_1/blob/main/worksheets/ws19-project-plan.md)의 계획서에 함께 적어 두세요.
