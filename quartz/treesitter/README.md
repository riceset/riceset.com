# Tree-sitter highlighting

Colors the site's code blocks the way Neovim does with [riceset/dotfiles](https://github.com/riceset/dotfiles):
the same parsers, the same nvim-treesitter queries and the same One Dark Darker colors. It all runs
while the site builds, so visitors only download the finished HTML.

| File                    | What it is                                                                  |
| ----------------------- | --------------------------------------------------------------------------- |
| `index.ts`              | the highlighter                                                             |
| `theme.ts`              | which piece of code gets which color, from `lua/highlights.lua`             |
| `../styles/syntax.scss` | the colors, from Ghostty's `riceset-dark` and `riceset-light` themes        |
| `grammars/`             | the parsers, compiled to WebAssembly and compressed                         |
| `queries/`              | nvim-treesitter's queries, plus the ones in `after/queries` in the dotfiles |
| `sources.json`          | the exact version of each                                                   |
| `reference.json`        | colors read from Neovim's screen, which the tests compare with              |

- **Snippets:** code cut out of a larger file, such as an `else` without its `if`, is parsed inside code
  like the one it came from (`CONTEXTS` in `index.ts`).
- **Add a language:** add it to the list in `update.mjs`, then run `node quartz/treesitter/update.mjs`.
  Until then its code blocks use Shiki's colors.
- **Follow the dotfiles:** run the same command after updating nvim-treesitter there. Copy color
  changes by hand to `theme.ts` and `syntax.scss`.
- `web-tree-sitter` is pinned to the version inside Neovim 0.12, because newer ones color broken or
  partial code differently.
