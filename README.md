# Sopan Sans

A font that stops you from cursing. *Sopan* means polite in Indonesian.

[![Demo: typing swears and watching the font swap them](docs/demo.gif)](https://sopansans.clarissabuilds.com)

**[Try it here](https://sopansans.clarissabuilds.com)** · [download the font](dist/SopanSans.ttf) · [video](dist/sopan-sans-demo.mp4)

There is no app, no extension and no server. You type "what the fuck", the font draws "what the freak", and the red squiggle tells you it did something. It works in Indonesian and English, and it reads the rest of the sentence before it picks a word:

| You type | You see | Why |
|---|---|---|
| kok gitu anjir | kok gitu **cuy** | slang, like "bro" |
| wkwk ah anjing lu | wkwk ah **dasar** lu | joking |
| gue marah. ah anjing lu | gue marah. ah **gitu** lu | same words, but angry |
| ah babi | ah **elah** | a swear |
| lu mau makan babi | lu mau makan babi | actual pork, so leave it alone! |
| shit i forgot my keys | **shoot** i forgot my keys | oops |
| this shit is annoying | this **stuff** is annoying | here it's a thing |

It started when I saw [Slop Sans](https://github.com/context-dot-dev/slopsans), a font that underlines AI slop. Intuitively, if a font can *notice* a phrase, it can also *replace* it. So, can a font clean up my language?

If you just want to use it, scroll to [Setup](#setup). Otherwise, let's start with the easy part.

## 1. How can a font replace a word?

You know how some fonts turn `->` into a nice arrow? That's a ligature. Fonts can carry small rules (called GSUB, for glyph substitution) that say "when you see these shapes in a row, draw this other shape instead". Your text never changes, only the drawing does.

So the simplest version is one rule per swear:

```
f u c k  ->  f r e a k
```

Awesome, so that's a font that censors you. Each new letter also gets a piece of red squiggle under it, which is just another (coloured) glyph.

But then "lu mau makan babi" (do you want to eat pork?) gets censored too, and "this shit is annoying" becomes "this shoot is annoying". The same swear needs a different word in a different sentence, so we need context.

## 2. How does it know the context?

A font can't run a neural network. Funnily enough, it *can* count, and that turns out to be enough.

First, we gave every swear up to eight possible meanings, and each meaning has its own softer words:

| Meaning | Example | Softer word |
|---|---|---|
| literal | gue pelihara anjing (I have a dog) | left alone |
| surprise | what the fuck | freak, heck |
| filler | kok gitu anjir | cuy, bro |
| intensifier | this is so fucking good | freaking, flipping |
| oops | shit i forgot my keys | shoot, crud |
| joking | wkwk ah anjing lu | dasar |
| angry | gue marah. ah anjing lu | gitu |
| a thing | this shit is annoying | stuff |

Then every nearby word votes. "wkwk" (haha) votes for joking, "marah" (angry) votes for angry, "makan" (eat) votes for literal. Each vote is a whole number from -7 to 7, and a word right next to the swear votes differently from one ten words away. We add up the votes, and the highest total wins:

$$\text{score}(m) = b_{\text{swear},\,m} + \sum_{w \,\in\, \text{nearby words}} W_{\text{distance}(w),\; w,\; m}$$

Here are the real totals for the same four words after two different openings:

| Before "ah anjing lu" | literal | surprise | filler | intensifier | oops | joking | angry | Font shows |
|---|---|---|---|---|---|---|---|---|
| wkwk | 3 | 8 | 19 | 3 | 10 | **33** | 23 | ah **dasar** lu |
| gue marah. | 4 | 3 | 17 | 7 | 10 | 25 | **28** | ah **gitu** lu |

So is it a model or just a table? Both, honestly. It's a linear model that was trained, but once trained it's a table of 151,200 small numbers (7 distances x 2,700 words x 8 meanings), and about 40% of them are zero.

It looks at 14 words before the swear and 7 after. If two softer words fit equally well, the other words in the sentence decide which one you get, so "what the fuck" is *freak* and "where the fuck" is *flip*.

## 3. How does a font add numbers?

This is the nitty-gritty part, so feel free to skip it.

GSUB rules can only swap shapes for shapes. The trick is to make invisible, zero-width shapes that *mean* something. We have 48 invisible glyphs per meaning, and each one stands for a running total from 0 to 47. "Add 3" is then just a rule that swaps glyph 20 for glyph 23, if it can see a certain word nearby.

```mermaid
flowchart TD
    A["gue marah. ah anjing lu"] --> B["Find the words, put an invisible tag in each one"]
    B --> C["The swear gets 8 invisible counters, one per meaning"]
    C --> D["Each nearby word moves the counters up or down"]
    D --> E["Compare the counters, highest one wins"]
    E --> F["Swap the letters, add the squiggle"]
    F --> G["Remove everything invisible"]
    G --> H["gue marah. ah gitu lu"]
```

In total that's 1,031 groups of rules and 4,597 invisible glyphs, all removed before you see anything. [src/build_font.py](src/build_font.py) writes all of it.

A few pairs were too specific for voting, so they're plain hand-written rules. "ah" + swear becoming "ah elah" is one of them.

## 4. Where did the words and the training data come from?

**The swear list.** The first version was too small. I typed "kok gitu anjay" and nothing happened, which is a bit embarrassing for a swear font. So we checked the list against:

- the abusive word list and slang dictionary from [Ibrohim and Budi](https://github.com/okkyibrohim/id-multi-label-hate-speech-and-abusive-language-detection)
- Wiktionary's vulgar word categories
- 13,169 Indonesian tweets from the same authors, looking for words that show up mostly in the abusive ones

The last idea is borrowed from Slop Sans. They compared AI writing with human writing to find phrases that give AI away, and we compared abusive tweets with clean ones. The list now has 437 spellings, plus stretched ones like "anjirrr".

**The training sentences.** About 200,000 of them:

- most come from templates we wrote, like "this {swear} is {adjective}", filled with random words ([src/grammar.py](src/grammar.py))
- angry and joking Indonesian sentences, and some extra chat sentences, written by Qwen3.5-9B running locally
- English tweets from [Davidson et al.](https://github.com/t-davidson/hate-speech-and-offensive-language)
- shuffled nonsense, so one unknown word can't swing the result

**The training.** Every vote starts at zero. We show the model a sentence where we already know the meaning, let it add up the votes, and check who won. If "joking" won but the answer was "angry", the votes of the words in that sentence get nudged a little towards angry. Do that 14 times over all the sentences and "marah" ends up voting angry by itself, nobody typed that number in.

Two tricks made it work inside a font:

- **Round while training, not after.** A font can only add whole numbers, so the model always scores with the rounded votes. Otherwise it learns 2.4 and 2.6 and falls apart when both get rounded.
- **Hide words at random.** Sometimes a word is swapped for "unknown", and sometimes everything before a certain point disappears, because that's what a line break does to a font.

The first version was also bad at long sentences. "I have been working on this project for months. this shit is fucking annoying" came out as "this heck". Boring words like "still" had only ever shown up next to one mood, so they picked up a vote they didn't deserve, and in a long sentence those add up. The fix was putting everyday filler sentences around the examples, whatever the mood.

Claude also wrote most of the templates and labelled the tweets, so keep that in mind when you read the scores below.

## 5. Does it work?

| Test | Score |
|---|---|
| Does it notice the swear? (real tweets it never trained on) | 106 of 107 |
| Does it pick the right meaning? English tweets | 46 of 59 |
| Does it pick the right meaning? Indonesian tweets | 41 of 57 |
| Angry or joking, from one Indonesian sentence before "ah anjing lu" | 71 of 91 |
| Chat sentences we wrote ourselves (and tuned on, so take it lightly) | 93 of 96 |
| Does the font draw exactly what the model says? | 4,008 of 4,008 |

If you always guessed "angry" you'd get 35 of the 59 English ones and 32 of the 57 Indonesian ones, so it really is reading the sentence. Frankly, these are small tests, and training the same thing again with a different random seed moves the scores by a few points.

It still gets things wrong. "gue udah bantuin lu pindahan seharian tapi lu gak bilang makasih sama sekali, babi lu" is clearly angry (I helped you move all day and you didn't even say thanks), and it thinks we're joking.

## What it can't do

- **It only changes how the text looks.** If you copy it, you get the swear back, and the person you're texting sees the original unless they have the font too. To change the actual text, use [dist/soften.js](dist/soften.js): `soften("kok gitu anjir")`.
- Browsers draw one line at a time, so being angry on the previous line is forgotten.
- "anj\*ng", "k0ntol" and other creative spellings get through.
- Slurs are not in the list. They don't have a cute version.
- A paragraph that is mostly swearing gets slow (about 120 ms per key at 36 swears). At that point the font is not your problem haha.

## Setup

**Mac:** download [SopanSans.ttf](dist/SopanSans.ttf), double click it, press Install, then pick "Sopan Sans" in any app that lets you choose a font.

**Website:**

```css
@font-face { font-family: "Sopan Sans"; src: url("SopanSans.woff2") format("woff2"); }
body { font-family: "Sopan Sans", sans-serif; }
```

Go easy on `letter-spacing`: the words still change in Chrome, but the squiggle gets small gaps.

## Extension (Sopan Santun)

The [`extension/`](extension/README.md) folder turns this font into a Chrome/Firefox extension. On X, Instagram, Threads, TikTok, YouTube, Facebook, Reddit, LinkedIn, WhatsApp Web and Telegram Web it can:

- render user content in Sopan Sans (visual only, site UI untouched),
- actually rewrite swears in posts and comments as you read them, and
- soften your posts, comments and DMs right before they are sent.

All three toggles live in the toolbar popup, with per-site switches.

**Install (no build step):**

1. Download the [latest release zip](https://github.com/ffrizzyy/sopan-santun/releases/latest) and unzip it — you get a folder with `manifest.json` directly inside.
2. **Chrome / Edge / Brave:** open `chrome://extensions`, turn on **Developer mode**, click **Load unpacked** and pick that folder. Pin **Sopan Santun** to the toolbar.
3. **Firefox (142+):** open `about:debugging#/runtime/this-firefox`, click **Load Temporary Add-on…** and pick the `manifest.json` inside that folder (temporary: Firefox removes it on restart).

No zip needed to work from source: the repo's [`extension/`](extension/README.md) folder *is* the finished extension — load that folder unpacked directly, or run `node extension/scripts/pack.mjs` to rebuild the zip. Tabs that were already open are picked up when you open the popup, so no refresh is needed. See [extension/README.md](extension/README.md) for troubleshooting, architecture and tests. The extension code is MIT-licensed ([extension/LICENSE](extension/LICENSE)); it collects and sends nothing ([extension/PRIVACY.md](extension/PRIVACY.md)). Store listing prep (copy, permission justifications, screenshots, QA checklist) is in [`store/`](store/README.md).

## Train

Want your own words? Edit [src/lexicon.py](src/lexicon.py), then:

```sh
python3 -m venv .venv
.venv/bin/pip install torch numpy fonttools brotli uharfbuzz playwright imageio-ffmpeg
.venv/bin/python src/train.py          # writes build/model.json
.venv/bin/python src/build_font.py     # model -> font
.venv/bin/python src/check_font.py     # does the font agree with the model?
.venv/bin/python src/build_page.py     # demo page and soften.js
```

You only need `train.py` if you change the meanings or the templates. For a new spelling of a word that's already there, start from `build_font.py`.

## Data

The tweets are other people's words, so they are not in this repo. The Indonesian ones are CC BY-NC-SA and were only used to find missing swears and to test, never to train. Without the English tweets `train.py` still runs, but your model will come out slightly different from mine.

## Thanks

- [Slop Sans](https://github.com/context-dot-dev/slopsans) for the idea and the squiggle
- [Inter](https://github.com/rsms/inter) for the letters. Sopan Sans is under the same [SIL Open Font License](dist/OFL.txt)
