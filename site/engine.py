"""브라우저에서 수업 코드를 고치지 않고 실행하기 위한 도우미.

브라우저의 파이썬은 input() 이나 time.sleep() 에서 멈춰 기다릴 수 없다. 그래서 코드를 실행하기 전에
문법 나무(ast)에서 기다리는 호출을 찾아 await 를 붙이고, 그 호출을 품은 함수는 async def 로 바꾼다.
줄 번호는 그대로이므로 오류가 난 줄과 지금 기다리는 줄을 원래 코드에서 보여 줄 수 있다.
"""

import ast
import asyncio
import inspect
import sys
import traceback
import types

FILE = "내 코드"


class TooLong(BaseException):
    """끝없이 출력하는 프로그램을 멈출 때 쓴다"""


class Stop(BaseException):
    """멈추기 단추를 눌렀을 때 쓴다"""


async def settle(value):
    """이름만 같은 보통 함수일 수도 있으므로, 기다릴 것이 있을 때만 기다린다"""
    return await value if inspect.isawaitable(value) else value


class Finder(ast.NodeVisitor):
    """한 함수 몸통에서 기다리는 호출이 있는지 찾는다 (안쪽 함수는 따로 살펴본다)"""

    def __init__(self, rule):
        self.rule, self.found = rule, False

    def visit_FunctionDef(self, node):
        for item in node.decorator_list + node.args.defaults:
            self.visit(item)

    visit_AsyncFunctionDef = visit_FunctionDef

    def visit_Lambda(self, node):
        pass

    def visit_Call(self, node):
        if self.rule.waits(node):
            self.found = True
        self.generic_visit(node)


class Rule:
    """어떤 이름의 호출이 기다리는 호출인지 기억한다"""

    def __init__(self, trees, names, methods):
        self.names, self.methods = set(names), set(methods)
        functions = []
        for tree in trees:
            for node in ast.walk(tree):
                if isinstance(node, ast.ClassDef):
                    functions += [(item, True) for item in node.body if isinstance(item, ast.FunctionDef)]
            methods_seen = {id(f) for f, _ in functions}
            functions += [(n, False) for n in ast.walk(tree) if isinstance(n, ast.FunctionDef) and id(n) not in methods_seen]
            for node in ast.walk(tree):
                if isinstance(node, ast.ImportFrom) and node.module == "time":
                    self.names |= {a.asname or a.name for a in node.names if a.name == "sleep"}
        self.asyncs = set()
        changed = True
        while changed:                       # 기다리는 함수를 부르는 함수도 기다리는 함수가 된다
            changed = False
            for node, is_method in functions:
                if id(node) in self.asyncs:
                    continue
                finder = Finder(self)
                for item in node.body:
                    finder.visit(item)
                if finder.found:
                    self.asyncs.add(id(node))
                    (self.methods if is_method else self.names).add(node.name)
                    if not is_method:
                        self.methods.add(node.name)      # 모듈.함수() 로 부르는 경우
                    changed = True

    def waits(self, call):
        f = call.func
        if isinstance(f, ast.Name):
            return f.id in self.names
        if isinstance(f, ast.Attribute):
            if f.attr == "sleep":
                return isinstance(f.value, ast.Name) and f.value.id == "time"
            return f.attr in self.methods
        return False


