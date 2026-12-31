---
title: "Introduction to Vim"
date: 2022-02-06
description: "A practical guide to Vim’s modes, movement, editing commands, search, macros, marks, tabs, and other essentials for working efficiently."
summaries:
  ja: 'Vimのモード、移動、編集コマンド、検索、マクロ、マーク、タブなど、効率よく作業するための基本をまとめた実践ガイド。'
  zh: 'Vim 實用指南，涵蓋模式、移動、編輯指令、搜尋、巨集、標記、分頁等高效工作的必備知識。'
  pt: 'Um guia prático dos modos do Vim, movimentação, comandos de edição, busca, macros, marcas, abas e outros recursos essenciais para trabalhar com eficiência.'
tags:
  - vim
---

# Introduction to Vim

Vim is one of the most powerful text editors you can think of. In this article, I will introduce you some basic and useful Vim commands.

## Vim Modes

There are two main modes in Vim. Normal Mode and Insert Mode.
In Insert Mode you can type on the document as in any other text editor. In Normal Mode you can execute commands to navigate through the file or modify it.

### Entering Normal Mode

Press `Esc` to enter Normal Mode. (Most Vim users usually remap escape to caps lock. On a Mac you can do it using [Karabiner](https://github.com/pqrs-org/Karabiner-Elements).)

### Entering Insert Mode

To enter insert mode you just have to type `i` or `a` while on Normal Mode. If you entered Insert Mode with the `i` key, you will be able to insert text on the left side of your cursor. In contrast, with `a`, you will insert text on the right side of the cursor. `C` (Shift-c) deletes all the text from the cursor position to the end of the line and puts you in Insert Mode.

There is also `o` that allows you to insert text on the next line.

#### Uppercased Versions

- `I` (Shift-i) will put you on insert mode on the beginning of the line.
- `A` (Shift-a) will put you on insert mode on the end of the line.
- `O` (Shift-o) will put you on insert mode on the previous line.

### Visual Mode

Visual Mode is used for selecting text.

- `v` Enter visual mode.
- `V` Enter visual line mode.
- `ctrl-v` Enter visual block mode.

### Exiting Vim

The most known way of exiting Vim is using `:wq` (write and quit) or `:q!` (quit without saving).

But there is a more efficient way of exiting Vim. You type `ZZ` (shift-zz) to exit Vim saving or `ZQ` (shift-zq) to exit it without saving.

## Cursor Movement

### Basic Movement (HJKL)

- `h` Move to the left.
- `j` Move down.
- `k` Move up.
- `l` Move to the right.

### Movement Word per Word

- `w` Move to the next word.
- `W` Move to the next word (separated by whitespace).
- `b` Move a word backwards.
- `B` Move a word backwards (separated by whitespace).
- `e` Move to the end of the next word.
- `E` Move to the end of the next word (separated by whitespace).

You can use all of these commands with a count. e.g. `5w` to move the cursor 5 words forward.

### Moving the Cursor

- `H` Put the cursor on the top.
- `M` Put the cursor on the middle.
- `L` Put the cursor on the bottom.

> [!tip] Mnemonic
> High, Middle, Low.

### Movement by Paragraph

- `{` Move the cursor a paragraph up.
- `}` Move the cursor a paragraph down.

### Movement through the Line

#### Including Whitespace

- `0` Go to the beginning of the line.
- `$` Go to the end of the line.

#### Not Including Whitespace

- `^` Go to the beginning of the line.
- `g_` Go to the end of the line.

<div id="g-and-gg" aria-hidden="true"></div>

### Moving through the File with `G` and `gg`

- `G` Go to the bottom of the file.
- `gg` Go to the top of the file.

<div id="f-and-t" aria-hidden="true"></div>

### Finding a Character with `f` and `t`

- `f` followed by a character `a` moves the cursor to the next occurrence of `a` on a line.
- `t` followed by a character `a` moves the cursor to the character before the next occurrence of `a` on a line.

#### Example

The cursor starts on the first character.

<pre><code><mark class="vim-cursor">T</mark>he quick brown fox jumps over the lazy dog.</code></pre>

Using `fb` puts the cursor on the `b` in “brown.”

<pre><code>The quick <mark class="vim-cursor">b</mark>rown fox jumps over the lazy dog.</code></pre>

Using `tb` puts the cursor on the space before “brown.”

<pre><code>The quick<mark class="vim-cursor"> </mark>brown fox jumps over the lazy dog.</code></pre>

### Moving the Screen

- `zt` Put the current line on the top of the screen.
- `zz` Put the current line on the middle of the screen.
- `zb` Put the current line on the bottom of the screen.

### Matching Brackets

`%` Jump to the matching parenthesis, brackets, etc.

### Marks

Record your current position in a register.

- `mb` Set a mark on register `b`. (Using an uppercased mark like `mB` makes it accessible on all the files being edited.)
- `'b` Go to the mark set on `b`.
- `:marks` List all the current marks.
- `:delmarks b` Delete a mark.
- `:delmarks a-c` Delete a range of marks.
- `:delmarks!` Delete all the marks.

## Editing Text

### Deleting Text

To delete text, you can use the `d` followed by what you want to delete.
(You can use all of the following commands with `c` instead of `d` to delete and CHANGE what you just deleted. In other words, it deletes and puts you on Insert Mode.)

#### Counts

In Vim you can specify the number of times to execute a command. For example, you can delete a line with `dd` and `5dd` for deleting 5 lines at once. It also works for other commands like `5dap`, `5daw`, etc.

#### Some Delete Commands

- `diw` Delete a word.
- `daw` Delete a word w/ surrounding whitespace.
- `di(` Delete inside a ().
- `da(` Delete a (), including the parentheses.
- `di[` Delete inside a [].
- `da[` Delete a [], including the brackets.
- `di{` Delete inside a {}.
- `da{` Delete a {}, including the braces.
- `dip` Delete inside a paragraph.
- `dap` Delete a paragraph w/ surrounding whitespace.
- `dit` Delete inside an HTML tag.
- `dat` Delete an HTML tag and what is inside it.
- `dw` Delete word, only works if the cursor is positioned on the beginning of the word.
- `D` Delete from the cursor to the end of the line.
- `dd` Delete the current line.
- `5dd` Delete the next 5 lines.
- `dG` Delete from the current line until the end of the document.
- `dgg` Delete from the current line until the beginning of the document.

### Copying and Pasting

- `y` (for YANK) copy. (e.g. to copy a word type `yw`)
- `yy` Copy a whole line.
- `p` Paste.

### Undo and Redo

- `u` Undo the last change.
- `U` Undo the last changes on the current line.
- `ctrl-r` Redo the last change.

<div id="-command" aria-hidden="true"></div>

### Repeating the Last Edit with `.`

Rerun the last executed command on Normal Mode.

<div id="g" aria-hidden="true"></div>

### Commands Starting with `g`

- `g` + `h`, `j`, `k`, `l`, `0`, `$`, etc. navigates an one line paragraph.
- `gq` Reformat an one line paragraph.
- `ga` Give you the ASCII value of the current character.
- `gf` Open the file under the cursor.
- `gi` Continue inserting text to where you were before.

### Indentation

Indent the current line with `>>`, or unindent it with `<<`.

## Search and Replace

### Searching

- `/` Search. (Navigate with `n` or `N`)
- `?` Search backwards. (Navigate with `n` or `N`)


- `//` Search for the last pattern searched.
- `??` Search for the last pattern searched backwards.


- `*` Search the current word.
- `#` Search the current word backwards.


- `:set ic` Search case insensitively.

### Replacing Text

```vim
:%s/old/new/g
:%s/old/new/gi (case insensitive)
:%s/old/new/gc (prompts before each replacement)
```

## Files, Tabs, and Macros

<div id="editing" aria-hidden="true"></div>

### Opening Files

`:edit` or `:e` open a file in Vim. (On a new tab for example.)

### Tabs

- `:tabnew` Open a new tab.
- `:tabnext` Go to the next tab. (Also `:tabn`)
- `:tabprevious` Go to the previous tab. (Also `:tabp`)
- `:tabfirst` Go to the first tab.
- `:tablast` Go to the last tab.
- `:tabmove (num)` Move the current tab to the specified `num`.

### Macros

Start / Stop recording a macro with `q` on one of Vim’s 26 registers (a-z).
Use `@` with the register key to play the recorded macro.
You can play it `n` times with `n@q` with `q` being the register.

### Running a Shell Command

Use `:!` to run a Shell command.
e.g. `:! ls` to run `ls`.
