#!/usr/bin/env python3
"""Build curated 60-word 3-deck dataset + 120 dual-track (real vs trap) MP3s
+ 1200x630 Open Graph card for Say-It Duel (pronounce.renlab.ai/duel)
and reusable by the Douyin Interest Card build.

Run from repo root: python3 tools/build-duel-deck.py
"""
from __future__ import annotations

import concurrent.futures
import hashlib
import json
import os
import pathlib
import subprocess
import sys
import tempfile
from PIL import Image, ImageDraw, ImageFont

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from duel_entries_v2 import EXTRA_ENTRIES

REPO = pathlib.Path(__file__).resolve().parent.parent
DUEL_DIR = REPO / "docs" / "duel"
AUDIO_DIR = DUEL_DIR / "audio"
AUDIO_DIR.mkdir(parents=True, exist_ok=True)
MANIFEST_PATH = AUDIO_DIR / "manifest.json"

NEURAL_VOICES = [
    "en-US-AndrewNeural",
    "en-US-AriaNeural",
    "en-US-BrianNeural",
]
EDGE_TTS_BIN = os.environ.get("EDGE_TTS_BIN", "/Users/baidu/.local/bin/edge-tts")
VOICE = "Samantha"
RATE = 158
TTS_ENGINE = os.environ.get("DUEL_TTS_ENGINE", "neural")

