# 8차시 학생 활동지 · 함수로 나누기: 업다운·기억력 게임 함수 버전

> 텍스트 게임 프로젝트를 구현하며 배우는 파이썬 프로그래밍  
> 단계: 구현 · 게임: 업다운 (함수 버전) · 기억력 게임 (함수 버전)

학번: ________  이름: ________  모둠: ________  날짜: ________

## 오늘의 학습 목표

- [ ] def로 함수를 정의하고 호출할 수 있다.
- [ ] 매개변수와 반환값(return)의 역할을 설명할 수 있다.
- [ ] 기존 코드를 기능별 함수와 main() 구조로 리팩터링할 수 있다.

## 핵심 질문

> 분해한 '작은 문제'를 코드에서도 따로따로 다루려면 어떻게 해야 할까?

나의 생각: ______________________________________________

## 활동 1. 함수 설계표 (우리 모둠 게임)

| 함수 이름 | 매개변수 | 반환값 | 하는 일 |
| --- | --- | --- | --- |
|  |  |  |  |
|  |  |  |  |
|  |  |  |  |
| main | 없음 | 없음 | 전체 흐름 |

## 활동 2. 호출 결과 예상

```python
def judge(guess, secret):
    if guess == secret:
        return "correct"
    return "up" if guess < secret else "down"
```

| 호출 | 결과 |
| --- | --- |
| `judge(10, 10)` |  |
| `judge(3, 70)` |  |
| `judge(99, 1)` |  |

## 핵심 개념 빈칸 채우기

1. 함수 = 하위 문제 ( ______ ) 이름 붙인 코드 묶음
2. ( ______ )로 받고, return으로 돌려준다
3. 기본값 ( ______ )로 난이도 같은 옵션을 쉽게
4. ( ______ ) + if __name__ == "__main__": 구조

## 자기 평가

| 항목 | 잘함 | 보통 | 노력 필요 |
| --- | --- | --- | --- |
| def로 함수를 정의하고 호출할 수 있다. | □ | □ | □ |
| 매개변수와 반환값(return)의 역할을 설명할 수 있다. | □ | □ | □ |
| 기존 코드를 기능별 함수와 main() 구조로 리팩터링할 수 있다. | □ | □ | □ |

## 오늘 배운 점 / 궁금한 점

______________________________________________

______________________________________________

---

**저자 연락처**

김동균(nabilera1@naver.com)  
웹사이트 : [teacher.wikidocs.net](https://teacher.wikidocs.net/)  
블로그 : [blog.naver.com/nabilera1](https://blog.naver.com/nabilera1)

학습 자료: [위키독스 본문](https://github.com/nabilera1/python_lecture_game_pingpong/blob/main/pages/03-08-function.md) · PPT: [08-function.pptx](https://github.com/nabilera1/python_lecture_game_pingpong/raw/main/slides/08-function.pptx)
