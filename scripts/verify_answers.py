#!/usr/bin/env python3
"""Recompute each item's `verify` expression with SymPy (whitelisted namespace, 5 s timeout) and compare with answer.canonical.
Writes `status` back into content/questions/*.json, content/formulas/*.json and `verified` into lesson examples.
Exit 1 if any item that was auto_verified/official_key before now fails."""
import json, glob, os, re, signal, sys
import sympy
from sympy.parsing.sympy_parser import parse_expr, standard_transformations, implicit_multiplication_application, convert_xor

TRANSFORMS = standard_transformations + (implicit_multiplication_application, convert_xor)
# Whitelist: public SymPy callables/constants only. No builtins, no imports, no underscore names.
NS = {n: getattr(sympy, n) for n in dir(sympy) if not n.startswith("_")}
NS.update({n: __builtins__[n] if isinstance(__builtins__, dict) else getattr(__builtins__, n) for n in
           ["len", "abs", "sum", "min", "max", "range", "sorted", "round", "all", "any", "set", "list", "tuple", "float", "int", "str", "bool", "True", "False", "None"]})
NS.update({"oo": sympy.oo, "pi": sympy.pi, "E": sympy.E, "I": sympy.I})
FORBIDDEN = re.compile(r"__|\bimport\b|\bexec\b|\beval\b|(?<!\.)\bopen\b|\bos\b|\bsys\b|\blambda\b|\bgetattr\b|\.\s*_")

class Timeout(Exception): pass
def _alarm(*_): raise Timeout()

def evaluate(expr: str, seconds: int = 5):
    if FORBIDDEN.search(expr): raise ValueError("forbidden token in verify expression")
    # Models often write Symbol('x', real=True) / symbols('x y'); quotes break SymPy's auto-symbol tokenizer, so use bare names.
    expr = re.sub(r"Symbol\(\s*['\"](\w+)['\"][^)]*\)", r"\1", expr)
    expr = re.sub(r"symbols\(\s*['\"]([\w ,]+)['\"][^)]*\)", lambda m: "(" + ", ".join(m.group(1).replace(",", " ").split()) + ",)", expr)
    signal.signal(signal.SIGALRM, _alarm); signal.alarm(seconds)
    try:
        return parse_expr(expr, local_dict=dict(NS), global_dict={"__builtins__": {}}, transformations=TRANSFORMS)
    finally:
        signal.alarm(0)

def _num_eq(a, b, tol):
    try:
        if sympy.simplify(a - b) == 0: return True
    except Exception: pass
    try: return abs(complex(sympy.N(a - b))) <= max(tol, 1e-9)
    except Exception: return False

def _as_set(v):
    if isinstance(v, (set, frozenset, list, tuple)): return set(sympy.sympify(x) for x in v)
    if isinstance(v, sympy.FiniteSet): return set(v.args)
    return set(sympy.sympify(x) for x in v)

def compare(qtype: str, canonical: str, got, tol=None) -> bool:
    tol = tol or 1e-9
    if qtype in ("numeric", "expression"):
        return _num_eq(evaluate(canonical), sympy.sympify(got), tol)
    if qtype == "set":
        return _as_set(evaluate(canonical)) == _as_set(got)
    if qtype == "tuple":
        a, b = tuple(evaluate(canonical)), tuple(got)
        return len(a) == len(b) and all(_num_eq(sympy.sympify(x), sympy.sympify(y), tol) for x, y in zip(a, b))
    if qtype == "interval":
        if isinstance(got, sympy.logic.boolalg.Boolean) and not isinstance(got, sympy.Set):  # e.g. solve(k**2 > 36, k) returns a relational
            got = got.as_set()
        a, b = evaluate(canonical), got if isinstance(got, sympy.Basic) else evaluate(str(got))
        return sympy.simplify(sympy.Complement(a, b).union(sympy.Complement(b, a))) == sympy.S.EmptySet
    if qtype in ("mcq", "true_false"):
        return str(got).strip().lower() == canonical.strip().lower()
    return False

def has_official_key(q: dict) -> bool:
    """official_key only when the question comes from a college document that ingest flagged as containing answers.
    (Otherwise the stored answer is model-written, and SymPy agreement makes it auto_verified, nothing more.)"""
    src = q.get("source", {})
    if src.get("kind") != "official" or not src.get("resourceId"): return False
    try: return bool(json.load(open(f"resources/extracted/{src['resourceId']}.json")).get("hasAnswers"))
    except Exception: return False

_LITERAL = re.compile(r"\b(Interval|open|Lopen|Ropen|FiniteSet|Union|Rational|oo|S|EmptySet|Tuple|Integer|Float|True|False|pi|E|I)\b")
def merely_restates(expr: str, canonical: str) -> bool:
    """True when `verify` is only a literal/constructor (e.g. "6", "Interval.open(2, 5)"): it restates the answer instead of computing it."""
    if re.sub(r"\s+", "", expr) == re.sub(r"\s+", "", canonical): return True
    rest = _LITERAL.sub("", expr)
    if re.search(r"[A-Za-z_]", rest): return False       # calls a real function (solve, binomial, gcd...)
    return not re.search(r"[*+^%<>=]|\d\s*-\s*[\d(]|\)\s*-", rest)  # arithmetic such as 4**2-4*1*(-1) is a computation

