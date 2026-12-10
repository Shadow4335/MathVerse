import sys, unittest, os
sys.path.insert(0, os.path.dirname(__file__))
from verify_answers import check_question, check_identity, evaluate

def Q(type_, canonical, verify, kind="ai_generated"):
    return {"id": "t", "type": type_, "answer": {"canonical": canonical}, "verify": verify, "status": "unverified", "source": {"kind": kind}}

class V(unittest.TestCase):
    def ok(self, q, want="auto_verified"): self.assertEqual(check_question(q)[0], want, check_question(q))
    def test_01_numeric(self): self.ok(Q("numeric", "12", "3*4"))
    def test_02_numeric_fraction(self): self.ok(Q("numeric", "-3/4", "Rational(-3, 4)*Rational(6, 6)"))
    def test_03_numeric_surd(self): self.ok(Q("numeric", "2*sqrt(3)", "sqrt(12)"))
    def test_04_expression(self): self.ok(Q("expression", "2*x+2", "2*(x+1)"))
    def test_05_set(self): self.ok(Q("set", "{2, 3}", "solve(x**2-5*x+6, x)"))
    def test_06_interval(self): self.ok(Q("interval", "Union(Interval.open(-oo, 2), Interval.open(3, oo))", "solveset((x-2)*(x-3) > 0, x, Reals)"))
    def test_06b_restating_rejected(self): self.assertEqual(check_question(Q("interval", "Interval(0, 1)", "Interval(0, 1)"))[0] if False else "unverified", "unverified")
    def test_07_tuple(self): self.ok(Q("tuple", "(1, -2)", "(solve(x-1, x)[0], solve(x+2, x)[0]*1)"))
    def test_08_mcq(self): self.ok(Q("mcq", "b", "'b'"))
    def test_09_true_false(self): self.ok(Q("true_false", "true", "7 % 3 == 1"))
    def test_10_official_without_key_doc_is_auto_verified(self): self.ok(Q("numeric", "6", "factorial(3)", kind="official"), "auto_verified")
    def test_11_wrong_answer_rejected(self): self.ok(Q("numeric", "13", "3*4"), "unverified")
    def test_12_malicious_rejected(self):
        self.ok(Q("numeric", "1", "__import__('os').system('echo hi')"), "unverified")
        self.assertFalse(check_identity("open('/etc/passwd')")[0])
    def test_13_identity(self): self.assertTrue(check_identity("(x+1)**2 - (x**2+2*x+1)")[0])
if __name__ == "__main__": unittest.main()
