# Price Action Lab

[Open the interactive course](https://muthu-rk.github.io/price-action/)

Ten visual lessons follow a fictional stock from its first matched orders to a paper-trading journal. Build a candle, mark support and resistance, recognise patterns, replay breakouts, compare volume and practise six long and short setups. Then size a position, test a rule against unseen examples and review how you made each decision.

All charts and trades are simulated. The exercises teach observation and decision-making. They provide no evidence of future returns. There is no broker connection, trading account or cloud journal. Download your journal note before leaving the exercise.

## Run and maintain

Open [the course index](tutorial/pages/index.html) directly in a modern browser. Each lesson includes its own styles, JavaScript and SVG charts. The exercises work offline. External reading links require an internet connection.

Edit the HTML in `tutorial/pages/`. This directory is the single source for the published course. Run `node scripts/check-site.mjs` to check navigation and inline script syntax. Preview changed exercises on narrow and wide screens, test light and dark themes, and try both correct and incorrect answers.

The Pages workflow checks pushes to `main` and publishes only `tutorial/pages/` to GitHub Pages. No separate build, branch or generated copy is needed.
