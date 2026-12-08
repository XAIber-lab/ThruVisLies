---
title: ThruVisLies Explorer
colorFrom: indigo
colorTo: gray
sdk: static
app_file: index.html
pinned: false
license: cc-by-nc-4.0
short_description: Explore how 16 multimodal LLMs explain misleading charts
---

# ThruVisLies Explorer

Interactive explorer of the results of the paper *ThruVisLies: Assessing How Multimodal LLMs Attribute Rhetoric and Authorial Intent in Misleading Visualizations* ([arXiv:2604.01181](https://doi.org/10.48550/arXiv.2604.01181)).

Choose a dataset (COVID-19 posts on X or the VisLies gallery), an experiment and the part of the responses to compare; the scatterplot shows the 2D UMAP projection of the response embeddings.
Brush the plot or search by id to select items, then inspect each visualization, the agreement between the 16 models, their contribution scores and their full responses.

The app is static: it runs entirely in the browser and reads the released data from Hugging Face.
The source code is in the [`explorer/`](https://github.com/XAIber-lab/ThruVisLies/tree/main/explorer) folder of [github.com/XAIber-lab/ThruVisLies](https://github.com/XAIber-lab/ThruVisLies); the Hugging Face Space is deployed from there.

## Data

| What | Source |
|---|---|
| Model responses, model list, UMAP projections, model agreement | [XAIber-lab/thruvislies-results](https://huggingface.co/datasets/XAIber-lab/thruvislies-results), tag `v1.0`, read with [DuckDB-WASM](https://duckdb.org/docs/api/wasm/overview) |
| Posts, labels and images of the COVID-19 dataset | [XAIber-lab/thruvislies-covid19](https://huggingface.co/datasets/XAIber-lab/thruvislies-covid19), through the Hugging Face dataset viewer API |
| Visualizations and descriptions of the VisLies gallery | [XAIber-lab/vislies-gallery](https://huggingface.co/datasets/XAIber-lab/vislies-gallery), through the Hugging Face dataset viewer API |

The first item opened in an experiment downloads that experiment's responses file (about 20–30 MB for COVID-19, 2 MB for VisLies), so later items open at once.

The optional **LLM Analysis** tab sends the responses of the selected items to a model chosen by the reader (Anthropic, OpenAI, or a local OpenAI-compatible endpoint), with the reader's own API key, directly from the browser.
The key is kept in memory only.

## Run locally

The app uses ES modules, so it must be served over HTTP rather than opened as a file:

```bash
cd explorer
python3 -m http.server 8000
# open http://localhost:8000
```

No build step is needed. D3 and DuckDB-WASM load from public CDNs.

The address keeps the current view, for example `?dataset=vislies&exp=E2B&key=i___all&item=2016-02`, so a view can be shared as a link.

## Code structure

```
explorer/
├── index.html                 page skeleton; the select options are filled in from js/config.js
├── css/
│   ├── base.css               design tokens (dark and light themes), reset, form controls
│   ├── layout.css             top bar and three-panel layout
│   ├── plot.css               scatterplot, brush, legend, selection badge
│   ├── items.css              id search and item list
│   └── detail.css             tabs and the four detail panes
└── js/
    ├── main.js                entry point: boot, data loading, wiring of the events
    ├── config.js              data sources, datasets, experiments, embedding keys, taxonomies
    ├── state.js               shared state and selection helpers
    ├── events.js              minimal publish/subscribe bus between views
    ├── url.js                 view state in the page address
    ├── db.js                  DuckDB-WASM setup and query helpers
    ├── data/
    │   ├── items.js           items of a dataset: labels, captions, details, image links
    │   └── results.js         models, UMAP projections, model agreement, responses
    ├── views/
    │   ├── controls.js        top bar selects
    │   ├── scatter.js         scatterplot, brushing, legend
    │   ├── itemList.js        item list and selection by id
    │   ├── detail.js          tab routing
    │   └── panes/
    │       ├── imagePane.js       Image & Caption
    │       ├── agreementPane.js   Agreement & Scores (three charts)
    │       ├── responsesPane.js   Model Responses
    │       └── analysisPane.js    LLM Analysis
    ├── llm/
    │   ├── providers.js       Anthropic and OpenAI-compatible API calls
    │   └── prompts.js         item and cluster analysis prompts
    └── utils/
        ├── dom.js             escaping and formatting helpers
        ├── colors.js          color encodings
        └── theme.js           light/dark toggle
```

Views do not import each other: they emit events (`item:select`, `selection:change`, `controls:data`, …) that `main.js` handles.

### Adding a dataset

1. Put the model outputs in the results repo as `<dir>/E1A.parquet` … `<dir>/E2C.parquet`, and the explorer data as `explorer/<dir>/umap/<key>/<experiment>.parquet` and `explorer/<dir>/model_agreement/<key>/<experiment>.parquet`.
2. Add an entry to `DATASETS` in `js/config.js`: the dataset repo, its id, caption and label columns, and the fields to show in the detail tab.

## Deployment

Every push to `main` that changes `explorer/` runs the GitHub Actions workflow `.github/workflows/deploy-explorer.yml`, which uploads this folder to the Space.
The workflow needs a repository secret `HF_TOKEN`: a Hugging Face access token with write access to the Space.

## License

Code and data are released under [CC BY-NC 4.0](https://creativecommons.org/licenses/by-nc/4.0/).
