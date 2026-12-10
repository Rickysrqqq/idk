#!/usr/bin/env python3
"""Lightweight Luau sanity checker (no Luau toolchain needed).
Checks: block balance (function/if/for/while/do/repeat vs end/until), bracket balance,
and that every require(...WaitForChild("X")) / script.Parent:WaitForChild("X") names a real module.
"""
import os, re, sys

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "src")

def strip(src):
    out, i, n = [], 0, len(src)
    while i < n:
        c = src[i]
        if src.startswith("--[", i):
            m = re.match(r"--\[(=*)\[", src[i:])
            if m:
                close = "]" + m.group(1) + "]"
                j = src.find(close, i)
                i = n if j < 0 else j + len(close)
                out.append(" ")
                continue
        if src.startswith("--", i):
            j = src.find("\n", i)
            i = n if j < 0 else j
            continue
        if c in "\"'":
            q = c
            i += 1
            while i < n and src[i] != q:
                if src[i] == "\\":
                    i += 1
                if src[i] == "\n":
                    break
                i += 1
            i += 1
            out.append('""')
            continue
        m = re.match(r"\[(=*)\[", src[i:])
        if c == "[" and m:
            close = "]" + m.group(1) + "]"
            j = src.find(close, i)
            i = n if j < 0 else j + len(close)
            out.append('""')
            continue
        out.append(c)
        i += 1
    return "".join(out)

def check_blocks(path, code):
    errs = []
    toks = [(m.group(0), code.count("\n", 0, m.start()) + 1) for m in re.finditer(r"[A-Za-z_][A-Za-z_0-9]*", code)]
    stack, pending_do = [], 0
    for w, line in toks:
        if w in ("function", "if", "repeat"):
            stack.append((w, line))
        elif w in ("for", "while"):
            stack.append((w, line)); pending_do += 1
        elif w == "do":
            if pending_do:
                pending_do -= 1
            else:
                stack.append(("do", line))
        elif w == "end":
            if not stack:
                errs.append(f"{path}:{line}: unmatched 'end'")
            else:
                stack.pop()
        elif w == "until":
            if not stack or stack[-1][0] != "repeat":
                errs.append(f"{path}:{line}: unmatched 'until'")
            else:
                stack.pop()
    for w, line in stack:
        errs.append(f"{path}:{line}: unclosed '{w}'")
    return errs

def check_brackets(path, code):
    errs, st = [], []
    pairs = {")": "(", "]": "[", "}": "{"}
    line = 1
    for ch in code:
        if ch == "\n": line += 1
        if ch in "([{": st.append((ch, line))
        elif ch in ")]}":
            if not st or st[-1][0] != pairs[ch]:
                errs.append(f"{path}:{line}: unbalanced '{ch}'")
                return errs
            st.pop()
    for ch, l in st:
        errs.append(f"{path}:{l}: unclosed '{ch}'")
    return errs

def main():
    names = {}
    files = []
    for d, _, fs in os.walk(ROOT):
        for f in fs:
            if f.endswith(".lua"):
                p = os.path.join(d, f)
                files.append(p)
                base = f.replace(".server.lua", "").replace(".client.lua", "").replace(".lua", "")
                names[base] = p
    errs = []
    for p in files:
        raw = open(p, encoding="utf-8").read()
        if "]]>" in raw:
            errs.append(f"{p}: contains ']]>' (breaks rbxlx CDATA)")
        code = strip(raw)
        errs += check_blocks(os.path.relpath(p), code)
        errs += check_brackets(os.path.relpath(p), code)
        for m in re.finditer(r'WaitForChild\("([A-Za-z_]+)"\)', raw):
            nm = m.group(1)
            if nm in ("Shared", "Remotes", "PlayerGui", "Humanoid"):
                continue
            if nm not in names:
                errs.append(f"{os.path.relpath(p)}: WaitForChild('{nm}') has no matching file")
    for e in errs:
        print("ERROR", e)
    print(f"checked {len(files)} files, {len(errs)} problem(s)")
    sys.exit(1 if errs else 0)

main()
