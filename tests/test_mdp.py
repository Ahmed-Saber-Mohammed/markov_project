import json, subprocess, sys, unittest
from pathlib import Path
ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
import robot_battery_mdp as m


def exact(g):
    """Solve the 2x2 linear system for the policy High->Work, Low->Recharge."""
    a, b, c, d = 1 - .6 * g, -.4 * g, -.8 * g, 1 - .2 * g
    det = a * d - b * c
    return (4 * d + b) / det, (-a - 4 * c) / det


class TestMDP(unittest.TestCase):
    def test_totals(self):
        self.assertEqual(len(m.check_probabilities()), 4)

    def test_first_update(self):
        v = m.bellman_update({s: 0 for s in m.STATES}, .9)
        self.assertAlmostEqual(v["High"], 4)
        self.assertAlmostEqual(v["Low"], -1)

    def test_matches_exact_solution(self):
        for g in (.9, .5):
            r = m.solve(g)
            self.assertLess(r["final_change"], 1e-4)
            for got, want in zip((r["values"]["High"], r["values"]["Low"]), exact(g)):
                self.assertAlmostEqual(got, want, delta=1e-3)
            self.assertEqual(r["policy"], {"High": "Work", "Low": "Recharge"})

    def test_website_matches_python(self):
        js = "const M=require('./docs/mdp.js');console.log(JSON.stringify([.9,.5].map(g=>M.solve(g))))"
        web = json.loads(subprocess.check_output(["node", "-e", js], cwd=ROOT))
        for g, w in zip((.9, .5), web):
            r = m.solve(g)
            self.assertEqual(w["iterations"], r["iterations"])
            self.assertEqual(w["policy"], r["policy"])
            self.assertAlmostEqual(w["values"]["High"], r["values"]["High"])
            self.assertAlmostEqual(w["values"]["Low"], r["values"]["Low"])


if __name__ == "__main__":
    unittest.main()
