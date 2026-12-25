"""사이트가 쓰는 자료(site/data.js, site/tests.js)를 원고와 정답 코드에서 만듭니다.

원고(pages)나 정답 코드(source/solutions)를 고친 뒤 저장소 맨 위 폴더에서 실행하세요.
    python tools/build_data.py
본문 화면(site/read.html)은 md 파일을 바로 읽으므로 이 도구를 돌리지 않아도 바뀝니다.
"""

import json
import re
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent

# 예제 말고 더 채점할 입력. 기대 출력은 source/solutions 의 정답 코드로 만든다.
EXTRA = {
    "02-1": ["1 1", "7 9", "-17 5", "1000000 3"],
    "01-2": ["홍길동", "Player 1"],
    "02-2": ["0", "60", "61", "86399"],
    "03-1": ["1\n100", "100\n1", "1\n1", "50\n49"],
    "03-2": ["가위 보", "보 바위", "바위 보", "보 가위", "가위 가위"],
    "04-1": ["1", "2", "9999", "10000"],
    "04-2": ["50\n1\n50", "1\n3\n3\n2\n1", "100\n7\n50\n75\n88\n94\n97\n99\n100", "7\n1\n8"],
    "05-1": ["10", "0 0 0", "-5 5", "1 2 2", "100 99 98 97 1"],
    "05-2": ["1\n보 보", "3\n가위 바위\n바위 보\n보 가위", "6\n가위 보\n바위 가위\n보 바위\n가위 가위\n바위 보\n보 보"],
    "06-1": ["123 123", "123 231", "987 789", "159 194"],
    "06-2": ["0", "7", "100", "9" * 100],
    "07-1": ["1\n1", "123\n12", "12\n123", "9 8 7 6\n9876", "121\n112"],
    "07-2": ["a@b", "nabi.lee@naver.com", "학생", "test.com"],
    "08-1": ["1\n1\n1", "100\n4\n99\n100\n1\n50", "10\n2\n11\n9"],
    "08-2": ["10 20\n4\n10\n20\n9\n21", "0 5\n3\n0\n5.0\n 3", "1 9\n2\n9a\n05"],
    "09-1": ["바위", "보 보 보 보", "가위 바위 보 가위 바위 보"],
    "09-2": ["3\n가위 바위\n바위 보\n보 보", "3\n보 보\n바위 바위\n가위 가위", "5\n바위 가위\n바위 가위", "1\n가위 보"],
    "10-1": ["0 0 0\n0 0 0\n0 0 0", "-1 2 -3\n4 -5 6\n-7 8 -9", "100 1 1\n1 100 1\n1 1 100"],
    "10-2": ["1 1\n.", "1 1\nM", "2 3\n###\n###", "3 3\nMMM\n...\nM#M"],
    "11-1": ["cat\n", "a\na", "banana\na n", "level\nx y z", "function\nn u t"],
    "11-2": ["a\na", "cat\n", "loop\nl o p", "python\na b c d e p", "hi\na b c d e h i"],
    "12-1": ["1 1\n.\nwasd", "3 3\n...\n...\n...\nssddwwaa", "2 3\n.#.\n...\nddsdddw", "3 1\n.\n.\n#\nsss"],
    "12-2": ["1 1\n.", "2 2\n..\n..", "5 5\n.....\n####.\n.....\n.####\n.....", "3 4\n....\n.##.\n...."],
    "13-1": ["1\nheal 10", "2\ndamage 30\nheal 5", "4\ndamage 29\nheal 1\ndamage 2\nheal 0", "1\ndamage 0"],
    "13-2": ["red white\nwhite", "가 나\n나 나 가 나", "x y\nx x x"],
    "14-1": ["0 -5 1", "500 1 1", "10 0 100", "499 -499 1", "100 33 7"],
    "14-2": ["1 1 1", "50 10 0", "500 16 12", "10 20 5"],
    "15-1": ["0 10\n5", "-5 5\n-6 -5 0 5 6", "3 3\n1 3 9"],
    "15-2": ["500 90 7 0\nUUU", "500 90 7 410\nDDN", "500 90 7 3\nBUBD", "200 50 60 70\nDDUUU"],
    "16-1": ["0 5 10 100 1", "90 3 10 100 2", "50 0 10 100 5", "240 6 16 500 100", "5 -5 16 500 1"],
    "16-2": ["1\n0 0 10 10 0 10 10 10", "2\n0 0 100 100 10 10 5 5\n10 10 5 5 0 0 100 100", "2\n0 0 10 10 9 9 1 1\n0 0 10 10 11 11 1 1", "1\n5 5 10 10 0 0 6 6"],
    "17-1": ["1\nR", "2\nLRLRLL", "3\nRRRLLL", "5\nL"],
    "17-2": ["800 0 0 0", "801 27 28 29", "640 15 45 201"],
    "18-1": ["0 9\n4\n0\n9\n10\n-1", "1 100\n3\n1.5\n+5\n  42", "5 5\n2\n5\n4"],
    "18-2": ["1\nx 0", "3\n0 5\n5 -2\n1.5 2", "2\n100 10\n0 0"],
    "19-1": ["쉬움", "보통", "easy"],
    "19-2": ["PWR", "SWRSWR", "SPPPPW", "RRSSPWPW"],
    "20-1": ["6 1 8 3", "10 2 10 2", "3 1.2 5 6", "1 1.05 9 1"],
    "20-2": ["0\n0 0", "100\n99 100", "10\n11 12 13", "7\n7"],
    "21-1": ["5 0 5", "0 0 1", "11 9 11", "3 6 6", "10 11 11"],
    "21-2": ["a 90 90 90\nb 80 80 80\nc 70 70 70", "a 89 90 90\nb 79 80 80\nc 69 70 70", "x 0 0 0\ny 100 100 100\nz 50 60 70"],
    "22-1": ["1\n1 2 3 2 1", "2\n1 1 1 1 1\n3 3 3 3 3", "4\n3 3 3 3 1\n3 3 3 3 2\n3 2 3 3 3\n2 3 3 3 1"],
    "22-2": ["1\nb 1 a 1", "3\na 1 b 0\nb 1 c 0\nc 1 a 0", "2\nteam2 0 team1 3\nteam3 2 team2 1"],
}


