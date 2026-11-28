# Data license

The files in [`data/`](data/) (`models.json`, `models.csv`, `changelog.json`) and the bundled snapshot
in the npm package are licensed under the
**[Creative Commons Attribution 4.0 International License (CC BY 4.0)](https://creativecommons.org/licenses/by/4.0/)**.

You may use, share and adapt the data for any purpose, including commercially, as long as you give
appropriate credit. Suggested attribution:

> LLM price data: [AI Model Tracker by AppHelp](https://aimodels.apphelp.net)

```html
LLM price data: <a href="https://aimodels.apphelp.net">AI Model Tracker by AppHelp</a> (CC BY 4.0)
```

The source code (everything outside `data/`) is MIT-licensed, see [LICENSE](LICENSE).

## Source and accuracy

Prices and specs are compiled daily from [OpenRouter's public models API](https://openrouter.ai/api/v1/models)
and normalised to USD per 1M tokens. Prices can differ from a provider's direct pricing (batch discounts,
regional pricing, long-context tiers, free tiers are not modelled). The data is provided "as is", without
warranty of any kind. Model and product names are trademarks of their respective owners.
