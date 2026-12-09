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

def check_question(q: dict) -> tuple[str, str]:
    """-> (new_status, detail). Unverifiable items keep their status."""
    if q.get("type") == "explain" or not q.get("verify"): return q.get("status", "unverified"), "no verify"
    try:
        got = evaluate(q["verify"])
        ok = compare(q["type"], q["answer"]["canonical"], got, q["answer"].get("tolerance"))
    except Timeout: return "unverified", "timeout"
    except Exception as e: return "unverified", f"error: {type(e).__name__}: {str(e)[:80]}"
    if not ok: return "unverified", f"mismatch: verify gave {str(got)[:60]!s}, canonical {q['answer']['canonical']}"
    return ("official_key" if q.get("source", {}).get("kind") == "official" else "auto_verified"), "ok"

def check_identity(expr: str) -> tuple[bool, str]:
    """Example/formula verify: True, or an expression equal to 0 (e.g. lhs - rhs)."""
    try:
        v = evaluate(expr)
        if v is True or v == sympy.true: return True, "ok"
        return (sympy.simplify(v) == 0), "ok" if sympy.simplify(v) == 0 else f"nonzero: {str(v)[:60]}"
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