# 60 carefully curated high-controversy words across 3 decks (20 each).
# Every entry has a verified canonical reading (real_tts) and a classic real-world
# mispronunciation (trap_tts) that creates unmistakable auditory contrast.
DECK_ENTRIES = [
    {
        "slug": "cache",
        "deck": "daily",
        "word": "Cache",
        "ipa": "/kæʃ/",
        "real_tts": "cash.",
        "trap_tts": "cachet.",
        "real_en": "\"cash\" (1 syllable)",
        "trap_en": "\"ka-SHAY\" (that's cachet)",
        "real_zh": "cash（像现金）",
        "trap_zh": "卡谢 / 凯奇",
        "receipt_en": "Identical to 'cash'. Saying 'ka-shay' is actually a different French word: cachet.",
        "receipt_zh": "和现金 cash 完全同音；念成「卡谢」其实是另一个法语词 cachet。",
        "badge_en": "Cambridge US",
        "badge_zh": "剑桥美音",
        "source_url": "/word/cache",
        "speak_accept": [
            "cash",
            "cache"
        ]
    },
    {
        "slug": "queue",
        "deck": "daily",
        "word": "Queue",
        "ipa": "/kjuː/",
        "real_tts": "queue.",
        "trap_tts": "kwee-wee.",
        "real_en": "\"Q\" (like the letter Q)",
        "trap_en": "\"kwee-wee\" / \"kway\"",
        "real_zh": "直接读字母 Q",
        "trap_zh": "奎威 / 昆",
        "receipt_en": "The last four letters (u-e-u-e) are just waiting silently in line behind Q.",
        "receipt_zh": "后面四个字母 u-e-u-e 都在安静排队，只发一个 Q 的音。",
        "badge_en": "Cambridge US",
        "badge_zh": "剑桥美音",
        "source_url": "/word/queue",
        "speak_accept": [
            "queue",
            "cue",
            "q",
            "kew"
        ]
    },
    {
        "slug": "suite",
        "deck": "daily",
        "word": "Suite",
        "ipa": "/swiːt/",
        "real_tts": "sweet.",
        "trap_tts": "suit.",
        "real_en": "\"sweet\" (like candy)",
        "trap_en": "\"suit\" (like a jacket)",
        "real_zh": "sweet（像甜的）",
        "trap_zh": "suit（像西装）",
        "receipt_en": "Test suite, hotel suite, Office suite — all sound identical to 'sweet', never 'suit'.",
        "receipt_zh": "不管是酒店套房还是测试套件 test suite，全念 sweet，绝不是西装 suit。",
        "badge_en": "Cambridge US",
        "badge_zh": "剑桥美音",
        "source_url": "/word/suite",
        "speak_accept": [
            "sweet",
            "suite"
        ]
    },
    {
        "slug": "archive",
        "deck": "daily",
        "word": "Archive",
        "ipa": "/ˈɑːrkaɪv/",
        "real_tts": "archive.",
        "trap_tts": "ar-cheeve.",
        "real_en": "\"AR-kive\" (hard K)",
        "trap_en": "\"ar-CHEEV\" (soft ch)",
        "real_zh": "AR-kive（发 K 音）",
        "trap_zh": "阿奇夫（发 ch 音）",
        "receipt_en": "From Greek arkheion — 'ch' is a hard /k/, and it rhymes with 'drive', not 'achieve'.",
        "receipt_zh": "源自希腊语，ch 发硬音 /k/，结尾像 drive，不要和 achieve 搞混。",
        "badge_en": "Cambridge US",
        "badge_zh": "剑桥美音",
        "source_url": "/word/archive",
        "speak_accept": [
            "archive",
            "ar kive",
            "arkive"
        ]
    },
    {
        "slug": "adobe",
        "deck": "daily",
        "word": "Adobe",
        "ipa": "/əˈdoʊbi/",
        "real_tts": "Adobe.",
        "trap_tts": "ah-dobe.",
        "real_en": "\"uh-DOH-bee\" (3 syllables)",
        "trap_en": "\"uh-DOBE\" (silent e)",
        "real_zh": "uh-DOH-bee（奥多比，3音节）",
        "trap_zh": "阿多布（吞掉尾音 e）",
        "receipt_en": "Named after Adobe Creek in California — the final 'e' is always pronounced 'bee'.",
        "receipt_zh": "取自加州一条溪流名，末尾的 e 必须发音，三音节 uh-DOH-bee。",
        "badge_en": "Official",
        "badge_zh": "官方读音",
        "source_url": "/word/adobe",
        "speak_accept": [
            "adobe",
            "a dobe",
            "uh doh bee"
        ]
    },
    {
        "slug": "niche",
        "deck": "daily",
        "word": "Niche",
        "ipa": "/niːʃ/",
        "real_tts": "neesh.",
        "trap_tts": "nee-chay.",
        "real_en": "\"neesh\" (rhymes with quiche)",
        "trap_en": "\"nee-chay\" (like Nietzsche)",
        "real_zh": "neesh（1个音节）",
        "trap_zh": "尼采 / 尼奇",
        "receipt_en": "French loanword: one syllable 'neesh' (US also accepts 'nitch', never 'nee-chay').",
        "receipt_zh": "法语借词，单音节 neesh（美音也有人念 nitch），千万别念成哲学家尼采。",
        "badge_en": "Cambridge US",
        "badge_zh": "剑桥美音",
        "source_url": "/word/niche",
        "speak_accept": [
            "niche",
            "neesh",
            "nitch"
        ]
    },
    {
        "slug": "recipe",
        "deck": "daily",
        "word": "Recipe",
        "ipa": "/ˈrɛsəpi/",
        "real_tts": "recipe.",
        "trap_tts": "ree-sipe.",
        "real_en": "\"RESS-uh-pee\" (3 syllables)",
        "trap_en": "\"ree-SIPE\" (like recite)",
        "real_zh": "RESS-uh-pee（3音节）",
        "trap_zh": "瑞赛普（2音节）",
        "receipt_en": "Latin imperative 'take!' — three syllables, final 'e' is spoken, unlike 'receipt'.",
        "receipt_zh": "源自拉丁语，结尾 e 必须发音，三音节 RESS-uh-pee，别和 receipt 搞混。",
        "badge_en": "Cambridge US",
        "badge_zh": "剑桥美音",
        "source_url": "/word/recipe",
        "speak_accept": [
            "recipe",
            "ress uh pee"
        ]
    },
    {
        "slug": "debris",
        "deck": "daily",
        "word": "Debris",
        "ipa": "/dəˈbriː/",
        "real_tts": "debris.",
        "trap_tts": "deb-riss.",
        "real_en": "\"duh-BREE\" (silent s)",
        "trap_en": "\"DEB-riss\" (voiced s)",
        "real_zh": "duh-BREE（s 不发音）",
        "trap_zh": "德布里斯（把 s 念出来了）",
        "receipt_en": "French origin: the final 's' is completely silent and stress falls on the second syllable.",
        "receipt_zh": "法语词，词尾的 s 完全静音，重音在第二音节 duh-BREE。",
        "badge_en": "Cambridge US",
        "badge_zh": "剑桥美音",
        "source_url": "/word/debris",
        "speak_accept": [
            "debris",
            "duh bree",
            "the brie"
        ]
    },
    {
        "slug": "genre",
        "deck": "daily",
        "word": "Genre",
        "ipa": "/ˈʒɑːnrə/",
        "real_tts": "genre.",
        "trap_tts": "jen-ruh.",
        "real_en": "\"ZHAHN-ruh\" (soft zh)",
        "trap_en": "\"JEN-ruh\" (hard j)",
        "real_zh": "ZHAHN-ruh（像法语柔音）",
        "trap_zh": "珍若 / 根若",
        "receipt_en": "Opens with the /ʒ/ sound from 'treasure' or 'measure', not the J of 'general'.",
        "receipt_zh": "开头不是 general 的 J，而是 pleasure 里中间那个柔和的 /ʒ/ 音。",
        "badge_en": "Cambridge US",
        "badge_zh": "剑桥美音",
        "source_url": "/word/genre",
        "speak_accept": [
            "genre",
            "john ruh",
            "zhan ruh"
        ]
    },
    {
        "slug": "meme",
        "deck": "daily",
        "word": "Meme",
        "ipa": "/miːm/",
        "real_tts": "meme.",
        "trap_tts": "meh-meh.",
        "real_en": "\"meem\" (rhymes with cream)",
        "trap_en": "\"meh-may\" (2 syllables)",
        "real_zh": "meem（和 team 押韵）",
        "trap_zh": "么么 / 梅梅",
        "receipt_en": "Coined by Richard Dawkins in 1976 to rhyme with 'gene' and 'cream'.",
        "receipt_zh": "道金斯 1976 年仿照 gene 造的词，单音节 meem，不是「么么」。",
        "badge_en": "Creator · Dawkins",
        "badge_zh": "造词者实锤",
        "source_url": "/word/meme",
        "speak_accept": [
            "meme",
            "meem",
            "mean"
        ]
    },
    {
        "slug": "gif",
        "deck": "daily",
        "word": "GIF",
        "ipa": "/dʒɪf/",
        "real_tts": "jiff.",
        "trap_tts": "G, I, F.",
        "real_en": "\"jif\" (creator says soft G)",
        "trap_en": "\"G-I-F\" (spelled out)",
        "real_zh": "jif（发明人认证软 G）",
        "trap_zh": "拆开念 G-I-F",
        "receipt_en": "Creator Steve Wilhite told the NYT in 2013: \"It is a soft 'G,' pronounced 'jif.' End of story.\"",
        "receipt_zh": "发明人 Steve Wilhite 2013 年在纽约时报盖章：发软音 jif（虽然网友常和硬 G 打架，但绝不拆字母）。",
        "badge_en": "Creator · Wilhite",
        "badge_zh": "发明人实锤",
        "source_url": "/word/gif",
        "speak_accept": [
            "gif",
            "jif",
            "jeff"
        ]
    },
    {
        "slug": "chaos",
        "deck": "daily",
        "word": "Chaos",
        "ipa": "/ˈkeɪɑːs/",
        "real_tts": "chaos.",
        "trap_tts": "chowss.",
        "real_en": "\"KAY-oss\" (hard K)",
        "trap_en": "\"CHOW-ss\" (soft ch)",
        "real_zh": "KAY-oss（发 K 音）",
        "trap_zh": "吵死 / 乔斯",
        "receipt_en": "Greek root again: 'ch' is /k/, followed by 'ay-oss' — think Chaos Engineering.",
        "receipt_zh": "希腊词根 ch 发 /k/，混沌工程 Chaos Engineering 念 KAY-oss。",
        "badge_en": "Cambridge US",
        "badge_zh": "剑桥美音",
        "source_url": "/word/chaos",
        "speak_accept": [
            "chaos",
            "kay oss"
        ]
    },
    {
        "slug": "colonel",
        "deck": "daily",
        "word": "Colonel",
        "ipa": "/ˈkɜːrnəl/",
        "real_tts": "kernel.",
        "trap_tts": "ko-lo-nel.",
        "real_en": "\"kernel\" (there's a hidden R!)",
        "trap_en": "\"ko-LO-nel\" (as spelled)",
        "real_zh": "和 Linux kernel 完全同音！",
        "trap_zh": "科洛内尔（照拼写念）",
        "receipt_en": "Pronounced identically to OS 'kernel' — an 18th-century French/Italian spelling collision.",
        "receipt_zh": "英语史上最离谱拼写：拼成 colonel，但读音和内核 kernel 100% 一模一样。",
        "badge_en": "Cambridge US",
        "badge_zh": "剑桥美音",
        "source_url": "/word/kernel",
        "speak_accept": [
            "colonel",
            "kernel",
            "cur null"
        ]
    },
    {
        "slug": "choir",
        "deck": "daily",
        "word": "Choir",
        "ipa": "/ˈkwaɪər/",
        "real_tts": "choir.",
        "trap_tts": "choy-er.",
        "real_en": "\"kwire\" (rhymes with wire)",
        "trap_en": "\"choy-er\" (like choice)",
        "real_zh": "kwire（和 wire 押韵）",
        "trap_zh": "乔伊尔",
        "receipt_en": "Sounds exactly like 'quire' / rhymes with 'wire' and 'fire' — zero 'ch' sound.",
        "receipt_zh": "读起来完全像 kwire，和 wire / fire 押韵，根本没有 ch 的音。",
        "badge_en": "Cambridge US",
        "badge_zh": "剑桥美音",
        "source_url": "/browse",
        "speak_accept": [
            "choir",
            "quire",
            "wire"
        ]
    },
    {
        "slug": "resume",
        "deck": "daily",
        "word": "Résumé",
        "ipa": "/ˈrɛzəmeɪ/",
        "real_tts": "rezumay.",
        "trap_tts": "rezoom.",
        "real_en": "\"REZ-oo-may\" (CV / job doc)",
        "trap_en": "\"re-ZOOM\" (that's the verb)",
        "real_zh": "REZ-oo-may（简历）",
        "trap_zh": "re-ZOOM（那是动词“继续”）",
        "receipt_en": "As a noun (your CV), it's 3 syllables: REZ-oo-may. 'Re-ZOOM' means to continue playing.",
        "receipt_zh": "面试聊简历必须念三音节 REZ-oo-may；念成 re-ZOOM 是“继续播放”的意思。",
        "badge_en": "Cambridge US",
        "badge_zh": "剑桥美音",
        "source_url": "/browse",
        "speak_accept": [
            "resume",
            "res oo may",
            "rez oo may"
        ]
    },
    {
        "slug": "subtle",
        "deck": "daily",
        "word": "Subtle",
        "ipa": "/ˈsʌtəl/",
        "real_tts": "subtle.",
        "trap_tts": "sub-tull.",
        "real_en": "\"SUT-ul\" (silent B)",
        "trap_en": "\"SUB-tle\" (voiced B)",
        "real_zh": "SUT-ul（字母 B 静音）",
        "trap_zh": "萨布托（把 B 念出来了）",
        "receipt_en": "The 'b' in subtle is completely silent — just like 'debt' and 'doubt'.",
        "receipt_zh": "开会说“有个 subtle bug”，字母 b 彻底静音，和 debt / doubt 一样。",
        "badge_en": "Cambridge US",
        "badge_zh": "剑桥美音",
        "source_url": "/browse",
        "speak_accept": [
            "subtle",
            "suttle",
            "settle"
        ]
    },
    {
        "slug": "gauge",
        "deck": "daily",
        "word": "Gauge",
        "ipa": "/ɡeɪdʒ/",
        "real_tts": "gauge.",
        "trap_tts": "gowj.",
        "real_en": "\"gayj\" (rhymes with page)",
        "trap_en": "\"gowj\" (that's gouge)",
        "real_zh": "gayj（和 page 押韵）",
        "trap_zh": "高奇 / 狗奇",
        "receipt_en": "Prometheus gauge metrics rhyme with 'page' and 'stage' — never 'gouge'.",
        "receipt_zh": "监控里的 gauge 指标和 page / stage 押韵，不是 gouge。",
        "badge_en": "Cambridge US",
        "badge_zh": "剑桥美音",
        "source_url": "/browse",
        "speak_accept": [
            "gauge",
            "gage",
            "cage"
        ]
    },
    {
        "slug": "excel",
        "deck": "daily",
        "word": "Excel",
        "ipa": "/ɪkˈsɛl/",
        "real_tts": "Excel.",
        "trap_tts": "ex-ul.",
        "real_en": "\"ik-SELL\" (stress 2nd syllable)",
        "trap_en": "\"EX-cell\" (stress 1st syllable)",
        "real_zh": "ik-SELL（重音在第二音节）",
        "trap_zh": "艾克赛欧（重音放错了）",
        "receipt_en": "Stress sits squarely on SELL (ik-SELL), identical to the verb 'to excel'.",
        "receipt_zh": "不是重音在前的 EX-cell，而是和动词一样，重音落在后面 ik-SELL。",
        "badge_en": "Cambridge US",
        "badge_zh": "剑桥美音",
        "source_url": "/word/excel",
        "speak_accept": [
            "excel",
            "ik sell",
            "excell"
        ]
    },
    {
        "slug": "schedule",
        "deck": "daily",
        "word": "Schedule",
        "ipa": "/ˈskɛdʒuːl/",
        "real_tts": "schedule.",
        "trap_tts": "shed-yool.",
        "real_en": "\"SKEJ-ool\" (US standard)",
        "trap_en": "\"SHED-yool\" (UK / alt)",
        "real_zh": "SKEJ-ool（美音主流，sk 开头）",
        "trap_zh": "SHED-yool（英音 sh 开头）",
        "receipt_en": "American English says SKEJ-ool with a hard /sk/, while British English says SHED-yool.",
        "receipt_zh": "美式职场通用 SKEJ-ool（像 sk 开头），英式念 SHED-yool，开会别念成“斯凯杜尔”。",
        "badge_en": "Cambridge US",
        "badge_zh": "剑桥美音",
        "source_url": "/duel",
        "speak_accept": [
            "schedule",
            "skej ool",
            "skedjool"
        ]
    },
    {
        "slug": "coupon",
        "deck": "daily",
        "word": "Coupon",
        "ipa": "/ˈkuːpɒn/",
        "real_tts": "koo-pon.",
        "trap_tts": "cue-pon.",
        "real_en": "\"KOO-pon\" (no Y sound)",
        "trap_en": "\"KYOO-pon\" (adds a Q)",
        "real_zh": "KOO-pon（酷庞，没有 Q 音）",
        "trap_zh": "KYOO-pon（Q 庞）",
        "receipt_en": "Both exist in the US, but the original French-rooted dictionary primary is KOO-pon (like cool).",
        "receipt_zh": "源自法语，主流词典首选 KOO-pon（像 cool 开头），很多人爱多加个 Q 音念成 KYOO-pon。",
        "badge_en": "Cambridge US",
        "badge_zh": "剑桥美音",
        "source_url": "/duel",
        "speak_accept": [
            "coupon",
            "koo pon",
            "coopon"
        ]
    },
    {
        "slug": "arxiv",
        "deck": "ai",
        "word": "arXiv",
        "ipa": "/ˈɑːrkaɪv/",
        "real_tts": "archive.",
        "trap_tts": "ark-siff.",
        "real_en": "\"AR-kive\" (like archive)",
        "trap_en": "\"ar-ksiv\" (reading X as ks)",
        "real_zh": "AR-kive（直接念 archive！）",
        "trap_zh": "阿克西夫（把 X 念成 ks）",
        "receipt_en": "Founder Paul Ginsparg: the X is the Greek letter Chi (χ), so it's pronounced just like 'archive'.",
        "receipt_zh": "创始人 Paul Ginsparg 亲口实锤：中间的 X 是希腊字母 χ，整个词就是 archive！",
        "badge_en": "Creator · Ginsparg",
        "badge_zh": "创始人原声实锤",
        "source_url": "/word/arxiv",
        "speak_accept": [
            "archive",
            "arxiv",
            "ar kive"
        ]
    },
    {
        "slug": "claude",
        "deck": "ai",
        "word": "Claude",
        "ipa": "/klɔːd/",
        "real_tts": "Claude.",
        "trap_tts": "cloud.",
        "real_en": "\"clawd\" (rhymes with applaud)",
        "trap_en": "\"cloud\" (like iCloud)",
        "real_zh": "clawd（像“克劳德”，嘴张开）",
        "trap_zh": "cloud（念成“云”了！）",
        "receipt_en": "Named after Claude Shannon — rhymes with 'broad' and 'applaud', never 'cloud'.",
        "receipt_zh": "致敬信息论之父克劳德·香农，发 /ɔː/ 音，每天都在用可千万别念成“云 cloud”！",
        "badge_en": "Official · Anthropic",
        "badge_zh": "官方读音",
        "source_url": "/word/claude",
        "speak_accept": [
            "claude",
            "clawed",
            "claud"
        ]
    },
    {
        "slug": "gemini",
        "deck": "ai",
        "word": "Gemini",
        "ipa": "/ˈdʒɛmɪnaɪ/",
        "real_tts": "Gemini.",
        "trap_tts": "jem-uh-nee.",
        "real_en": "\"JEM-in-eye\" (ends in eye)",
        "trap_en": "\"jeh-MEE-nee\" (ends in knee)",
        "real_zh": "JEM-in-eye（结尾是 eye）",
        "trap_zh": "杰米尼（结尾念成 nee）",
        "receipt_en": "US English & Google's launch videos end with 'eye' (/naɪ/), stressed on JEM.",
        "receipt_zh": "美音和 Google 官方发布会全念 JEM-in-eye，结尾发 /naɪ/ 不是 nee。",
        "badge_en": "Creator · Google",
        "badge_zh": "官方发布会实锤",
        "source_url": "/word/gemini",
        "speak_accept": [
            "gemini",
            "jem in eye"
        ]
    },
    {
        "slug": "nvidia",
        "deck": "ai",
        "word": "Nvidia",
        "ipa": "/ɛnˈvɪdiə/",
        "real_tts": "Nvidia.",
        "trap_tts": "nah-veedia.",
        "real_en": "\"en-VID-ee-uh\" (short i)",
        "trap_en": "\"nuh-VEE-dee-uh\" (long ee)",
        "real_zh": "en-VID-ee-uh（像 video）",
        "trap_zh": "恩维迪亚（长音 VEE）",
        "receipt_en": "From Latin invidia (envy) + video — short /ɪ/ in VID, like 'video'.",
        "receipt_zh": "取自拉丁语 invidia（嫉妒）+ video，中间是短音 VID，不是长音 VEE。",
        "badge_en": "Wikipedia Lead",
        "badge_zh": "官方/维基词条",
        "source_url": "/word/nvidia",
        "speak_accept": [
            "nvidia",
            "in vidia",
            "en vidia"
        ]
    },
    {
        "slug": "anthropic",
        "deck": "ai",
        "word": "Anthropic",
        "ipa": "/ænˈθrɒpɪk/",
        "real_tts": "Anthropic.",
        "trap_tts": "an-throw-pick.",
        "real_en": "\"an-THROP-ik\" (stress THROP)",
        "trap_en": "\"AN-thro-pik\" (stress 1st)",
        "real_zh": "an-THROP-ik（重音在中间 THROP）",
        "trap_zh": "安斯洛匹克（重音放在开头）",
        "receipt_en": "Like 'philanthropic' — stress lands hard on the second syllable THROP.",
        "receipt_zh": "和 philanthropic 一样，重音死死咬在第二音节 THROP 上。",
        "badge_en": "Cambridge US",
        "badge_zh": "剑桥美音",
        "source_url": "/word/anthropic",
        "speak_accept": [
            "anthropic",
            "an thropic"
        ]
    },
    {
        "slug": "qwen",
        "deck": "ai",
        "word": "Qwen",
        "ipa": "/kwɛn/",
        "real_tts": "kwen.",
        "trap_tts": "Q, when.",
        "real_en": "\"kwen\" (1 syllable, like Gwen)",
        "trap_en": "\"Q-wen\" (2 syllables)",
        "real_zh": "kwen（单音节，像“困/昆”）",
        "trap_zh": "拆成两截念 Q-wen",
        "receipt_en": "Short for Tongyi Qianwen — pronounced as a single syllable 'kwen', rhyming with 'when'.",
        "receipt_zh": "通义千问的英文简称，欧美 AI 圈和官方都读单音节 kwen（类似 Gwen）。",
        "badge_en": "Official · Alibaba",
        "badge_zh": "官方读法",
        "source_url": "/word/qwen",
        "speak_accept": [
            "qwen",
            "kwen",
            "gwen",
            "quinn",
            "when"
        ]
    },
    {
        "slug": "llama",
        "deck": "ai",
        "word": "Llama",
        "ipa": "/ˈlɑːmə/",
        "real_tts": "llama.",
        "trap_tts": "yah-muh.",
        "real_en": "\"LAH-muh\" (English L)",
        "trap_en": "\"LAY-muh\" / \"luh-LAH-muh\"",
        "real_zh": "LAH-muh（拉玛）",
        "trap_zh": "莱玛 / 亚玛",
        "receipt_en": "In English & Meta talks, it's plain LAH-muh — just like the fluffy Andean animal.",
        "receipt_zh": "Meta 官方和英文圈都直接按羊驼 llama 念 LAH-muh，不发西班牙语 Y 音。",
        "badge_en": "Meta Official",
        "badge_zh": "Meta 官方",
        "source_url": "/word/llama",
        "speak_accept": [
            "llama",
            "lama",
            "lah ma"
        ]
    },
    {
        "slug": "mistral",
        "deck": "ai",
        "word": "Mistral",
        "ipa": "/ˈmɪstrəl/",
        "real_tts": "mistral.",
        "trap_tts": "my-stral.",
        "real_en": "\"MISS-trul\" (short i)",
        "trap_en": "\"MY-stral\" (long i)",
        "real_zh": "MISS-trul（短音 miss）",
        "trap_zh": "迈斯特罗（长音 MY）",
        "receipt_en": "Named after the cold wind in southern France — short i ('MISS-trul', French: mee-STRAL).",
        "receipt_zh": "法国南部著名的西北风，英文读短音 MISS-trul（法语 mee-STRAL），不是 MY。",
        "badge_en": "Cambridge US",
        "badge_zh": "剑桥美音",
        "source_url": "/word/mistral",
        "speak_accept": [
            "mistral",
            "miss trul"
        ]
    },
    {
        "slug": "groq",
        "deck": "ai",
        "word": "Groq",
        "ipa": "/ɡrɑːk/",
        "real_tts": "grock.",
        "trap_tts": "grow-cue.",
        "real_en": "\"grok\" (1 syllable, like rock)",
        "trap_en": "\"grow-Q\" (spelling the Q)",
        "real_zh": "grock（和 rock 押韵）",
        "trap_zh": "格罗Q（把末尾 Q 念出来）",
        "receipt_en": "Sounds identical to Elon's Grok — one syllable rhyming with 'rock'.",
        "receipt_zh": "虽然拼成 q，但读音和马斯克的 Grok 一模一样，单音节 grock。",
        "badge_en": "Official · Groq",
        "badge_zh": "官方读音",
        "source_url": "/word/groq",
        "speak_accept": [
            "grok",
            "groq",
            "grock",
            "rock"
        ]
    },
    {
        "slug": "ollama",
        "deck": "ai",
        "word": "Ollama",
        "ipa": "/oʊˈlɑːmə/",
        "real_tts": "oh-llama.",
        "trap_tts": "ah-luh-muh.",
        "real_en": "\"oh-LAH-muh\" (O + llama)",
        "trap_en": "\"AH-luh-muh\" (like Alabama)",
        "real_zh": "oh-LAH-muh（O + llama）",
        "trap_zh": "阿勒玛 / 奥拉马（重音放错）",
        "receipt_en": "Simply 'oh' + 'llama' — stress sits on LAH.",
        "receipt_zh": "就是 oh 加上羊驼 llama，重音在中间 LAH。",
        "badge_en": "Community",
        "badge_zh": "社区共识",
        "source_url": "/word/ollama",
        "speak_accept": [
            "ollama",
            "oh llama",
            "o llama"
        ]
    },
    {
        "slug": "cuda",
        "deck": "ai",
        "word": "CUDA",
        "ipa": "/ˈkuːdə/",
        "real_tts": "koo-duh.",
        "trap_tts": "cue-duh.",
        "real_en": "\"KOO-duh\" (like barracuda)",
        "trap_en": "\"KYOO-duh\" (like cute)",
        "real_zh": "KOO-duh（酷达）",
        "trap_zh": "Q达（KYOO-duh）",
        "receipt_en": "No 'y' glide — straight 'KOO-duh', just like the end of 'barracuda'.",
        "receipt_zh": "没有 Q 的音，直接念 KOO-duh（像酷达），不是 KYOO-duh。",
        "badge_en": "Official · NVIDIA",
        "badge_zh": "NVIDIA 官方",
        "source_url": "/word/cuda",
        "speak_accept": [
            "cuda",
            "koo duh",
            "coulda"
        ]
    },
    {
        "slug": "kettu",
        "deck": "ai",
        "word": "Kettu",
        "ipa": "/ˈkɛtuː/",
        "real_tts": "ket-too.",
        "trap_tts": "key-too.",
        "real_en": "\"KEH-too\" (Finnish for fox, stress 1st)",
        "trap_en": "\"keh-TOO\" / \"KEE-too\"",
        "real_zh": "KEH-too（芬兰语“狐狸”，重音在首）",
        "trap_zh": "keh-TOO / KEE-too（重音偏后）",
        "receipt_en": "Viral multi-agent coding workbench (KettuAI/Kettu, orange fox logo). Named after Finnish kettu ('fox') — stress the first syllable: KEH-too.",
        "receipt_zh": "爆火的开源多 Agent 编码工作台（橘色狐狸 Logo），源自芬兰语 kettu（狐狸），重音在首音节 KEH-too，不是 keh-TOO。",
        "badge_en": "Finnish Origin",
        "badge_zh": "芬兰原音",
        "source_url": "/word/kettu",
        "speak_accept": [
            "kettu",
            "keh too",
            "ket too"
        ]
    },
    {
        "slug": "grok",
        "deck": "ai",
        "word": "Grok",
        "ipa": "/ɡrɒk/",
        "real_tts": "grock.",
        "trap_tts": "growk.",
        "real_en": "\"grahk\" (rhymes with rock)",
        "trap_en": "\"growk\" (long O like broke)",
        "real_zh": "grahk（像 rock，短音 o）",
        "trap_zh": "growk（发长音 o，像 broke）",
        "receipt_en": "Coined by Heinlein in 1961 (\"to understand intuitively\") and used by xAI — rhymes with rock, never broke.",
        "receipt_zh": "马斯克 xAI 的模型，源自科幻经典词“秒懂”，和 rock 押韵念 grahk，绝不念 growk！",
        "badge_en": "Oxford / xAI",
        "badge_zh": "官方读音",
        "source_url": "/word/grok",
        "speak_accept": [
            "grok",
            "grock",
            "grahk"
        ]
    },
    {
        "slug": "manus",
        "deck": "ai",
        "word": "Manus",
        "ipa": "/ˈmɑːnəs/",
        "real_tts": "mah-nuss.",
        "trap_tts": "may-nuss.",
        "real_en": "\"MAH-nuhs\" (Latin for hand)",
        "trap_en": "\"MAY-nuhs\" (long A)",
        "real_zh": "MAH-nuhs（拉丁语“手”，重音在首）",
        "trap_zh": "MAY-nuhs（曼努斯 / 梅纳斯）",
        "receipt_en": "From the MIT motto \"Mens et Manus\" (mind and hand) — Latin short/broad A: MAH-nuhs.",
        "receipt_zh": "取自 MIT 校训 Mens et Manus（手脑并用），拉丁语“手”念 MAH-nuhs，不是 MAY-nuhs。",
        "badge_en": "Latin Origin",
        "badge_zh": "官方出处",
        "source_url": "/word/manus",
        "speak_accept": [
            "manus",
            "mah nuhs",
            "man us"
        ]
    },
    {
        "slug": "cursor",
        "deck": "ai",
        "word": "Cursor",
        "ipa": "/ˈkɜːrsər/",
        "real_tts": "cursor.",
        "trap_tts": "ker-sore.",
        "real_en": "\"CUR-sir\" (stress 1st syllable)",
        "trap_en": "\"ker-SOR\" (stress 2nd)",
        "real_zh": "CUR-sir（像“光标”，重音在首）",
        "trap_zh": "ker-SOR（库尔索，重音在后）",
        "receipt_en": "Just the ordinary English word for screen cursor — stress the first syllable: CUR-sir.",
        "receipt_zh": "爆火 AI 编辑器，直接念英文“光标” CUR-sir，重音在最前面，别念成“库尔索”。",
        "badge_en": "Cambridge US",
        "badge_zh": "剑桥美音",
        "source_url": "/word/cursor",
        "speak_accept": [
            "cursor",
            "cur sir"
        ]
    },
    {
        "slug": "perplexity",
        "deck": "ai",
        "word": "Perplexity",
        "ipa": "/pərˈplɛksəti/",
        "real_tts": "perplexity.",
        "trap_tts": "purr-plex-ittee.",
        "real_en": "\"per-PLEK-suh-tee\" (stress PLEK)",
        "trap_en": "\"PER-pleks-ity\" (stress PER)",
        "real_zh": "per-PLEK-suh-tee（重音在 PLEK）",
        "trap_zh": "PER-pleks-ity（重音放在开头）",
        "receipt_en": "AI search engine named after the NLP metric — stress the second syllable: per-PLEK-suh-tee.",
        "receipt_zh": "AI 搜索巨头，重音在第二个音节 PLEK（per-PLEK-suh-tee），别把重音放最前面。",
        "badge_en": "Cambridge US",
        "badge_zh": "剑桥美音",
        "source_url": "/word/perplexity",
        "speak_accept": [
            "perplexity",
            "per plek suh tee"
        ]
    },
    {
        "slug": "sora",
        "deck": "ai",
        "word": "Sora",
        "ipa": "/ˈsɔːrə/",
        "real_tts": "sora.",
        "trap_tts": "so-rah.",
        "real_en": "\"SOR-uh\" (Japanese for sky)",
        "trap_en": "\"soh-RAH\" (stress 2nd)",
        "real_zh": "SOR-uh（日语“天空”，重音在前）",
        "trap_zh": "soh-RAH（重音拖到后面）",
        "receipt_en": "OpenAI's video model named after Japanese sora (空, sky) — light first-syllable stress: SOR-uh.",
        "receipt_zh": "OpenAI 视频模型，源自日语“空（天空）”，干脆念 SOR-uh，别拖长尾音成 soh-RAH。",
        "badge_en": "OpenAI Official",
        "badge_zh": "官方读音",
        "source_url": "/word/sora",
        "speak_accept": [
            "sora",
            "sor ah",
            "sor uh"
        ]
    },
    {
        "slug": "pytorch",
        "deck": "ai",
        "word": "PyTorch",
        "ipa": "/ˈpaɪtɔːrtʃ/",
        "real_tts": "pie-torch.",
        "trap_tts": "pee-torch.",
        "real_en": "\"PIE-torch\" (Python's Py)",
        "trap_en": "\"PEE-torch\"",
        "real_zh": "PIE-torch（Python 的派 + 火炬）",
        "trap_zh": "PEE-torch（皮托奇）",
        "receipt_en": "Python + Torch — the Py prefix always sounds like \"pie\", never \"pee\".",
        "receipt_zh": "AI 顶流框架，Py 来自 Python 必须发 pie（派），读 PIE-torch，绝不是“皮托奇”。",
        "badge_en": "Meta AI",
        "badge_zh": "官方读音",
        "source_url": "/word/pytorch",
        "speak_accept": [
            "pytorch",
            "pie torch"
        ]
    },
    {
        "slug": "lora",
        "deck": "ai",
        "word": "LoRA",
        "ipa": "/ˈlɔːrə/",
        "real_tts": "Laura.",
        "trap_tts": "L, O, R, A.",
        "real_en": "\"LOR-uh\" (like Laura)",
        "trap_en": "\"L-O-R-A\" (spelled out)",
        "real_zh": "LOR-uh（像英文名 Laura 劳拉）",
        "trap_zh": "L-O-R-A（逐字母拼读）",
        "receipt_en": "Low-Rank Adaptation is universally pronounced like the name Laura: LOR-uh.",
        "receipt_zh": "大模型微调标配 LoRA，圈内都直接当词念成 LOR-uh（像劳拉），很少拆四个字母。",
        "badge_en": "AI Consensus",
        "badge_zh": "圈内共识",
        "source_url": "/word/lora",
        "speak_accept": [
            "lora",
            "laura",
            "lor ah"
        ]
    },
    {
        "slug": "copilot",
        "deck": "ai",
        "word": "Copilot",
        "ipa": "/ˈkoʊˌpaɪlət/",
        "real_tts": "copilot.",
        "trap_tts": "cop-uh-lot.",
        "real_en": "\"CO-pie-lot\" (co + pilot)",
        "trap_en": "\"kop-ih-lot\"",
        "real_zh": "CO-pie-lot（co + 飞行员 pilot）",
        "trap_zh": "kop-ih-lot（考皮洛特）",
        "receipt_en": "Literally \"co-pilot\" (like in an airplane cockpit) — long O and long I: CO-pie-lot.",
        "receipt_zh": "就是飞机副驾驶 co-pilot！拆成 co + pilot 念 CO-pie-lot，千万别连成“考皮洛特”。",
        "badge_en": "GitHub / Microsoft",
        "badge_zh": "官方读音",
        "source_url": "/duel",
        "speak_accept": [
            "copilot",
            "co pilot",
            "co pie lot"
        ]
    },
    {
        "slug": "github",
        "deck": "dev",
        "word": "GitHub",
        "ipa": "/ˈɡɪthʌb/",
        "real_tts": "GitHub.",
        "trap_tts": "jit-hub.",
        "real_en": "\"GIT-hub\" (hard G like get)",
        "trap_en": "\"JIT-hub\" (soft G)",
        "real_zh": "GIT-hub（硬音 G，像 get）",
        "trap_zh": "JIT-hub（吉特哈布，软 G）",
        "receipt_en": "Linus Torvalds named Git with a hard G (like \"get\"), so GitHub is always GIT-hub, never JIT-hub.",
        "receipt_zh": "Linus 亲口定调 Git 发硬音 G（像 get），读 GIT-hub，千万别念成软音“吉特哈布”！",
        "badge_en": "Creator · Linus",
        "badge_zh": "创始人原声",
        "source_url": "/word/github",
        "speak_accept": [
            "github",
            "git hub"
        ]
    },
    {
        "slug": "figma",
        "deck": "dev",
        "word": "Figma",
        "ipa": "/ˈfɪɡmə/",
        "real_tts": "Figma.",
        "trap_tts": "fie-gmuh.",
        "real_en": "\"FIG-muh\" (short i like fig)",
        "trap_en": "\"FIE-gmuh\" (long I)",
        "real_zh": "FIG-muh（像无花果 fig，短音 i）",
        "trap_zh": "FIE-gmuh（发长音 ai）",
        "receipt_en": "Starts with the short \"fig\" sound (like figment of imagination): FIG-muh.",
        "receipt_zh": "设计协作神器，开头就是英文无花果 fig（短音 i），念 FIG-muh，别发成 FIE-gmuh。",
        "badge_en": "Official",
        "badge_zh": "官方读音",
        "source_url": "/word/figma",
        "speak_accept": [
            "figma",
            "fig muh",
            "fig ma"
        ]
    },
    {
        "slug": "notion",
        "deck": "dev",
        "word": "Notion",
        "ipa": "/ˈnoʊʃən/",
        "real_tts": "notion.",
        "trap_tts": "not-ee-on.",
        "real_en": "\"NO-shun\" (like motion)",
        "trap_en": "\"NOT-ee-on\"",
        "real_zh": "NO-shun（像 motion，两音节）",
        "trap_zh": "NOT-ee-on（诺提昂）",
        "receipt_en": "Ordinary English word for \"idea\" — rhymes with motion and ocean: NO-shun.",
        "receipt_zh": "就是英文“想法/念头”，和 motion、ocean 押韵，干脆两音节 NO-shun。",
        "badge_en": "Cambridge US",
        "badge_zh": "剑桥美音",
        "source_url": "/word/notion",
        "speak_accept": [
            "notion",
            "no shun"
        ]
    },
    {
        "slug": "vercel",
        "deck": "dev",
        "word": "Vercel",
        "ipa": "/vɜːrˈsɛl/",
        "real_tts": "ver-sell.",
        "trap_tts": "ver-sul.",
        "real_en": "\"ver-SELL\" (stress 2nd)",
        "trap_en": "\"VER-sel\" (stress 1st)",
        "real_zh": "ver-SELL（重音在第二音节 SELL）",
        "trap_zh": "VER-sel（重音放在前面）",
        "receipt_en": "Vercel CEO Guillermo Rauch consistently puts the stress on the second syllable: ver-SELL.",
        "receipt_zh": "Next.js 母公司，CEO 每次发布会都把重音放后面：ver-SELL（像 sell），不是 VER-sel。",
        "badge_en": "CEO Official",
        "badge_zh": "CEO 原声",
        "source_url": "/word/vercel",
        "speak_accept": [
            "vercel",
            "ver sell"
        ]
    },
    {
        "slug": "vue",
        "deck": "dev",
        "word": "Vue",
        "ipa": "/vjuː/",
        "real_tts": "view.",
        "trap_tts": "Vee, You, Ee.",
        "real_en": "\"view\" (identical to view!)",
        "trap_en": "\"V-U-E\" (3 letters)",
        "real_zh": "view（和“视图 view”完全同音）",
        "trap_zh": "V-U-E（拆成三个字母）",
        "receipt_en": "Evan You named it after the French word for \"view\" — one syllable, pronounced exactly like view.",
        "receipt_zh": "尤雨溪取自法语“视图”，官方明确就念一个音节 view，别再拆成 V-U-E 啦！",
        "badge_en": "Creator · Evan You",
        "badge_zh": "尤雨溪原声",
        "source_url": "/word/vue",
        "speak_accept": [
            "vue",
            "view"
        ]
    },
    {
        "slug": "vite",
        "deck": "dev",
        "word": "Vite",
        "ipa": "/viːt/",
        "real_tts": "veet.",
        "trap_tts": "vight.",
        "real_en": "\"veet\" (French for fast)",
        "trap_en": "\"vight\" (like bite)",
        "real_zh": "veet（法语“快”）",
        "trap_zh": "外特 / 怀特（vight）",
        "receipt_en": "Creator Evan You (ViteConf keynote): French for 'quick', pronounced /viːt/ like 'veet'.",
        "receipt_zh": "尤雨溪在 ViteConf 亲口念 veet，取自法语“快速”，千万别念成 vight！",
        "badge_en": "Creator · Evan You",
        "badge_zh": "尤雨溪原声实锤",
        "source_url": "/word/vite",
        "speak_accept": [
            "vite",
            "veet",
            "beat",
            "feet"
        ]
    },
    {
        "slug": "nginx",
        "deck": "dev",
        "word": "nginx",
        "ipa": "/ˌɛndʒɪnˈɛks/",
        "real_tts": "engine X.",
        "trap_tts": "en-jinks.",
        "real_en": "\"engine X\"",
        "trap_en": "\"en-jinks\"",
        "real_zh": "engine X（引擎 X）",
        "trap_zh": "恩静克斯（en-jinks）",
        "receipt_en": "NGINX's official homepage settles it right at the top: \"pronounced engine-x\".",
        "receipt_zh": "NGINX 官网首页第一句盖章：念 engine X，不是「恩静克斯」。",
        "badge_en": "Official · NGINX",
        "badge_zh": "官网白纸黑字",
        "source_url": "/word/nginx",
        "speak_accept": [
            "engine x",
            "enginex",
            "nginx"
        ]
    },
    {
        "slug": "docker",
        "deck": "dev",
        "word": "Docker",
        "ipa": "/ˈdɒkər/",
        "real_tts": "Docker.",
        "trap_tts": "dough-ker.",
        "real_en": "\"DOCK-er\" (rhymes with locker)",
        "trap_en": "\"DOH-ker\" (long O)",
        "real_zh": "DOCK-er（码头工人，短音 o）",
        "trap_zh": "DOH-ker（多克尔，长音 o）",
        "receipt_en": "Literally a dockworker who loads shipping containers — short O like locker: DOCK-er.",
        "receipt_zh": "原意就是搬集装箱的“码头工人”，和 locker 押韵发短音 DOCK-er，不是长音 DOH-ker。",
        "badge_en": "Official",
        "badge_zh": "官方读音",
        "source_url": "/word/docker",
        "speak_accept": [
            "docker",
            "dock er"
        ]
    },
    {
        "slug": "kubernetes",
        "deck": "dev",
        "word": "Kubernetes",
        "ipa": "/ˌkuːbərˈnɛtiːz/",
        "real_tts": "Kubernetes.",
        "trap_tts": "coober-nets.",
        "real_en": "\"koo-ber-NET-eez\" (4 syllables)",
        "trap_en": "\"koo-ber-NETS\" (silent e)",
        "real_zh": "koo-ber-NET-eez（四音节，尾音 eez）",
        "trap_zh": "koo-ber-NETS（库伯内茨）",
        "receipt_en": "Greek for \"helmsman\" — the ending -es is pronounced \"-eez\" (like Socrates): koo-ber-NET-eez.",
        "receipt_zh": "源自希腊语“舵手”，末尾 -es 和苏格拉底 Socrates 一样发 -eez，四音节 koo-ber-NET-eez。",
        "badge_en": "CNCF Official",
        "badge_zh": "官方正音",
        "source_url": "/word/kubernetes",
        "speak_accept": [
            "kubernetes",
            "koo ber net eez",
            "kuber net eez"
        ]
    },
    {
        "slug": "python",
        "deck": "dev",
        "word": "Python",
        "ipa": "/ˈpaɪθɑːn/",
        "real_tts": "Python.",
        "trap_tts": "pee-thon.",
        "real_en": "\"PIE-thon\" (like pie)",
        "trap_en": "\"PEE-thon\"",
        "real_zh": "PIE-thon（派森，发 pie 音）",
        "trap_zh": "PEE-thon（皮森）",
        "receipt_en": "Named after Monty Python — starts with \"pie\", never \"pee\".",
        "receipt_zh": "名字致敬喜剧团 Monty Python，开头发 pie 音（派森），千万别念成“皮森”。",
        "badge_en": "Cambridge US",
        "badge_zh": "剑桥美音",
        "source_url": "/word/python",
        "speak_accept": [
            "python",
            "pie thon"
        ]
    },
    {
        "slug": "java",
        "deck": "dev",
        "word": "Java",
        "ipa": "/ˈdʒɑːvə/",
        "real_tts": "Java.",
        "trap_tts": "jay-vuh.",
        "real_en": "\"JAH-vuh\" (like lava)",
        "trap_en": "\"JAY-vuh\" (long A)",
        "real_zh": "JAH-vuh（爪哇咖啡，像 lava）",
        "trap_zh": "JAY-vuh（杰瓦）",
        "receipt_en": "Named after Java coffee — broad A rhyming with lava: JAH-vuh, never JAY-vuh.",
        "receipt_zh": "取自爪哇咖啡，和 lava 押韵念 JAH-vuh，别把第一个 a 发成长音 JAY-vuh。",
        "badge_en": "Official",
        "badge_zh": "官方读音",
        "source_url": "/word/java",
        "speak_accept": [
            "java",
            "jah vuh"
        ]
    },
    {
        "slug": "mysql",
        "deck": "dev",
        "word": "MySQL",
        "ipa": "/ˌmaɪ ɛs kjuː ˈɛl/",
        "real_tts": "my, S, Q, L.",
        "trap_tts": "my sequel.",
        "real_en": "\"my-S-Q-L\" (official docs!)",
        "trap_en": "\"my-SEE-kwul\"",
        "real_zh": "my-S-Q-L（官方白纸黑字念字母）",
        "trap_zh": "my-sequel（念成 sequel）",
        "receipt_en": "Unlike SQL itself, the official MySQL Reference Manual explicitly specifies \"My-Ess-Que-Ell\"!",
        "receipt_zh": "注意反转！SQL 可以念 sequel，但 MySQL 官方文档第一页明写正音是 My-S-Q-L！",
        "badge_en": "Official Docs",
        "badge_zh": "官方文档实锤",
        "source_url": "/word/mysql",
        "speak_accept": [
            "mysql",
            "my s q l",
            "my ess que ell"
        ]
    },
    {
        "slug": "redis",
        "deck": "dev",
        "word": "Redis",
        "ipa": "/ˈrɛdɪs/",
        "real_tts": "Redis.",
        "trap_tts": "ree-diss.",
        "real_en": "\"RED-iss\" (short e like red)",
        "trap_en": "\"REE-diss\" (long e)",
        "real_zh": "RED-iss（像红色 red，短音 e）",
        "trap_zh": "REE-diss（瑞迪斯，长音 e）",
        "receipt_en": "Stands for REmote DIctionary Server — creator Salvatore Sanfilippo says RED-iss (short e).",
        "receipt_zh": "作者原声念法：开头像红色 red（短音 e），读 RED-iss，不是长音 REE-diss。",
        "badge_en": "Creator · antirez",
        "badge_zh": "作者原声",
        "source_url": "/word/redis",
        "speak_accept": [
            "redis",
            "red iss"
        ]
    },
    {
        "slug": "oracle",
        "deck": "dev",
        "word": "Oracle",
        "ipa": "/ˈɔːrəkəl/",
        "real_tts": "Oracle.",
        "trap_tts": "oh-rack-ul.",
        "real_en": "\"OR-uh-kul\" (stress 1st)",
        "trap_en": "\"oh-RACK-ul\" (stress 2nd)",
        "real_zh": "OR-uh-kul（奥瑞克，重音在首）",
        "trap_zh": "oh-RACK-ul（欧拉科，重音在中）",
        "receipt_en": "Same as the English word for prophet/oracle — stress the first syllable: OR-uh-kul.",
        "receipt_zh": "甲骨文公司名就是英文“神谕”，重音在最前面 OR-uh-kul，别念成“欧拉科”。",
        "badge_en": "Cambridge US",
        "badge_zh": "剑桥美音",
        "source_url": "/word/oracle",
        "speak_accept": [
            "oracle",
            "or uh kul"
        ]
    },
    {
        "slug": "debian",
        "deck": "dev",
        "word": "Debian",
        "ipa": "/ˈdɛbiən/",
        "real_tts": "Debian.",
        "trap_tts": "dee-bee-un.",
        "real_en": "\"DEB-ee-un\" (Debra + Ian)",
        "trap_en": "\"DEE-bee-un\" (long E)",
        "real_zh": "DEB-ee-un（老婆 Debra + 作者 Ian）",
        "trap_zh": "迪比安（长音 DEE）",
        "receipt_en": "Ian Murdock combined his wife Debra + his own name Ian → short E 'DEB-ee-un'.",
        "receipt_zh": "创始人 Ian Murdock 用当时女友 Debra 和自己的名字拼出来的，发短音 DEB-ee-un！",
        "badge_en": "Creator · Murdock",
        "badge_zh": "创始人原声实锤",
        "source_url": "/word/debian",
        "speak_accept": [
            "debian",
            "deb ian",
            "debby in"
        ]
    },
    {
        "slug": "django",
        "deck": "dev",
        "word": "Django",
        "ipa": "/ˈdʒæŋɡoʊ/",
        "real_tts": "Django.",
        "trap_tts": "dee-jang-go.",
        "real_en": "\"JANG-go\" (the D is silent)",
        "trap_en": "\"dee-JANG-go\" (voiced D)",
        "real_zh": "JANG-go（D 完全不发音）",
        "trap_zh": "迪姜戈（把 D 念出来了）",
        "receipt_en": "Django FAQ & co-creator Jacob Kaplan-Moss: named after guitarist Django Reinhardt — silent D.",
        "receipt_zh": "官方文档与核心作者实锤：开头 D 静音，致敬爵士吉他手 Django Reinhardt。",
        "badge_en": "Official · Django",
        "badge_zh": "官方 FAQ 实锤",
        "source_url": "/word/django",
        "speak_accept": [
            "django",
            "jango"
        ]
    },
    {
        "slug": "latex",
        "deck": "dev",
        "word": "LaTeX",
        "ipa": "/ˈleɪtɛk/",
        "real_tts": "lay-tek.",
        "trap_tts": "latex.",
        "real_en": "\"LAY-tek\" (hard K)",
        "trap_en": "\"LAY-teks\" (like rubber gloves)",
        "real_zh": "LAY-tek（结尾是 k，不是橡胶！）",
        "trap_zh": "LAY-teks（念成乳胶手套了）",
        "receipt_en": "Leslie Lamport & Donald Knuth: the X is Greek Chi (χ), so it ends in /k/, never 'teks'.",
        "receipt_zh": "高德纳和莱斯利·兰伯特双双盖章：X 是希腊字母 χ，念 LAY-tek，念成乳胶手套就社死了。",
        "badge_en": "Creator · Lamport",
        "badge_zh": "作者实锤",
        "source_url": "/word/latex",
        "speak_accept": [
            "lay tech",
            "latex",
            "la tech",
            "lay tek"
        ]
    },
    {
        "slug": "supabase",
        "deck": "dev",
        "word": "Supabase",
        "ipa": "/ˈsuːpəbeɪs/",
        "real_tts": "super-base.",
        "trap_tts": "supper-base.",
        "real_en": "\"SOO-puh-base\" (like super)",
        "trap_en": "\"SUP-uh-base\" (like supper)",
        "real_zh": "SOO-puh-base（像 super base）",
        "trap_zh": "SUP-uh-base（苏帕贝斯，短 u）",
        "receipt_en": "Founder Paul Copplestone says SOO-puh-base (like \"superbase\"), not \"sup-uh-base\".",
        "receipt_zh": "开源版 Firebase，创始人原声就念 super base 的连读 SOO-puh-base，别发短音 sup。",
        "badge_en": "Founder Official",
        "badge_zh": "创始人原声",
        "source_url": "/word/supabase",
        "speak_accept": [
            "supabase",
            "super base",
            "soo puh base"
        ]
    },
    {
        "slug": "csharp",
        "deck": "dev",
        "word": "C#",
        "ipa": "/ˌsiː ˈʃɑːrp/",
        "real_tts": "C sharp.",
        "trap_tts": "C hash.",
        "real_en": "\"C sharp\" (musical note ♯)",
        "trap_en": "\"C hash\" / \"C pound\"",
        "real_zh": "C sharp（音乐升号 ♯）",
        "trap_zh": "C hash / C 井号",
        "receipt_en": "Microsoft named it after the musical note C♯ (and four + signs stacked like ++/++) — always \"C sharp\", never \"C hash\"!",
        "receipt_zh": "微软取自音乐升调 C♯（也是 C++ 再叠一层 ++），念 C sharp，千万别念成 C 井号或 C hash！",
        "badge_en": "Microsoft Official",
        "badge_zh": "微软官方正音",
        "source_url": "/word/c-sharp",
        "speak_accept": [
            "c sharp",
            "see sharp"
        ]
    },
    {
        "slug": "angular",
        "deck": "dev",
        "word": "Angular",
        "ipa": "/ˈæŋɡjələr/",
        "real_tts": "angular.",
        "trap_tts": "an-goo-ler.",
        "real_en": "\"ANG-gyuh-ler\" (stress 1st)",
        "trap_en": "\"an-GOO-ler\"",
        "real_zh": "ANG-gyuh-ler（安格尤勒，重音在首）",
        "trap_zh": "an-GOO-ler（安古勒）",
        "receipt_en": "From angle brackets <> in HTML — stress the first syllable with a \"yuh\" glide: ANG-gyuh-ler.",
        "receipt_zh": "取自 HTML 尖括号 angle，重音在开头且中间带 yuh 音：ANG-gyuh-ler，不是“安古勒”。",
        "badge_en": "Cambridge US",
        "badge_zh": "剑桥美音",
        "source_url": "/word/angular",
        "speak_accept": [
            "angular",
            "ang gyuh ler"
        ]
    }
]

