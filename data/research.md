# PrefixTax research — checked 1 Jan 2027

## Why this, why now
- Prompt caching is the biggest LLM cost lever of 2026-27: cache reads bill at
  ~5-10% of base input across Anthropic, OpenAI and Google; newest tiers 2.5-5%.
  Sources (checked 1 Jan 2027):
  - https://www.digitalapplied.com/blog/prompt-caching-2026-cut-llm-costs-engineering-guide
  - https://www.developersdigest.tech/blog/prompt-caching-cost-reduction-guide-claude-openai-gemini
  - https://aicost.tools/blog/prompt-caching-llm-cost-math/
  - https://www.spheron.network/blog/prompt-caching-pricing-compared-openai-anthropic-gemini-vs-s/
- Cache writes cost extra on Anthropic (1.25x 5-min / 2x 1-hour TTL) and newer
  OpenAI families (1.25x) — reuse must actually happen for caching to pay.
- Agent instruction files keep growing (AGENTS.md / CLAUDE.md / skills), so the
  stable prefix is large, valuable, and one volatile line away from useless:
  - https://juliofalbo.ai/blog/your-ai-markdown-files-are-costing-you-more-than-tokens
  - https://www.developersdigest.tech/blog/claude-md-vs-agents-md-vs-skill-md-repository-architecture-2027

## GitHub gap (search_repositories, 1 Jan 2027)
- "prompt cache analyzer cost": 8 repos, top 8 stars
- "llm prompt cache optimization tool": 11 repos, top 6 stars
- "AGENTS.md token cost analyzer": 1 repo, 0 stars
- "warranty tracker receipt": 108 repos (rejected: crowded)
- Hidden-text/resume injection: already covered by xyvara/undertext (rejected: duplicate)

## Worked example math (illustrative, shown as such)
5,000 tokens x 10,000 req/day x $3/1M = $150/day full price;
cache-read at 10% = $15/day. Overpay ~$4,050/month.
