# earwitness-local

Two speech recognisers on your own computer. Nothing is uploaded.

```
cd local
uv run earwitness-local interview.m4a
```

It writes `interview.earwitness.json` beside the recording, or `interview-2.earwitness.json` if you already have one. Open both at `/local` on the site. The first run downloads two models, about 1 GB. After that it works with the network off.
