# ThruVisLies

Supplemental material for the paper

> **ThruVisLies: Assessing How Multimodal LLMs Attribute Rhetoric and Authorial Intent in Misleading Visualizations**<br>
> Graziano Blasilli and Marco Angelini
> https://doi.org/10.48550/arXiv.2604.01181

The paper evaluates 16 multimodal LLMs on attributing the rhetorical techniques (RQ1) and the authorial intents (RQ2) behind misleading visualizations.
The models analyzed 1,168 misleading COVID-19 visualizations posted on X (Twitter) under three conditions that progressively increase the information they receive, and we repeated the six experiments on the 130 visualizations of the VisLies gallery.

## Contents

| Material | Location |
|---|---|
| Appendix | [`appendix/ThruVisLies_Appendix.pdf`](appendix/ThruVisLies_Appendix.pdf) |
| Prompts of the six experiments | [`prompts/`](prompts/) |
| Authorial intent taxonomy: codebook and validation study | [`intent-taxonomy/`](intent-taxonomy/) |
| COVID-19 Twitter dataset | [Hugging Face](https://huggingface.co/datasets/XAIber-lab/thruvislies-covid19) |
| VisLies dataset | [GitHub](https://github.com/XAIber-lab/vislies-gallery) and [Hugging Face](https://huggingface.co/datasets/XAIber-lab/vislies-gallery) |
| LLM outputs | [Hugging Face](https://huggingface.co/datasets/XAIber-lab/thruvislies-results) |
| Interactive explorer of the results | [Hugging Face Space](https://huggingface.co/spaces/XAIber-lab/thruvislies-explorer), source in [`explorer/`](explorer/) |

## Experiments

Each experiment E.*xy* combines a topic *x* (1: rhetorical techniques, 2: authorial intents) with a condition *y* (A, B, C).

| Topic | Condition A | Condition B | Condition C |
|---|---|---|---|
| Rhetorical techniques (RQ1) | [E.1A](prompts/E1A.py) | [E.1B](prompts/E1B.py) | [E.1C](prompts/E1C.py) |
| Authorial intents (RQ2) | [E.2A](prompts/E2A.py) | [E.2B](prompts/E2B.py) | [E.2C](prompts/E2C.py) |

| Condition | What the model is told | Task |
|---|---|---|
| A | Nothing about misleadingness: the model first judges whether the visualization is misleading and attributes categories only if it is | Spontaneous |
| B | The visualization is misleading | Identification |
| C | The visualization is misleading, plus its ground-truth errors (COVID-19 dataset) or the curators' description (VisLies) | Anchored explanation |

In every experiment, the model analyzes the visualization and its caption, explains why it is misleading, and rates how much each category contributes to the misleading effect, from 0 (none) to 6 (very strong), or -1 if unsure.
The output is a structured JSON object.
The prompts contain the definitions of the five rhetorical techniques and of the nine authorial intents; Appendix A1 reports the definitions of the error types listed in condition C.

## Datasets

**COVID-19 Twitter.**
2,336 posts with a visualization from the corpus of [Lisnic et al. (CHI 2023)](https://doi.org/10.1145/3544548.3580910): 1,168 misleading posts, labeled with their error types, and 1,168 randomly sampled non-misleading posts.
Since Lisnic et al. shared only the tweet IDs, we retrieved the posts ourselves.
The analyses in the paper use only the misleading posts; the non-misleading ones, which the models also received in condition A, make the dataset balanced for future research, such as the detection of misleading visualizations.

**VisLies.**
The 130 misleading visualizations of the [VisLies gallery](https://www.vislies.org), curated by the IEEE VIS community, collected in a structured format.

## LLM outputs

The results repository contains the responses of the 16 models in every experiment, one row per response with the analysis, the misleadingness judgment, and the score and explanation for each category, for both corpora.
It also contains the list of evaluated models (`models.csv`) and the data read by the explorer.

## Interactive explorer

A web app lets readers choose a corpus, select visualizations and compare the responses and contribution scores of the 16 models in each experiment (Appendix A6).
It runs entirely in the browser and reads the released data from Hugging Face; the first visualization opened in a COVID-19 experiment takes a few seconds, while that experiment's responses download.
The source code is in [`explorer/`](explorer/), which also explains how to run it locally, and every push to `main` deploys it to the [Hugging Face Space](https://huggingface.co/spaces/XAIber-lab/thruvislies-explorer).
The optional LLM analysis tab sends the selected responses to a model chosen by the reader (OpenAI, Anthropic, or a local OpenAI-compatible endpoint), using the reader's own API key directly from the browser.

## Citation

If you use this material, including the datasets and model outputs on Hugging Face, please cite the preprint of this work:

```bibtex
@misc{blasilli2026thruvislies,
      title={ThruVisLies: Assessing How Multimodal LLMs Attribute Rhetoric and Authorial Intent in Misleading Visualizations},
      author={Graziano Blasilli and Marco Angelini},
      year={2026},
      eprint={2604.01181},
      archivePrefix={arXiv},
      primaryClass={cs.HC},
      url={https://arxiv.org/abs/2604.01181},
      doi={10.48550/arXiv.2604.01181}
}
```

## License

The datasets, the model outputs, and the material in this repository are released under [CC BY-NC 4.0](https://creativecommons.org/licenses/by-nc/4.0/).
The images of the COVID-19 dataset come from public posts on X, and the VisLies images from their original sources; their rights remain with the respective owners, and they are shared for research purposes only.
