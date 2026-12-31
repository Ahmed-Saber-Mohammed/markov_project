# Robot battery management

A Markov Decision Process that decides when a robot should work and when it should recharge. This is Option B of the Markov Models and Decision Processes bonus assignment.

**Live demo:** https://ahmed-saber-mohammed.github.io/markov_project/

## Results

| γ | V(High) | V(Low) | Iterations | Action in High | Action in Low |
|---|---|---|---|---|---|
| 0.9 | 24.7449 | 20.5076 | 97 | Work | Recharge |
| 0.5 | 6.1817 | 1.6363 | 16 | Work | Recharge |

Changing γ changes the values but not the policy.

## Run it

The solver needs only Python 3:

```bash
python3 robot_battery_mdp.py
```

The tests also use Node, to check that the website gives the same answers as the Python code:

```bash
python3 tests/test_mdp.py
```

## Files

- `robot_battery_mdp.py`: model, first Bellman update, value iteration and policy extraction
- `report/Robot_Battery_Report.docx`: written report
- `docs/`: the interactive website
- `tests/`: checks against the exact solution and the website code
