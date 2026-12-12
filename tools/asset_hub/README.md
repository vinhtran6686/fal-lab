# Asset Hub

Local web page that shows what the repo has: every character (cards, an overview matrix, and per character every slot it
should have, filled or empty) and every lib-fx effect (tree, filters, frame player, build). Stdlib server, 0 USD.

```
npm start                                   menu: 1 = Asset Hub (http://127.0.0.1:8766/)
python tools/asset_hub/server.py [--port 8766] [--no-browser]
python tools/asset_hub/scan.py [heroes/<id>] the same data on the command line
```

Full guide (Vietnamese): [docs/tools/asset_hub/asset-hub-guide.md](../../docs/tools/asset_hub/asset-hub-guide.md).