def solve(key, text):
    """정답 코드에 text 를 넣었을 때의 출력"""
    lesson, number = key.split("-")
    path = ROOT / f"source/solutions/ch{lesson}_test{number}.py"
    done = subprocess.run([sys.executable, "-B", str(path)], input=text + "\n", capture_output=True, text=True, encoding="utf-8")
    assert done.returncode == 0, f"{path.name} 입력 {text!r}\n{done.stderr}"
    return done.stdout.rstrip()


def split_examples(body):
    """문제 글에서 예제를 떼어 낸다"""
    pattern = r"예제 입력 \d+\n\n```text\n(.*?)```\s*예제 출력 \d+\n\n```text\n(.*?)```"
    pairs = [("" if a.strip() == "(입력 없음)" else a.rstrip("\n"), b.rstrip()) for a, b in re.findall(pattern, body, re.S)]
    return re.sub(pattern, "", body, flags=re.S).strip(), pairs


def main():
    lessons, tests = [], {}
    for path in sorted((ROOT / "pages").glob("0[1-5]-*-*.md")):
        text = path.read_text(encoding="utf-8")
        part, number, slug = re.match(r"(\d\d)-(\d\d)-(.+)", path.stem).groups()
        head = text.split("## 핵심 질문")[0]
        title = re.search(rf"\[{number}차시\. (.*?)\]\(pages/{path.name}\)", (ROOT / "TOC.md").read_text(encoding="utf-8"))[1]
        lessons.append({"n": int(number), "part": int(part), "id": path.stem, "slug": f"{number}-{slug}", "title": title,
                        "stage": re.search(r"6단계 모형: \*\*(.*?)\*\*", head)[1], "game": re.search(r"> 게임: (.*?)\s*\n", head)[1].strip(),
                        "keys": re.search(r"> 핵심 개념: (.*?)\s*\n", head)[1].split(", ")})
        block = text.split("## 코딩 테스트")[1].split("정답과 해설은")[0]
        for k, body in enumerate(re.split(r"^### 문제 \d\. ", block, flags=re.M)[1:], 1):
            name, body = body.split("\n", 1)
            name, level = re.match(r"(.*) \((기본|도전)\)", name).groups()
            body, examples = split_examples(body)
            key = f"{number}-{k}"
            for given, want in examples:
                assert [x.rstrip() for x in solve(key, given).split("\n")] == [x.rstrip() for x in want.split("\n")], key
            hidden = [[text, solve(key, text)] for text in EXTRA.get(key, [])]
            tests[key] = {"title": name, "level": level, "body": body, "examples": examples, "hidden": hidden}
    assert len(lessons) == 22 and len(tests) == 44 and not set(EXTRA) - set(tests)

    def write(name, var, value):
        text = json.dumps(value, ensure_ascii=False, separators=(",", ":"))
        (ROOT / "site" / name).write_text(f"/* tools/build_data.py 가 만든 파일입니다. 직접 고치지 마세요. */\nconst {var} = {text};\n", encoding="utf-8")

    write("data.js", "LESSONS", lessons)
    write("tests.js", "TESTS", tests)
    print("차시", len(lessons), "문제", len(tests), "예제", sum(len(t["examples"]) for t in tests.values()), "숨은 테스트", sum(len(t["hidden"]) for t in tests.values()))


if __name__ == "__main__":
    main()
