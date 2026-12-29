# Vocab Drill 中文

**2026-12-29 に [Vocab Drill](https://github.com/nightshrine/vocab-drill) の中文に移りました。** 今の公開先は https://nightshrine.github.io/vocab-drill/zh/ です。このリポジトリの `site/index.html` は、そこへ移すだけのページです。直すのは新しいリポジトリで行います。下は移る前の説明です。

日本語を話す人が、中国語（普通話・簡体字）の単語を HSK の級の順に積み上げる、ブラウザだけで動く単語カードです。英語版の [Vocab Drill](https://github.com/nightshrine/vocab-drill) と同じ作り・同じ復習のルールで、記録は別々に保存されます。

公開先: https://nightshrine.github.io/vocab-drill-zh/

## できること

### 単語（Home / Words）

- HSK 1〜9 級の 11,000 語すべて（1 級 300、2 級 200、3 級 500、4 級 1,000、5 級 1,600、6 級 1,800、7〜9 級 5,600。7〜9 級は大綱どおり 1 つにまとめる）
- カードには、簡体字・声調記号つきの拼音・日本語の意味・例文（拼音と日本語訳つき）・似た語と反対の語。日本語と同じ字で意味が違う語には注意書き
- 1 回に学ぶ語数を選んで、カード（または一覧）で学習。Space で答え、K = 知っている、L = 完全に覚えた、J = 知らない
- 覚えた語は 3・7・14・30 日後に復習。3 回目の復習からは、日本語を見て中国語を思い出すカードになる。最後の復習を越えると定着し、その 90 日後と、さらに 180 日後にもう一度確かめる
- 忘れた語は 2 段階下がり（定着した語は 3 段階目に戻り）、早めにまた出る。答えなかったカードは変わらない
- 推定語彙数と、いまの HSK の級が分かるピラミッド（1〜6 級と 7–9 級）、目標の級と日付までの予測つきの伸びのグラフ、全単語を 1 語 1 マスで並べた図、全単語の一覧

### 言い回し（Grammar）

- ふだん英語で言っている言い回し 43 種類・151 文を、英語を見て中国語で言うドリル。復習の間隔は単語と同じ
- 推定語彙数には数えない

学習の記録はブラウザの中だけに保存されます。別のブラウザや端末に移すときは、Settings の「Save backup file」と「Load backup file」を使うか、GitHub の secret Gist での同期を使います。

## 構成

`site/` の中身がそのまま公開されます。

| ファイル | 内容 |
|---|---|
| `data/words.jsonl` | 単語データ（1 行 1 語） |
| `data/grammar.txt` | 言い回しと文 |
| `data/base.json` | 語・拼音・品詞・級・頻度の順位（出典は下） |
| `data/recorded.json` | 録音の記録（どの声で、何回目に録れたか） |
| `app/template.html` | アプリ本体。画面とルールを直すのはここ |
| `site/index.html` | 上の 4 つから作ったページ（手で直さない） |
| `site/audio/` | 読み上げの音声（mp3）。ファイル名は中身から決まる |
| `tools/` | ページと音声を作る道具と検査 |
| `docs/cards.md` | 級を足すときの手順と、カードの書き方 |
| `.github/workflows/deploy.yml` | main に入ると `site/` を GitHub Pages に公開する |

## 直し方

```sh
python tools/check.py                         # 単語データの検査（拼音と漢字の対応など）
python tools/grammar.py                       # 言い回しの検査
python tools/build.py                         # site/index.html を作る
python tools/record.py <Kokoro> zf_028 <SenseVoice>  # 足りない録音だけを作り、声調と聞き取りで検査する
node tools/torture.mjs                        # 壊れた記録・長い使用・同期で壊れないか
node tools/same_rules.mjs <英語版の index.html> # 復習のルールが英語版と同じか
python tools/listen.py <SenseVoice>           # 出来上がった録音の聞き取り検査だけをする
python tools/readings.py <拼音の書き起こしモデル> # 多音字が拼音どおりに読まれているか
```

Python には `onnxruntime` `numpy` `pypinyin` `sherpa-onnx`、ほかに `node` `lame` `ffmpeg` が要ります。

手元で見るときは `python3 -m http.server -d site` を動かして開きます。`?today=2026-03-01` をつけると、その日のつもりで動きます。

## 単語データの出典

- 語と級: 2025 年 11 月に公表された新しい HSK の大綱（1 級 300・2 級 500・3 級 1,000・4 級 2,000・5 級 3,600・6 級 5,400・7–9 級 11,000 語。いずれも累計）。[hsk30](https://pypi.org/project/hsk30/)（[harukicoder/hsk30](https://github.com/harukicoder/hsk30)、MIT License）と [krmanik/HSK-3.0](https://github.com/krmanik/HSK-3.0)（CC BY-SA 4.0）を突き合わせた
- 拼音・品詞: krmanik/HSK-3.0（CC BY-SA 4.0）。拼音は complete-hsk-vocabulary と pypinyin にも突き合わせ、「疼爱」（téng'ài）と「温差」（wēnchā）は表の誤りと見て直した
- 頻度の順位: [complete-hsk-vocabulary](https://github.com/drkameleon/complete-hsk-vocabulary)（MIT License）。そこに無い語は、[jieba](https://github.com/fxsjy/jieba)（MIT License）の辞書の出現数から位置を見積もった
- 日本語の意味・注意書き・例文・訳・似た語・反対の語、Grammar の文: このアプリのために AI（Claude）が書いたもの。間違いが残っているかもしれません

単語データ（`data/` と `site/index.html` の中の単語の部分）は、もとに合わせて [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) です。

## 音声の出典

- 声: [Kokoro-82M-v1.1-zh](https://huggingface.co/hexgrad/Kokoro-82M-v1.1-zh)（hexgrad、Apache License 2.0）の `zf_028`（女性）。人の録音ではなく、AI の合成音声です（単語の「坏」だけは、はっきり聞こえるように同じモデルの `zf_006` を 15% 混ぜた）
- 漢字ではなくカードの拼音から音を作っているので、多音字（行・长・了 など）は拼音どおりに読みます。文の中の 3 声の連続だけは、実際の発音に合わせて変えています
- 音素への変換に [pypinyin](https://github.com/mozillazg/python-pinyin)（MIT License）、録音の検査に [SenseVoice](https://github.com/FunAudioLLM/SenseVoice) と sherpa-onnx の zipformer（WenetSpeech、拼音で書き起こすもの）を使った。検査のモデルはこのリポジトリに入っていない

音声を読み込めないとき（つながっていないときなど）は、その端末に入っている中国語の声で読み上げます。