def load_manifest() -> dict:
    if MANIFEST_PATH.exists():
        try:
            return json.loads(MANIFEST_PATH.read_text(encoding="utf-8"))
        except Exception:
            return {}
    return {}


def voice_for_slug(slug: str) -> str:
    """Pick one deterministic studio neural voice per word so BOTH real and trap
    for a given word share the exact same speaker (zero timbre giveaway)."""
    idx = int(hashlib.sha1(slug.encode("utf-8")).hexdigest()[:8], 16) % len(NEURAL_VOICES)
    return NEURAL_VOICES[idx]


def stamp_of(text: str, voice: str) -> str:
    return hashlib.sha1(f"{TTS_ENGINE}|{voice}|{RATE}|{text}".encode("utf-8")).hexdigest()[:16]


def render_clip(key: str, text: str, voice: str, manifest: dict) -> tuple[str, bool]:
    out_mp3 = AUDIO_DIR / f"{key}.mp3"
    st = stamp_of(text, voice)
    if out_mp3.exists() and out_mp3.stat().st_size > 500 and manifest.get(key) == st:
        return key, False

    use_neural = TTS_ENGINE == "neural" and os.path.exists(EDGE_TTS_BIN)
    raw_suffix = ".mp3" if use_neural else ".aiff"
    with tempfile.NamedTemporaryFile(suffix=raw_suffix, delete=False) as tf:
        raw_path = tf.name
    try:
        if use_neural:
            last_err = None
            for attempt in range(3):
                try:
                    subprocess.run(
                        [EDGE_TTS_BIN, "--voice", voice, "--rate=-6%", "--text", text, "--write-media", raw_path],
                        check=True,
                        capture_output=True,
                        timeout=25,
                    )
                    if os.path.exists(raw_path) and os.path.getsize(raw_path) > 400:
                        last_err = None
                        break
                except Exception as exc:
                    last_err = exc
            if last_err is not None:
                # Fallback to macOS say if neural edge-tts transient failure
                os.unlink(raw_path)
                with tempfile.NamedTemporaryFile(suffix=".aiff", delete=False) as tf2:
                    raw_path = tf2.name
                subprocess.run(
                    ["say", "-v", VOICE, "-r", str(RATE), "-o", raw_path, text],
                    check=True,
                    capture_output=True,
                )
        else:
            subprocess.run(
                ["say", "-v", VOICE, "-r", str(RATE), "-o", raw_path, text],
                check=True,
                capture_output=True,
            )
        subprocess.run(
            [
                "ffmpeg", "-y", "-i", raw_path,
                "-ac", "1", "-ar", "24000", "-b:a", "48k",
                "-af", "silenceremove=start_periods=1:start_silence=0.04:start_threshold=-42dB,areverse,silenceremove=start_periods=1:start_silence=0.04:start_threshold=-42dB,areverse",
                str(out_mp3),
            ],
            check=True,
            capture_output=True,
        )
        return key, True
    finally:
        if os.path.exists(raw_path):
            os.unlink(raw_path)


