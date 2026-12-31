"""Option B - Robot battery management, solved with synchronous value iteration.

Run:  python3 robot_battery_mdp.py            (prints every required result)
      python3 robot_battery_mdp.py --json F   (also saves the results to file F)

Only the Python standard library is needed.
"""
import argparse
import json

STATES = ["High", "Low", "Empty"]
TERMINAL = {"Empty"}
ACTIONS = ["Work", "Recharge"]
TOLERANCE = 1e-4
MAX_ITERATIONS = 200

# MODEL[state][action] = list of (next state, probability, reward)
MODEL = {
    "High": {
        "Work": [("High", 0.6, 4), ("Low", 0.4, 4)],
        "Recharge": [("High", 1.0, -1)],
    },
    "Low": {
        "Work": [("Low", 0.3, 4), ("Empty", 0.7, -10)],
        "Recharge": [("High", 0.8, -1), ("Low", 0.2, -1)],
    },
}


def check_probabilities():
    """Return {(state, action): total probability}; raise if a total is not 1."""
    totals = {}
    for state, actions in MODEL.items():
        for action, outcomes in actions.items():
            total = sum(p for _, p, _ in outcomes)
            if abs(total - 1) > 1e-9:
                raise ValueError(f"{state}/{action} sums to {total}, not 1")
            totals[state, action] = total
    return totals


def q_value(state, action, values, gamma):
    """Expected reward plus discounted next value for one state-action pair."""
    return sum(p * (r + gamma * values[nxt]) for nxt, p, r in MODEL[state][action])


def bellman_update(values, gamma):
    """One synchronous sweep: every new value uses only the previous values."""
    return {
        s: 0.0 if s in TERMINAL
        else max(q_value(s, a, values, gamma) for a in MODEL[s])
        for s in STATES
    }


def value_iteration(gamma):
    """Return a history of (values, largest change), starting from all zeros."""
    history = [({s: 0.0 for s in STATES}, None)]
    for _ in range(MAX_ITERATIONS):
        old = history[-1][0]
        new = bellman_update(old, gamma)
        change = max(abs(new[s] - old[s]) for s in STATES)
        history.append((new, change))
        if change < TOLERANCE:
            break
    return history


def extract_policy(values, gamma):
    """Best action for each nonterminal state."""
    return {s: max(MODEL[s], key=lambda a: q_value(s, a, values, gamma)) for s in MODEL}


def solve(gamma):
    history = value_iteration(gamma)
    values, change = history[-1]
    return {
        "gamma": gamma,
        "iterations": len(history) - 1,
        "final_change": change,
        "values": values,
        "q": {s: {a: q_value(s, a, values, gamma) for a in MODEL[s]} for s in MODEL},
        "policy": extract_policy(values, gamma),
        "history": [v for v, _ in history],
        "changes": [c for _, c in history],
    }


def print_model():
    print("TASK 5 - MODEL")
    print(f"States: {', '.join(STATES)} (Empty is terminal). Actions: {', '.join(ACTIONS)}")
    print(f"{'State':<7}{'Action':<10}{'Next':<7}{'T':>5}{'R':>6}")
    for s, actions in MODEL.items():
        for a, outcomes in actions.items():
            for nxt, p, r in outcomes:
                print(f"{s:<7}{a:<10}{nxt:<7}{p:>5.1f}{r:>6}")
    print("\nProbability totals")
    for (s, a), total in check_probabilities().items():
        print(f"  {s:<5}{a:<9} {total:.1f}  OK")


def print_first_update(gamma):
    print("\nTASK 6 - FIRST BELLMAN UPDATE (all values start at 0)")
    zero = {s: 0.0 for s in STATES}
    for s in MODEL:
        for a, outcomes in MODEL[s].items():
            terms = " + ".join(f"{p}[{r} + {gamma}(0)]" for _, p, r in outcomes)
            print(f"  Q1({s}, {a}) = {terms} = {q_value(s, a, zero, gamma):.1f}")
        print(f"  V1({s}) = {bellman_update(zero, gamma)[s]:.1f}")


def print_solution(result):
    print(f"\nTASKS 7-8 - VALUE ITERATION, gamma = {result['gamma']}")
    print(f"{'k':>4}{'V(High)':>12}{'V(Low)':>12}{'V(Empty)':>10}{'change':>12}")
    last = result["iterations"]
    for k, (v, c) in enumerate(zip(result["history"], result["changes"])):
        if k <= 5 or k % 10 == 0 or k == last:
            change = "-" if c is None else f"{c:.6f}"
            print(f"{k:>4}{v['High']:>12.4f}{v['Low']:>12.4f}{v['Empty']:>10.1f}{change:>12}")
    reason = "converged" if result["final_change"] < TOLERANCE else "iteration limit"
    print(f"Stopped after {last} iterations ({reason})")
    print(f"\n{'State':<8}{'Q(Work)':>10}{'Q(Recharge)':>13}   Best action")
    for s, a in result["policy"].items():
        q = result["q"][s]
        print(f"{s:<8}{q['Work']:>10.4f}{q['Recharge']:>13.4f}   {a}")


def main():
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("--json", metavar="FILE", help="also save results as JSON")
    args = parser.parse_args()

    print_model()
    print_first_update(0.9)
    results = [solve(0.9), solve(0.5)]
    for result in results:
        print_solution(result)

    print("\nCOMPARISON")
    same = results[0]["policy"] == results[1]["policy"]
    print("Values change: a smaller gamma gives less weight to future rewards.")
    print(f"Policy {'does not change' if same else 'changes'} between gamma 0.9 and 0.5.")

    if args.json:
        with open(args.json, "w") as f:
            json.dump(results, f, indent=1)


if __name__ == "__main__":
    main()