class Rewriter(ast.NodeTransformer):
    def __init__(self, rule):
        self.rule = rule

    def visit_FunctionDef(self, node):
        self.generic_visit(node)
        if id(node) not in self.rule.asyncs:
            return node
        if node.name.startswith("__") and node.name.endswith("__"):
            raise SyntaxError(f"브라우저 실습실에서는 {node.name} 안에서 input()을 쓸 수 없습니다. 다른 메서드로 옮겨 주세요.")
        fields = {name: getattr(node, name) for name in node._fields if hasattr(node, name)}
        return ast.copy_location(ast.AsyncFunctionDef(**fields), node)

    def visit_Lambda(self, node):
        finder = Finder(self.rule)
        finder.visit(node.body)
        if finder.found:
            raise SyntaxError("브라우저 실습실에서는 lambda 안에서 input()을 쓸 수 없습니다. def 로 바꿔 주세요.")
        return self.generic_visit(node)

    def visit_GeneratorExp(self, node):
        finder = Finder(self.rule)
        finder.visit(node.elt)
        self.generic_visit(node)
        # sum(int(input()) for _ in range(3)) 같은 코드는 리스트로 바꿔야 기다릴 수 있다
        return ast.copy_location(ast.ListComp(node.elt, node.generators), node) if finder.found else node

    def visit_Call(self, node):
        waits = self.rule.waits(node)
        self.generic_visit(node)
        if not waits:
            return node
        f = node.func
        if isinstance(f, ast.Attribute) and f.attr == "sleep":
            node.func = ast.copy_location(ast.Name("__sleep__", ast.Load()), f)
        elif isinstance(f, ast.Attribute) and f.attr in ("tick", "wait", "delay"):
            node.args.insert(0, f.value)
            node.func = ast.copy_location(ast.Name("__tick__", ast.Load()), f)
        call = ast.Call(ast.Name("__settle__", ast.Load()), [node], [])
        return ast.fix_missing_locations(ast.copy_location(ast.Await(ast.copy_location(call, node)), node))


def compile_all(files, names, methods):
    """{파일 이름: 코드}를 한꺼번에 살펴보고 바꾼 뒤 {파일 이름: 코드 객체}로 돌려준다"""
    trees = {name: ast.parse(code, name) for name, code in files.items()}
    rule = Rule(trees.values(), names, methods)
    flags = ast.PyCF_ALLOW_TOP_LEVEL_AWAIT
    return {name: compile(ast.fix_missing_locations(Rewriter(rule).visit(tree)), name, "exec", flags) for name, tree in trees.items()}


def explain(error, files):
    """오류를 학생이 볼 글로 바꾼다. (글, 줄 번호, 파일 이름)"""
    line, where = None, ""
    if isinstance(error, SyntaxError) and error.filename in files:
        line, where = error.lineno, error.filename
        text = "".join(traceback.format_exception_only(type(error), error))
    else:
        frames = [f for f in traceback.extract_tb(error.__traceback__) if f.filename in files]
        rows = []
        for f in frames[-6:]:
            source = files[f.filename].split("\n")
            code = source[f.lineno - 1].strip() if 0 < f.lineno <= len(source) else ""
            rows.append(f'  File "{f.filename}", line {f.lineno}, in {f.name}\n    {code}\n')
        if frames:
            line, where = frames[-1].lineno, frames[-1].filename
        text = ("Traceback (most recent call last):\n" + "".join(rows) if rows else "") + "".join(traceback.format_exception_only(type(error), error))
    return text.strip(), line, where


def peek(frame, files):
    """기다리는 곳의 줄 번호, 함수가 부른 차례, 변수 값을 모은다"""
    skip = (types.ModuleType, types.FunctionType, types.BuiltinFunctionType, type)
    stack, values, line = [], [], None
    while frame:
        if frame.f_code.co_filename in files:
            if line is None:
                line = frame.f_lineno
            name = frame.f_code.co_name
            shown = []
            for key, value in list(frame.f_locals.items()):
                if key.startswith(("_", ".")) or isinstance(value, skip) or (name == "<module>" and key.isupper()):
                    continue
                try:
                    plain = type(value).__repr__ is object.__repr__ and hasattr(value, "__dict__")
                    text = f"{type(value).__name__}({', '.join(f'{k}={v!r}' for k, v in vars(value).items())})" if plain else repr(value)
                except Exception:
                    text = "?"
                shown.append([key, type(value).__name__, text if len(text) < 90 else text[:88] + "…"])
            stack.append("맨 바깥" if name == "<module>" else name + "()")
            values.append(shown)
        frame = frame.f_back
    return {"line": line, "stack": stack[::-1], "vars": values[::-1]}