def build_og_image():
    W, H = 1200, 630
    img = Image.new("RGB", (W, H), "#0e0f12")
    draw = ImageDraw.Draw(img)

    def font(size, bold=False):
        paths = [
            "/System/Library/Fonts/HelveticaNeue.ttc",
            "/System/Library/Fonts/Menlo.ttc",
            "/System/Library/Fonts/Supplemental/Arial Bold.ttf",
        ]
        for p in paths:
            if os.path.exists(p):
                try:
                    return ImageFont.truetype(p, size=size, index=1 if (bold and p.endswith(".ttc")) else 0)
                except Exception:
                    try:
                        return ImageFont.truetype(p, size=size)
                    except Exception:
                        pass
        return ImageFont.load_default()

    # Subtle studio grid border
    draw.rounded_rectangle([28, 28, W - 28, H - 28], radius=24, fill="#13151b", outline="#262a35", width=2)
    # Top pill
    pill_text = "SAY-IT DUEL ARENA  ·  120 TRAP WORDS  ·  5 MODES"
    pill_font = font(20, True)
    pill_w = int(draw.textlength(pill_text, font=pill_font))
    draw.rounded_rectangle([72, 68, 72 + pill_w + 48, 114], radius=23, fill="#1f232e", outline="#c6ff4d", width=2)
    draw.text((96, 79), pill_text, fill="#c6ff4d", font=pill_font)

    # Headline
    draw.text((72, 146), "Say It Right! Arena", fill="#f7f4ec", font=font(72, True))
    draw.text((72, 236), "Boss Battle · Sudden Death · 60s Blitz · Holy Wars · 1v1 Ghost Duel", fill="#a2a9b8", font=font(28, False))

    # Mini visual duel preview card
    draw.rounded_rectangle([72, 316, 1128, 494], radius=18, fill="#181b23", outline="#2e3342", width=2)
    draw.text((108, 344), "arXiv", fill="#f7f4ec", font=font(54, True))
    draw.text((108, 418), "Which one is REAL?", fill="#8e96a6", font=font(24, False))

    # Sound A & B pills
    draw.rounded_rectangle([460, 348, 760, 462], radius=14, fill="#23191a", outline="#ff4d3d", width=2)
    draw.text((494, 370), "SOUND A", fill="#ff4d3d", font=font(20, True))
    draw.text((494, 404), '"ar-ksiv"  (TRAP)', fill="#f7f4ec", font=font(26, True))

    draw.rounded_rectangle([790, 348, 1090, 462], radius=14, fill="#192316", outline="#c6ff4d", width=2)
    draw.text((824, 370), "SOUND B", fill="#c6ff4d", font=font(20, True))
    draw.text((824, 404), '"AR-kive"  (REAL)', fill="#f7f4ec", font=font(26, True))

    # Footer
    draw.text((72, 540), "pronounce.renlab.ai/duel   ·   120 Curated Traps  ·  Live Ghost 1v1  ·  Boss Battles", fill="#7d8596", font=font(24, False))

    out = REPO / "docs" / "og-duel.png"
    img.save(out, optimize=True)
    print(f"Wrote {out} ({out.stat().st_size} bytes)")


