# Price Action Lab

[Open the course](https://muthu-rk.github.io/price-action/) · [Practise on historical charts](https://muthu-rk.github.io/price-action/replay.html)

Ten visual lessons cover price formation, support and resistance, trend structure, candlesticks, volume, strategy rules, sizing and decision review. Each skill check records the first answers to three questions and an application case. A separate 132-chart recognition bank includes near misses. The progress panel shows the latest complete chapter scores and tracks historical chart reads.

## Course videos

The 24 narrated videos follow the exercises across ten chapters and historical replay. Follow the links in each chapter’s learning goals to watch a worked example. Try the first four sample trades in Chapter 9 and the final ABC case in Chapter 10 before watching their reviews. The replay video uses Apple on 15 September 2016. The live exercise draws a chart at random.

The MP4 files and matching posters live in `tutorial/pages/videos/`. Videos 01–03 have dark and `-light` versions with identical timing. Videos 04–24 each use one light version in both themes. The player in `films.js` uses the timed transcript below each video for captions and scene links. Videos load on demand and play one at a time. You can complete every exercise without watching them.

## Historical practice

The bundled sample contains 506 AAPL daily observations from February 2015 to February 2017. The source is the [Plotly finance chart CSV](https://github.com/plotly/datasets/blob/6a88de1c9a95f0019566d3b568eb26444feda686/finance-charts-apple.csv). The MIT notice accompanies the data in `market.js`. Prices use unadjusted open, high, low and close columns rounded to cents. The replay also accepts local daily CSV files in rupees or dollars. See the data panel for the format.

The six mechanical rules are educational variants. The chart drill overweights setups for practice. The full test includes all 484 eligible windows, including passes and unfilled orders. Overlap, small samples, simplified fills and costs limit interpretation. All executions are simulated. No broker connection or investment recommendations are provided.

Progress and explicitly saved journal entries use local browser storage. The journal supports text export and individual deletion. No notes or imported data are uploaded. Profiles shared with others are unsuitable for sensitive notes. Data may disappear when storage is cleared. Local file URLs may isolate storage between pages.

## Maintenance

Edit files in `tutorial/pages/`. This directory is the single source published by GitHub Pages. Each lesson uses a shared `course.js` for skills and the journal. The historical exercise additionally uses `market.js`, `rules.js` and `replay.js`. No build or third-party scripts are required.

Open `tutorial/pages/index.html` for offline study, or serve the folder over HTTP for shared progress. Run `node scripts/check-site.mjs` and `node scripts/check-replay.mjs` before publishing. Preview changed exercises at narrow and wide widths in both themes. The workflow runs both checks on pushes to `main` and deploys only the course directory.
