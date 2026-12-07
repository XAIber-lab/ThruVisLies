# Prompts

Exact prompts of the six experiments, as Python string templates.
The image of the visualization is attached to each request together with the prompt.

| File | Experiment | Topic | Condition |
|---|---|---|---|
| [`E1A.py`](E1A.py) | E.1A | Rhetorical techniques (RQ1) | A |
| [`E1B.py`](E1B.py) | E.1B | Rhetorical techniques (RQ1) | B |
| [`E1C.py`](E1C.py) | E.1C | Rhetorical techniques (RQ1) | C |
| [`E2A.py`](E2A.py) | E.2A | Authorial intents (RQ2) | A |
| [`E2B.py`](E2B.py) | E.2B | Authorial intents (RQ2) | B |
| [`E2C.py`](E2C.py) | E.2C | Authorial intents (RQ2) | C |

The six prompts share the same template: across conditions, they differ in what they state about misleadingness (and thus in task 2) and in the error list; across topics, they differ in the category definitions of task 3.

## Placeholders

| Placeholder | Replaced with |
|---|---|
| `<<<CAPTION>>>` | The caption accompanying the visualization (for the COVID-19 dataset, the text of the post) |
| `<<<ERROR_LIST>>>` | Condition C only: the ground-truth errors of the visualization with their definitions (Appendix A1). On VisLies, which has no error labels, condition C provides the curators' description of the visualization instead |

## Output

Each prompt asks for a JSON object with the fields `analysis`, `is_misleading`, `why_misleading`, and one entry per category under `visualization_rhetoric` (E.1x) or `author_intents` (E.2x).
Each category entry contains `misleading_contribution_score`, from 0 (none) to 6 (very strong) or -1 if unsure, and `why_contribute_to_misleading`.
The comments (`//`) in the JSON example are part of the prompt.