def main():
    all_entries = DECK_ENTRIES + EXTRA_ENTRIES
    assert len(all_entries) == 120, f"Expected 120 entries, got {len(all_entries)}"
    slugs = [e["slug"] for e in all_entries]
    assert len(slugs) == len(set(slugs)), "Duplicate slugs in all_entries"

    manifest = load_manifest()
    tasks = []
    import re as _re
    for e in all_entries:
        # ALL-CAPS guard: edge-tts spells 2+ consecutive uppercase letters as acronyms
        for _k in ("real_tts", "trap_tts"):
            assert not _re.search(r"[A-Z]{2,}", e[_k]), f"ALL-CAPS in {e['slug']} {_k}: {e[_k]}"
        v = voice_for_slug(e["slug"])
        tasks.append((f"{e['slug']}-real", e["real_tts"], v))
        tasks.append((f"{e['slug']}-trap", e["trap_tts"], v))

    rendered = 0
    with concurrent.futures.ThreadPoolExecutor(max_workers=10) as pool:
        futs = [pool.submit(render_clip, k, t, v, manifest) for k, t, v in tasks]
        for fut in concurrent.futures.as_completed(futs):
            k, did = fut.result()
            if did:
                rendered += 1

    # Update manifest cleanly after all renders succeed
    for k, t, v in tasks:
        manifest[k] = stamp_of(t, v)
    MANIFEST_PATH.write_text(json.dumps(manifest, indent=2, sort_keys=True) + "\n", encoding="utf-8")

    # Emit clean JSON & JS bundle
    public_entries = []
    for e in all_entries:
        row = {
            "slug": e["slug"],
            "deck": e["deck"],
            "word": e["word"],
            "ipa": e["ipa"],
            "realAudio": f"audio/{e['slug']}-real.mp3",
            "trapAudio": f"audio/{e['slug']}-trap.mp3",
            "realEn": e["real_en"],
            "trapEn": e["trap_en"],
            "realZh": e["real_zh"],
            "trapZh": e["trap_zh"],
            "receiptEn": e["receipt_en"],
            "receiptZh": e["receipt_zh"],
            "badgeEn": e["badge_en"],
            "badgeZh": e["badge_zh"],
            "sourceUrl": e["source_url"],
            "speakAccept": e["speak_accept"],
        }
        if "camp_split" in e:
            row["campSplit"] = e["camp_split"]
        public_entries.append(row)

    json_path = DUEL_DIR / "deck.json"
    json_path.write_text(json.dumps(public_entries, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")

    js_path = DUEL_DIR / "deck-data.js"
    js_path.write_text("window.DUEL_DECK = " + json.dumps(public_entries, ensure_ascii=False) + ";\n", encoding="utf-8")

    build_og_image()

    total_bytes = sum((AUDIO_DIR / f"{k}.mp3").stat().st_size for k, _, _ in tasks)
    print(f"Done: {len(all_entries)} words, {len(tasks)} MP3s ({rendered} newly rendered, {total_bytes // 1024} KB total)")


if __name__ == "__main__":
    main()