def check_question(q: dict) -> tuple[str, str]:
    """-> (new_status, detail). Unverifiable items keep their status."""
    if q.get("type") == "explain" or not q.get("verify"): return q.get("status", "unverified"), "no verify"
    if merely_restates(q["verify"], q["answer"]["canonical"]): return "unverified", "verify only restates the answer (no independent computation)"
    try:
        got = evaluate(q["verify"])
        ok = compare(q["type"], q["answer"]["canonical"], got, q["answer"].get("tolerance"))
    except Timeout: return "unverified", "timeout"
    except Exception as e: return "unverified", f"error: {type(e).__name__}: {str(e)[:80]}"
    if not ok: return "unverified", f"mismatch: verify gave {str(got)[:60]!s}, canonical {q['answer']['canonical']}"
    return ("official_key" if has_official_key(q) else "auto_verified"), "ok"

def split_top(expr: str, sep: str) -> list[str]:
    """Split on `sep` outside brackets (so `and` / `==` inside calls are untouched)."""
    out, depth, cur, i = [], 0, "", 0
    while i < len(expr):
        ch = expr[i]
        if ch in "([{": depth += 1
        elif ch in ")]}": depth -= 1
        if depth == 0 and expr.startswith(sep, i): out.append(cur); cur = ""; i += len(sep); continue
        cur += ch; i += 1
    out.append(cur); return [x.strip() for x in out]

def _truthy_one(part: str) -> tuple[bool, str]:
    eq = split_top(part, "==")
    if len(eq) == 2:  # lhs == rhs: compare symbolically, not structurally
        d = sympy.simplify(evaluate(eq[0]) - evaluate(eq[1])); return d == 0, "ok" if d == 0 else f"not equal: difference {str(d)[:50]}"
    v = evaluate(part)
    if v is True or v == sympy.true: return True, "ok"
    z = sympy.simplify(v) == 0; return z, "ok" if z else f"nonzero/false: {str(v)[:60]}"

def check_identity(expr: str) -> tuple[bool, str]:
    """Example/formula verify: True, an expression equal to 0, or conjunctions (`and`) / equalities (`==`) of these."""
    try:
        for part in split_top(expr, " and "):
            ok, d = _truthy_one(part)
            if not ok: return False, d
        return True, "ok"
    except Timeout: return False, "timeout"
    except Exception as e: return False, f"error: {type(e).__name__}: {str(e)[:80]}"

def main():
    regress, rows, problems = False, {}, []
    def tally(ch, key): rows.setdefault(ch, {}).setdefault(key, 0); rows[ch][key] += 1
    for f in sorted(glob.glob("content/questions/*.json")):
        items = json.load(open(f)); changed = False
        for q in items:
            before = q.get("status", "unverified"); new, detail = check_question(q)
            if new != before:
                if before in ("auto_verified", "official_key") and new == "unverified": regress = True
                if before != "blind_agreed" or new != "unverified": q["status"] = new; changed = True
            if detail not in ("ok", "no verify"): problems.append({"id": q["id"], "detail": detail, "canonical": q["answer"]["canonical"], "key": q.get("source", {}).get("kind")})
            tally(q["chapter"], q.get("status", "unverified"))
        if changed: json.dump(items, open(f, "w"), indent=1, ensure_ascii=False)
    for f in sorted(glob.glob("content/formulas/*.json")):
        items = json.load(open(f)); changed = False
        for fm in items:
            ok, d = check_identity(fm["example"]["verify"]) if fm.get("example", {}).get("verify") else (False, "no verify")
            new = "auto_verified" if ok else "unverified"
            if fm.get("status") != new: changed = True; fm["status"] = new
            if not ok: problems.append({"id": fm["id"], "detail": d})
            tally(fm["chapter"], "formula_" + new)
        if changed: json.dump(items, open(f, "w"), indent=1, ensure_ascii=False)
    for f in sorted(glob.glob("content/lessons/*.json")):
        L = json.load(open(f)); changed = False
        for i, ex in enumerate(L["sections"]["examples"]):
            if not ex.get("verify"): continue
            ok, d = check_identity(ex["verify"])
            if ex.get("verified") != ok: ex["verified"] = ok; changed = True
            if not ok: problems.append({"id": f"{L['id']}#ex{i}", "detail": d})
            tally(L["chapter"], "example_ok" if ok else "example_bad")
        if changed: json.dump(L, open(f, "w"), indent=1, ensure_ascii=False)
    os.makedirs("content", exist_ok=True); json.dump({"problems": problems}, open("content/verify-report.json", "w"), indent=1)
    print("chapter | " + " | ".join(["auto_verified", "official_key", "blind_agreed", "unverified", "formula_auto_verified", "formula_unverified", "example_ok", "example_bad"]))
    for ch in sorted(rows): print(f"{ch:>7} | " + " | ".join(str(rows[ch].get(k, 0)) for k in ["auto_verified", "official_key", "blind_agreed", "unverified", "formula_auto_verified", "formula_unverified", "example_ok", "example_bad"]))
    print(f"{len(problems)} problem(s)")
    sys.exit(1 if regress else 0)

if __name__ == "__main__": main()
