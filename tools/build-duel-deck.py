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
    # ==================== DECK 1: DAILY / WORKPLACE TRAPS (20) ====================
    {
        "slug": "cache",
        "deck": "daily",
        "word": "Cache",
        "ipa": "/kæʃ/",
        "real_tts": "cash.",
        "trap_tts": "kah shay.",
        "real_en": '"cash" (1 syllable)',
        "trap_en": '"ka-SHAY" (that\'s cachet)',
        "real_zh": "cash（像现金）",
        "trap_zh": "卡谢 / 凯奇",
        "receipt_en": "Identical to 'cash'. Saying 'ka-shay' is actually a different French word: cachet.",
        "receipt_zh": "和现金 cash 完全同音；念成「卡谢」其实是另一个法语词 cachet。",
        "badge_en": "Cambridge US",
        "badge_zh": "剑桥美音",
        "source_url": "/word/cache",
        "speak_accept": ["cash", "cache"],
    },
    {
        "slug": "queue",
        "deck": "daily",
        "word": "Queue",
        "ipa": "/kjuː/",
        "real_tts": "cue.",
        "trap_tts": "kwee wee.",
        "real_en": '"Q" (like the letter Q)',
        "trap_en": '"kwee-wee" / "kway"',
        "real_zh": "直接读字母 Q",
        "trap_zh": "奎威 / 昆",
        "receipt_en": "The last four letters (u-e-u-e) are just waiting silently in line behind Q.",
        "receipt_zh": "后面四个字母 u-e-u-e 都在安静排队，只发一个 Q 的音。",
        "badge_en": "Cambridge US",
        "badge_zh": "剑桥美音",
        "source_url": "/word/queue",
        "speak_accept": ["queue", "cue", "q", "kew"],
    },
    {
        "slug": "suite",
        "deck": "daily",
        "word": "Suite",
        "ipa": "/swiːt/",
        "real_tts": "sweet.",
        "trap_tts": "soot.",
        "real_en": '"sweet" (like candy)',
        "trap_en": '"suit" (like a jacket)',
        "real_zh": "sweet（像甜的）",
        "trap_zh": "suit（像西装）",
        "receipt_en": "Test suite, hotel suite, Office suite — all sound identical to 'sweet', never 'suit'.",
        "receipt_zh": "不管是酒店套房还是测试套件 test suite，全念 sweet，绝不是西装 suit。",
        "badge_en": "Cambridge US",
        "badge_zh": "剑桥美音",
        "source_url": "/word/suite",
        "speak_accept": ["sweet", "suite"],
    },
    {
        "slug": "archive",
        "deck": "daily",
        "word": "Archive",
        "ipa": "/ˈɑːrkaɪv/",
        "real_tts": "AR kive.",
        "trap_tts": "ar CHEEV.",
        "real_en": '"AR-kive" (hard K)',
        "trap_en": '"ar-CHEEV" (soft ch)',
        "real_zh": "AR-kive（发 K 音）",
        "trap_zh": "阿奇夫（发 ch 音）",
        "receipt_en": "From Greek arkheion — 'ch' is a hard /k/, and it rhymes with 'drive', not 'achieve'.",
        "receipt_zh": "源自希腊语，ch 发硬音 /k/，结尾像 drive，不要和 achieve 搞混。",
        "badge_en": "Cambridge US",
        "badge_zh": "剑桥美音",
        "source_url": "/word/archive",
        "speak_accept": ["archive", "ar kive", "arkive"],
    },
    {
        "slug": "adobe",
        "deck": "daily",
        "word": "Adobe",
        "ipa": "/əˈdoʊbi/",
        "real_tts": "uh DOH bee.",
        "trap_tts": "uh DOHB.",
        "real_en": '"uh-DOH-bee" (3 syllables)',
        "trap_en": '"uh-DOBE" (silent e)',
        "real_zh": "uh-DOH-bee（奥多比，3音节）",
        "trap_zh": "阿多布（吞掉尾音 e）",
        "receipt_en": "Named after Adobe Creek in California — the final 'e' is always pronounced 'bee'.",
        "receipt_zh": "取自加州一条溪流名，末尾的 e 必须发音，三音节 uh-DOH-bee。",
        "badge_en": "Official",
        "badge_zh": "官方读音",
        "source_url": "/word/adobe",
        "speak_accept": ["adobe", "a dobe", "uh doh bee"],
    },
    {
        "slug": "niche",
        "deck": "daily",
        "word": "Niche",
        "ipa": "/niːʃ/",
        "real_tts": "neesh.",
        "trap_tts": "nee chay.",
        "real_en": '"neesh" (rhymes with quiche)',
        "trap_en": '"nee-chay" (like Nietzsche)',
        "real_zh": "neesh（1个音节）",
        "trap_zh": "尼采 / 尼奇",
        "receipt_en": "French loanword: one syllable 'neesh' (US also accepts 'nitch', never 'nee-chay').",
        "receipt_zh": "法语借词，单音节 neesh（美音也有人念 nitch），千万别念成哲学家尼采。",
        "badge_en": "Cambridge US",
        "badge_zh": "剑桥美音",
        "source_url": "/word/niche",
        "speak_accept": ["niche", "neesh", "nitch"],
    },
    {
        "slug": "recipe",
        "deck": "daily",
        "word": "Recipe",
        "ipa": "/ˈrɛsəpi/",
        "real_tts": "RESS uh pee.",
        "trap_tts": "ree SIPE.",
        "real_en": '"RESS-uh-pee" (3 syllables)',
        "trap_en": '"ree-SIPE" (like recite)',
        "real_zh": "RESS-uh-pee（3音节）",
        "trap_zh": "瑞赛普（2音节）",
        "receipt_en": "Latin imperative 'take!' — three syllables, final 'e' is spoken, unlike 'receipt'.",
        "receipt_zh": "源自拉丁语，结尾 e 必须发音，三音节 RESS-uh-pee，别和 receipt 搞混。",
        "badge_en": "Cambridge US",
        "badge_zh": "剑桥美音",
        "source_url": "/word/recipe",
        "speak_accept": ["recipe", "ress uh pee"],
    },
    {
        "slug": "debris",
        "deck": "daily",
        "word": "Debris",
        "ipa": "/dəˈbriː/",
        "real_tts": "duh BREE.",
        "trap_tts": "DEB riss.",
        "real_en": '"duh-BREE" (silent s)',
        "trap_en": '"DEB-riss" (voiced s)',
        "real_zh": "duh-BREE（s 不发音）",
        "trap_zh": "德布里斯（把 s 念出来了）",
        "receipt_en": "French origin: the final 's' is completely silent and stress falls on the second syllable.",
        "receipt_zh": "法语词，词尾的 s 完全静音，重音在第二音节 duh-BREE。",
        "badge_en": "Cambridge US",
        "badge_zh": "剑桥美音",
        "source_url": "/word/debris",
        "speak_accept": ["debris", "duh bree", "the brie"],
    },
    {
        "slug": "genre",
        "deck": "daily",
        "word": "Genre",
        "ipa": "/ˈʒɑːnrə/",
        "real_tts": "ZHAHN ruh.",
        "trap_tts": "JEN ruh.",
        "real_en": '"ZHAHN-ruh" (soft zh)',
        "trap_en": '"JEN-ruh" (hard j)',
        "real_zh": "ZHAHN-ruh（像法语柔音）",
        "trap_zh": "珍若 / 根若",
        "receipt_en": "Opens with the /ʒ/ sound from 'treasure' or 'measure', not the J of 'general'.",
        "receipt_zh": "开头不是 general 的 J，而是 pleasure 里中间那个柔和的 /ʒ/ 音。",
        "badge_en": "Cambridge US",
        "badge_zh": "剑桥美音",
        "source_url": "/word/genre",
        "speak_accept": ["genre", "john ruh", "zhan ruh"],
    },
    {
        "slug": "meme",
        "deck": "daily",
        "word": "Meme",
        "ipa": "/miːm/",
        "real_tts": "meem.",
        "trap_tts": "meh may.",
        "real_en": '"meem" (rhymes with cream)',
        "trap_en": '"meh-may" (2 syllables)',
        "real_zh": "meem（和 team 押韵）",
        "trap_zh": "么么 / 梅梅",
        "receipt_en": "Coined by Richard Dawkins in 1976 to rhyme with 'gene' and 'cream'.",
        "receipt_zh": "道金斯 1976 年仿照 gene 造的词，单音节 meem，不是「么么」。",
        "badge_en": "Creator · Dawkins",
        "badge_zh": "造词者实锤",
        "source_url": "/word/meme",
        "speak_accept": ["meme", "meem", "mean"],
    },
    {
        "slug": "gif",
        "deck": "daily",
        "word": "GIF",
        "ipa": "/dʒɪf/",
        "real_tts": "jif.",
        "trap_tts": "G I F.",
        "real_en": '"jif" (creator says soft G)',
        "trap_en": '"G-I-F" (spelled out)',
        "real_zh": "jif（发明人认证软 G）",
        "trap_zh": "拆开念 G-I-F",
        "receipt_en": "Creator Steve Wilhite told the NYT in 2013: \"It is a soft 'G,' pronounced 'jif.' End of story.\"",
        "receipt_zh": "发明人 Steve Wilhite 2013 年在纽约时报盖章：发软音 jif（虽然网友常和硬 G 打架，但绝不拆字母）。",
        "badge_en": "Creator · Wilhite",
        "badge_zh": "发明人实锤",
        "source_url": "/word/gif",
        "speak_accept": ["gif", "jif", "jeff"],
    },
    {
        "slug": "chaos",
        "deck": "daily",
        "word": "Chaos",
        "ipa": "/ˈkeɪɑːs/",
        "real_tts": "KAY oss.",
        "trap_tts": "CHOW ss.",
        "real_en": '"KAY-oss" (hard K)',
        "trap_en": '"CHOW-ss" (soft ch)',
        "real_zh": "KAY-oss（发 K 音）",
        "trap_zh": "吵死 / 乔斯",
        "receipt_en": "Greek root again: 'ch' is /k/, followed by 'ay-oss' — think Chaos Engineering.",
        "receipt_zh": "希腊词根 ch 发 /k/，混沌工程 Chaos Engineering 念 KAY-oss。",
        "badge_en": "Cambridge US",
        "badge_zh": "剑桥美音",
        "source_url": "/word/chaos",
        "speak_accept": ["chaos", "kay oss"],
    },
    {
        "slug": "colonel",
        "deck": "daily",
        "word": "Colonel",
        "ipa": "/ˈkɜːrnəl/",
        "real_tts": "KUR nul.",
        "trap_tts": "kuh LOH nul.",
        "real_en": '"kernel" (there\'s a hidden R!)',
        "trap_en": '"ko-LO-nel" (as spelled)',
        "real_zh": "和 Linux kernel 完全同音！",
        "trap_zh": "科洛内尔（照拼写念）",
        "receipt_en": "Pronounced identically to OS 'kernel' — an 18th-century French/Italian spelling collision.",
        "receipt_zh": "英语史上最离谱拼写：拼成 colonel，但读音和内核 kernel 100% 一模一样。",
        "badge_en": "Cambridge US",
        "badge_zh": "剑桥美音",
        "source_url": "/word/kernel",
        "speak_accept": ["colonel", "kernel", "cur null"],
    },
    {
        "slug": "choir",
        "deck": "daily",
        "word": "Choir",
        "ipa": "/ˈkwaɪər/",
        "real_tts": "kwire.",
        "trap_tts": "choy er.",
        "real_en": '"kwire" (rhymes with wire)',
        "trap_en": '"choy-er" (like choice)',
        "real_zh": "kwire（和 wire 押韵）",
        "trap_zh": "乔伊尔",
        "receipt_en": "Sounds exactly like 'quire' / rhymes with 'wire' and 'fire' — zero 'ch' sound.",
        "receipt_zh": "读起来完全像 kwire，和 wire / fire 押韵，根本没有 ch 的音。",
        "badge_en": "Cambridge US",
        "badge_zh": "剑桥美音",
        "source_url": "/browse",
        "speak_accept": ["choir", "quire", "wire"],
    },
    {
        "slug": "resume",
        "deck": "daily",
        "word": "Résumé",
        "ipa": "/ˈrɛzəmeɪ/",
        "real_tts": "REZ oo may.",
        "trap_tts": "ree ZOOM.",
        "real_en": '"REZ-oo-may" (CV / job doc)',
        "trap_en": '"re-ZOOM" (that\'s the verb)',
        "real_zh": "REZ-oo-may（简历）",
        "trap_zh": "re-ZOOM（那是动词“继续”）",
        "receipt_en": "As a noun (your CV), it's 3 syllables: REZ-oo-may. 'Re-ZOOM' means to continue playing.",
        "receipt_zh": "面试聊简历必须念三音节 REZ-oo-may；念成 re-ZOOM 是“继续播放”的意思。",
        "badge_en": "Cambridge US",
        "badge_zh": "剑桥美音",
        "source_url": "/browse",
        "speak_accept": ["resume", "res oo may", "rez oo may"],
    },
    {
        "slug": "hyperbole",
        "deck": "daily",
        "word": "Hyperbole",
        "ipa": "/haɪˈpɜːrbəli/",
        "real_tts": "high PER buh lee.",
        "trap_tts": "HIGH per bowl.",
        "real_en": '"high-PER-buh-lee" (4 syllables)',
        "trap_en": '"HIGH-per-bowl" (like Super Bowl)',
        "real_zh": "high-PER-buh-lee（4音节）",
        "trap_zh": "超级碗式念法 HIGH-per-bowl",
        "receipt_en": "Not a bigger Super Bowl! Four syllables with stress on PER, ending in '-lee'.",
        "receipt_zh": "不是加强版超级碗！四音节，重音在 PER，结尾发 lee。",
        "badge_en": "Cambridge US",
        "badge_zh": "剑桥美音",
        "source_url": "/browse",
        "speak_accept": ["hyperbole", "high per buh lee"],
    },
    {
        "slug": "epitome",
        "deck": "daily",
        "word": "Epitome",
        "ipa": "/ɪˈpɪtəmi/",
        "real_tts": "ih PIT uh mee.",
        "trap_tts": "EPP ih tome.",
        "real_en": '"ih-PIT-uh-mee" (4 syllables)',
        "trap_en": '"EP-ih-tome" (like chrome)',
        "real_zh": "ih-PIT-uh-mee（4音节）",
        "trap_zh": "艾皮托姆（3音节）",
        "receipt_en": "Brian Regan's classic standup trap: four syllables, stress on PIT, ends in 'mee'.",
        "receipt_zh": "脱口秀经典翻车词：四音节 ih-PIT-uh-mee，结尾不是 tome。",
        "badge_en": "Cambridge US",
        "badge_zh": "剑桥美音",
        "source_url": "/browse",
        "speak_accept": ["epitome", "eh pit uh mee"],
    },
    {
        "slug": "subtle",
        "deck": "daily",
        "word": "Subtle",
        "ipa": "/ˈsʌtəl/",
        "real_tts": "SUT ul.",
        "trap_tts": "SUB tul.",
        "real_en": '"SUT-ul" (silent B)',
        "trap_en": '"SUB-tle" (voiced B)',
        "real_zh": "SUT-ul（字母 B 静音）",
        "trap_zh": "萨布托（把 B 念出来了）",
        "receipt_en": "The 'b' in subtle is completely silent — just like 'debt' and 'doubt'.",
        "receipt_zh": "开会说“有个 subtle bug”，字母 b 彻底静音，和 debt / doubt 一样。",
        "badge_en": "Cambridge US",
        "badge_zh": "剑桥美音",
        "source_url": "/browse",
        "speak_accept": ["subtle", "suttle", "settle"],
    },
    {
        "slug": "gauge",
        "deck": "daily",
        "word": "Gauge",
        "ipa": "/ɡeɪdʒ/",
        "real_tts": "gayj.",
        "trap_tts": "gowj.",
        "real_en": '"gayj" (rhymes with page)',
        "trap_en": '"gowj" (that\'s gouge)',
        "real_zh": "gayj（和 page 押韵）",
        "trap_zh": "高奇 / 狗奇",
        "receipt_en": "Prometheus gauge metrics rhyme with 'page' and 'stage' — never 'gouge'.",
        "receipt_zh": "监控里的 gauge 指标和 page / stage 押韵，不是 gouge。",
        "badge_en": "Cambridge US",
        "badge_zh": "剑桥美音",
        "source_url": "/browse",
        "speak_accept": ["gauge", "gage", "cage"],
    },
    {
        "slug": "excel",
        "deck": "daily",
        "word": "Excel",
        "ipa": "/ɪkˈsɛl/",
        "real_tts": "ik SELL.",
        "trap_tts": "EX sell.",
        "real_en": '"ik-SELL" (stress 2nd syllable)',
        "trap_en": '"EX-cell" (stress 1st syllable)',
        "real_zh": "ik-SELL（重音在第二音节）",
        "trap_zh": "艾克赛欧（重音放错了）",
        "receipt_en": "Stress sits squarely on SELL (ik-SELL), identical to the verb 'to excel'.",
        "receipt_zh": "不是重音在前的 EX-cell，而是和动词一样，重音落在后面 ik-SELL。",
        "badge_en": "Cambridge US",
        "badge_zh": "剑桥美音",
        "source_url": "/word/excel",
        "speak_accept": ["excel", "ik sell", "excell"],
    },

    # ==================== DECK 2: AI & TECH FRONTIER (20) ====================
    {
        "slug": "arxiv",
        "deck": "ai",
        "word": "arXiv",
        "ipa": "/ˈɑːrkaɪv/",
        "real_tts": "AR kive.",
        "trap_tts": "ar ksiv.",
        "real_en": '"AR-kive" (like archive)',
        "trap_en": '"ar-ksiv" (reading X as ks)',
        "real_zh": "AR-kive（直接念 archive！）",
        "trap_zh": "阿克西夫（把 X 念成 ks）",
        "receipt_en": "Founder Paul Ginsparg: the X is the Greek letter Chi (χ), so it's pronounced just like 'archive'.",
        "receipt_zh": "创始人 Paul Ginsparg 亲口实锤：中间的 X 是希腊字母 χ，整个词就是 archive！",
        "badge_en": "Creator · Ginsparg",
        "badge_zh": "创始人原声实锤",
        "source_url": "/word/arxiv",
        "speak_accept": ["archive", "arxiv", "ar kive"],
    },
    {
        "slug": "claude",
        "deck": "ai",
        "word": "Claude",
        "ipa": "/klɔːd/",
        "real_tts": "clawd.",
        "trap_tts": "cloud.",
        "real_en": '"clawd" (rhymes with applaud)',
        "trap_en": '"cloud" (like iCloud)',
        "real_zh": "clawd（像“克劳德”，嘴张开）",
        "trap_zh": "cloud（念成“云”了！）",
        "receipt_en": "Named after Claude Shannon — rhymes with 'broad' and 'applaud', never 'cloud'.",
        "receipt_zh": "致敬信息论之父克劳德·香农，发 /ɔː/ 音，每天都在用可千万别念成“云 cloud”！",
        "badge_en": "Official · Anthropic",
        "badge_zh": "官方读音",
        "source_url": "/word/claude",
        "speak_accept": ["claude", "clawed", "claud"],
    },
    {
        "slug": "gemini",
        "deck": "ai",
        "word": "Gemini",
        "ipa": "/ˈdʒɛmɪnaɪ/",
        "real_tts": "JEM in eye.",
        "trap_tts": "jeh MEE nee.",
        "real_en": '"JEM-in-eye" (ends in eye)',
        "trap_en": '"jeh-MEE-nee" (ends in knee)',
        "real_zh": "JEM-in-eye（结尾是 eye）",
        "trap_zh": "杰米尼（结尾念成 nee）",
        "receipt_en": "US English & Google's launch videos end with 'eye' (/naɪ/), stressed on JEM.",
        "receipt_zh": "美音和 Google 官方发布会全念 JEM-in-eye，结尾发 /naɪ/ 不是 nee。",
        "badge_en": "Creator · Google",
        "badge_zh": "官方发布会实锤",
        "source_url": "/word/gemini",
        "speak_accept": ["gemini", "jem in eye"],
    },
    {
        "slug": "nvidia",
        "deck": "ai",
        "word": "Nvidia",
        "ipa": "/ɛnˈvɪdiə/",
        "real_tts": "en VID ee uh.",
        "trap_tts": "nuh VEE dee uh.",
        "real_en": '"en-VID-ee-uh" (short i)',
        "trap_en": '"nuh-VEE-dee-uh" (long ee)',
        "real_zh": "en-VID-ee-uh（像 video）",
        "trap_zh": "恩维迪亚（长音 VEE）",
        "receipt_en": "From Latin invidia (envy) + video — short /ɪ/ in VID, like 'video'.",
        "receipt_zh": "取自拉丁语 invidia（嫉妒）+ video，中间是短音 VID，不是长音 VEE。",
        "badge_en": "Wikipedia Lead",
        "badge_zh": "官方/维基词条",
        "source_url": "/word/nvidia",
        "speak_accept": ["nvidia", "in vidia", "en vidia"],
    },
    {
        "slug": "llama",
        "deck": "ai",
        "word": "Llama",
        "ipa": "/ˈlɑːmə/",
        "real_tts": "LAH muh.",
        "trap_tts": "YAH muh.",
        "real_en": '"LAH-muh" (English L)',
        "trap_en": '"LAY-muh" / "luh-LAH-muh"',
        "real_zh": "LAH-muh（拉玛）",
        "trap_zh": "莱玛 / 亚玛",
        "receipt_en": "In English & Meta talks, it's plain LAH-muh — just like the fluffy Andean animal.",
        "receipt_zh": "Meta 官方和英文圈都直接按羊驼 llama 念 LAH-muh，不发西班牙语 Y 音。",
        "badge_en": "Meta Official",
        "badge_zh": "Meta 官方",
        "source_url": "/word/llama",
        "speak_accept": ["llama", "lama", "lah ma"],
    },
    {
        "slug": "anthropic",
        "deck": "ai",
        "word": "Anthropic",
        "ipa": "/ænˈθrɒpɪk/",
        "real_tts": "an THROP ik.",
        "trap_tts": "AN thruh pik.",
        "real_en": '"an-THROP-ik" (stress THROP)',
        "trap_en": '"AN-thro-pik" (stress 1st)',
        "real_zh": "an-THROP-ik（重音在中间 THROP）",
        "trap_zh": "安斯洛匹克（重音放在开头）",
        "receipt_en": "Like 'philanthropic' — stress lands hard on the second syllable THROP.",
        "receipt_zh": "和 philanthropic 一样，重音死死咬在第二音节 THROP 上。",
        "badge_en": "Cambridge US",
        "badge_zh": "剑桥美音",
        "source_url": "/word/anthropic",
        "speak_accept": ["anthropic", "an thropic"],
    },
    {
        "slug": "pydantic",
        "deck": "ai",
        "word": "Pydantic",
        "ipa": "/paɪˈdæntɪk/",
        "real_tts": "pie DAN tik.",
        "trap_tts": "pih DAN tik.",
        "real_en": '"pie-DAN-tik" (Py + pedantic)',
        "trap_en": '"pih-DAN-tik" (plain pedantic)',
        "real_zh": "pie-DAN-tik（Python 的 Py + pedantic）",
        "trap_zh": "皮丹蒂克（发短音 pih）",
        "receipt_en": "Portmanteau of Python ('pie') + pedantic — stress on DAN, starts with 'pie'.",
        "receipt_zh": "Python（pie）+ pedantic 的组合词，开头必须发 pie。",
        "badge_en": "Creator · Colvin",
        "badge_zh": "作者读法",
        "source_url": "/word/pydantic",
        "speak_accept": ["pydantic", "pie dantic", "pedantic"],
    },
    {
        "slug": "paseo",
        "deck": "ai",
        "word": "Paseo",
        "ipa": "/pəˈseɪoʊ/",
        "real_tts": "puh SAY oh.",
        "trap_tts": "PAH see oh.",
        "real_en": '"puh-SAY-oh" (stress SAY)',
        "trap_en": '"PAH-see-oh" (like patio)',
        "real_zh": "puh-SAY-oh（重音就是 SAY！）",
        "trap_zh": "帕西欧（PAH-see-oh）",
        "receipt_en": "Creator Mohamed Boudra says 'puh-SAY-oh' in his demo — Spanish for an evening stroll.",
        "receipt_zh": "作者 Mohamed Boudra 演示视频原声实锤：重音在中间的 SAY，西班牙语“傍晚散步”。",
        "badge_en": "Creator Video",
        "badge_zh": "作者原声实锤",
        "source_url": "/word/paseo",
        "speak_accept": ["paseo", "puh say oh", "perseo"],
    },
    {
        "slug": "gnm",
        "deck": "ai",
        "word": "GNM",
        "ipa": "/ˈdʒiːnoʊm/",
        "real_tts": "JEE nome.",
        "trap_tts": "G N M.",
        "real_en": '"genome" (JEE-nome)',
        "trap_en": '"G-N-M" (3 letters)',
        "real_zh": "像 genome（基因组 JEE-nome）",
        "trap_zh": "按字母拆开念 G-N-M",
        "receipt_en": "Google's 3D human model README explicitly states: \"GNM - pronounced as genome (/ˈdʒiː.noʊm/).\"",
        "receipt_zh": "Google 开源 3D 人体模型 README 白纸黑字写明：读作 genome（基因组）！",
        "badge_en": "Creator · Google",
        "badge_zh": "官方 README 实锤",
        "source_url": "/word/gnm",
        "speak_accept": ["genome", "gnm", "jee nome"],
    },
    {
        "slug": "keras",
        "deck": "ai",
        "word": "Keras",
        "ipa": "/ˈkɛrəs/",
        "real_tts": "KAIR us.",
        "trap_tts": "kuh RASS.",
        "real_en": '"KAIR-us" (stress 1st)',
        "trap_en": '"kuh-RASS" (stress 2nd)',
        "real_zh": "KAIR-us（重音在前）",
        "trap_zh": "克拉斯（重音放后面了）",
        "receipt_en": "Creator François Chollet pronounces it 'KAIR-us' (Greek for horn) — not 'kuh-RASS'.",
        "receipt_zh": "作者 François Chollet 亲口念 KAIR-us（希腊语“角”），不是 kuh-RASS。",
        "badge_en": "Creator Video",
        "badge_zh": "作者视频实锤",
        "source_url": "/word/keras",
        "speak_accept": ["keras", "care us", "karis", "keris"],
    },
    {
        "slug": "nccl",
        "deck": "ai",
        "word": "NCCL",
        "ipa": "/ˈnɪkəl/",
        "real_tts": "nickel.",
        "trap_tts": "N C C L.",
        "real_en": '"nickel" (like the coin)',
        "trap_en": '"N-C-C-L" (4 letters)',
        "real_zh": "nickel（像金属镍 / 五分硬币）",
        "trap_zh": "四个字母死念 N-C-C-L",
        "receipt_en": "NVIDIA's own NCCL lead Sylvain Jeaugey calls it 'nickel' in every GPU comms talk.",
        "receipt_zh": "英伟达 NCCL 负责人公开演讲亲口就叫它 nickel，大模型 infra 面试必考暗语！",
        "badge_en": "Creator · NVIDIA",
        "badge_zh": "NVIDIA 负责人实锤",
        "source_url": "/word/nccl",
        "speak_accept": ["nickel", "nicole", "nccl"],
    },
    {
        "slug": "mujoco",
        "deck": "ai",
        "word": "MuJoCo",
        "ipa": "/ˈmjuːdʒoʊkoʊ/",
        "real_tts": "MYOO joe koh.",
        "trap_tts": "MOO hoh koh.",
        "real_en": '"MYOO-joe-koh" (Mu = μ)',
        "trap_en": '"MOO-ho-ko" (Spanish J)',
        "real_zh": "MYOO-joe-koh（Mu 念 μ）",
        "trap_zh": "木厚口 / 穆乔科",
        "receipt_en": "Creator Emo Todorov says 'MYOO-joe-koh' (Multi-Joint dynamics with Contact).",
        "receipt_zh": "DeepMind 物理引擎作者 Emo Todorov 亲口念 MYOO-joe-koh，开头是希腊字母 μ。",
        "badge_en": "Creator Video",
        "badge_zh": "作者视频实锤",
        "source_url": "/word/mujoco",
        "speak_accept": ["mujoco", "mew jo co", "myoo jo ko"],
    },
    {
        "slug": "mistral",
        "deck": "ai",
        "word": "Mistral",
        "ipa": "/ˈmɪstrəl/",
        "real_tts": "MISS trul.",
        "trap_tts": "MY stral.",
        "real_en": '"MISS-trul" (short i)',
        "trap_en": '"MY-stral" (long i)',
        "real_zh": "MISS-trul（短音 miss）",
        "trap_zh": "迈斯特罗（长音 MY）",
        "receipt_en": "Named after the cold wind in southern France — short i ('MISS-trul', French: mee-STRAL).",
        "receipt_zh": "法国南部著名的西北风，英文读短音 MISS-trul（法语 mee-STRAL），不是 MY。",
        "badge_en": "Cambridge US",
        "badge_zh": "剑桥美音",
        "source_url": "/word/mistral",
        "speak_accept": ["mistral", "miss trul"],
    },
    {
        "slug": "groq",
        "deck": "ai",
        "word": "Groq",
        "ipa": "/ɡrɑːk/",
        "real_tts": "grock.",
        "trap_tts": "grow queue.",
        "real_en": '"grok" (1 syllable, like rock)',
        "trap_en": '"grow-Q" (spelling the Q)',
        "real_zh": "grock（和 rock 押韵）",
        "trap_zh": "格罗Q（把末尾 Q 念出来）",
        "receipt_en": "Sounds identical to Elon's Grok — one syllable rhyming with 'rock'.",
        "receipt_zh": "虽然拼成 q，但读音和马斯克的 Grok 一模一样，单音节 grock。",
        "badge_en": "Official · Groq",
        "badge_zh": "官方读音",
        "source_url": "/word/groq",
        "speak_accept": ["grok", "groq", "grock", "rock"],
    },
    {
        "slug": "ollama",
        "deck": "ai",
        "word": "Ollama",
        "ipa": "/oʊˈlɑːmə/",
        "real_tts": "oh LAH muh.",
        "trap_tts": "AH luh muh.",
        "real_en": '"oh-LAH-muh" (O + llama)',
        "trap_en": '"AH-luh-muh" (like Alabama)',
        "real_zh": "oh-LAH-muh（O + llama）",
        "trap_zh": "阿勒玛 / 奥拉马（重音放错）",
        "receipt_en": "Simply 'oh' + 'llama' — stress sits on LAH.",
        "receipt_zh": "就是 oh 加上羊驼 llama，重音在中间 LAH。",
        "badge_en": "Community",
        "badge_zh": "社区共识",
        "source_url": "/word/ollama",
        "speak_accept": ["ollama", "oh llama", "o llama"],
    },
    {
        "slug": "qwen",
        "deck": "ai",
        "word": "Qwen",
        "ipa": "/kwɛn/",
        "real_tts": "kwen.",
        "trap_tts": "Q when.",
        "real_en": '"kwen" (1 syllable, like Gwen)',
        "trap_en": '"Q-wen" (2 syllables)',
        "real_zh": "kwen（单音节，像“困/昆”）",
        "trap_zh": "拆成两截念 Q-wen",
        "receipt_en": "Short for Tongyi Qianwen — pronounced as a single syllable 'kwen', rhyming with 'when'.",
        "receipt_zh": "通义千问的英文简称，欧美 AI 圈和官方都读单音节 kwen（类似 Gwen）。",
        "badge_en": "Official · Alibaba",
        "badge_zh": "官方读法",
        "source_url": "/word/qwen",
        "speak_accept": ["qwen", "kwen", "gwen", "quinn", "when"],
    },
    {
        "slug": "ty",
        "deck": "ai",
        "word": "ty (Astral)",
        "ipa": "/ˌtiː ˈwaɪ/",
        "real_tts": "T Y.",
        "trap_tts": "tie.",
        "real_en": '"tee-why" (two letters)',
        "trap_en": '"tie" (like necktie)',
        "real_zh": "T-Y（拆开念两个字母）",
        "trap_zh": "tie（念成领带了）",
        "receipt_en": "Astral's Python type checker README FAQ explicitly says: pronounced \"tee - why\", not \"tie\".",
        "receipt_zh": "Astral（uv/ruff 同门）的 Python 类型检查器，README FAQ 明确写着读两个字母 tee-why！",
        "badge_en": "Creator · Astral",
        "badge_zh": "官方 FAQ 实锤",
        "source_url": "/word/ty",
        "speak_accept": ["ty", "t y", "tee why"],
    },
    {
        "slug": "cuda",
        "deck": "ai",
        "word": "CUDA",
        "ipa": "/ˈkuːdə/",
        "real_tts": "KOO duh.",
        "trap_tts": "KYOO duh.",
        "real_en": '"KOO-duh" (like barracuda)',
        "trap_en": '"KYOO-duh" (like cute)',
        "real_zh": "KOO-duh（酷达）",
        "trap_zh": "Q达（KYOO-duh）",
        "receipt_en": "No 'y' glide — straight 'KOO-duh', just like the end of 'barracuda'.",
        "receipt_zh": "没有 Q 的音，直接念 KOO-duh（像酷达），不是 KYOO-duh。",
        "badge_en": "Official · NVIDIA",
        "badge_zh": "NVIDIA 官方",
        "source_url": "/word/cuda",
        "speak_accept": ["cuda", "koo duh", "coulda"],
    },
    {
        "slug": "vega",
        "deck": "ai",
        "word": "Vega",
        "ipa": "/ˈveɪɡə/",
        "real_tts": "VAY guh.",
        "trap_tts": "VEH guh.",
        "real_en": '"VAY-guh" (like Las Vegas)',
        "trap_en": '"VEH-guh" (short e)',
        "real_zh": "VAY-guh（像维加斯）",
        "trap_zh": "维格（短音 VEH）",
        "receipt_en": "Long A diphthong like 'say' — VAY-guh (alt VEE-guh for the star).",
        "receipt_zh": "发长音 VAY-guh（像 Las Vegas），不是短音 VEH。",
        "badge_en": "Creator Video",
        "badge_zh": "CTO 视频实锤",
        "source_url": "/word/vega",
        "speak_accept": ["vega", "vay guh", "vegas"],
    },
    {
        "slug": "jina",
        "deck": "ai",
        "word": "Jina AI",
        "ipa": "/ˈdʒiːnə/",
        "real_tts": "JEE nuh.",
        "trap_tts": "JYE nuh.",
        "real_en": '"JEE-nuh" (like Gina)',
        "trap_en": '"JYE-nuh" (rhymes with China)',
        "real_zh": "JEE-nuh（吉娜）",
        "trap_zh": "JYE-nuh（容易念社死！）",
        "receipt_en": "Founder Han Xiao says 'JEE-nuh' in their official webinar — never a long 'i'!",
        "receipt_zh": "创始人肖涵官方视频亲口念 JEE-nuh，千万别把 i 读成 ai 音！",
        "badge_en": "Creator Video",
        "badge_zh": "创始人原声实锤",
        "source_url": "/word/jina",
        "speak_accept": ["jina", "gina", "jee nuh"],
    },

    # ==================== DECK 3: HARDCORE DEV HELL (20) ====================
    {
        "slug": "nginx",
        "deck": "dev",
        "word": "nginx",
        "ipa": "/ˌɛndʒɪnˈɛks/",
        "real_tts": "engine X.",
        "trap_tts": "en jinks.",
        "real_en": '"engine X"',
        "trap_en": '"en-jinks"',
        "real_zh": "engine X（引擎 X）",
        "trap_zh": "恩静克斯（en-jinks）",
        "receipt_en": "NGINX's official homepage settles it right at the top: \"pronounced engine-x\".",
        "receipt_zh": "NGINX 官网首页第一句盖章：念 engine X，不是「恩静克斯」。",
        "badge_en": "Official · NGINX",
        "badge_zh": "官网白纸黑字",
        "source_url": "/word/nginx",
        "speak_accept": ["engine x", "enginex", "nginx"],
    },
    {
        "slug": "vite",
        "deck": "dev",
        "word": "Vite",
        "ipa": "/viːt/",
        "real_tts": "veet.",
        "trap_tts": "vight.",
        "real_en": '"veet" (French for fast)',
        "trap_en": '"vight" (like bite)',
        "real_zh": "veet（法语“快”）",
        "trap_zh": "外特 / 怀特（vight）",
        "receipt_en": "Creator Evan You (ViteConf keynote): French for 'quick', pronounced /viːt/ like 'veet'.",
        "receipt_zh": "尤雨溪在 ViteConf 亲口念 veet，取自法语“快速”，千万别念成 vight！",
        "badge_en": "Creator · Evan You",
        "badge_zh": "尤雨溪原声实锤",
        "source_url": "/word/vite",
        "speak_accept": ["vite", "veet", "beat", "feet"],
    },
    {
        "slug": "iosevka",
        "deck": "dev",
        "word": "Iosevka",
        "ipa": "/ˌjoʊˈsɛvkə/",
        "real_tts": "yo SEV kuh.",
        "trap_tts": "eye oh SEV kuh.",
        "real_en": '"yo-SEV-kuh" (starts with yo!)',
        "trap_en": '"eye-oh-SEV-kuh"',
        "real_zh": "yo-SEV-kuh（开头是 yo！）",
        "trap_zh": "爱欧塞夫卡（eye-oh）",
        "receipt_en": "Creator Belleve Invis wrote [ˌjɔˈseβ.kʰa] in the README and Issue #219 — opens with 'yo', not 'eye-oh'.",
        "receipt_zh": "2.3 万星等宽字体作者在 README、Issue #219 和知乎三次实锤：开头念 yo，不是 I-O！",
        "badge_en": "Creator · be5invis",
        "badge_zh": "作者三次实锤",
        "source_url": "/word/iosevka",
        "speak_accept": ["iosevka", "yo sevka", "josefka"],
    },
    {
        "slug": "pkl",
        "deck": "dev",
        "word": "Pkl (Apple)",
        "ipa": "/ˈpɪkəl/",
        "real_tts": "pickle.",
        "trap_tts": "P K L.",
        "real_en": '"pickle" (like the food)',
        "trap_en": '"P-K-L" (spelled out)',
        "real_zh": "pickle（酸黄瓜）",
        "trap_zh": "按字母念 P-K-L",
        "receipt_en": "Apple's Pkl config language team literally pronounces it 'pickle' in their launch blog & talks.",
        "receipt_zh": "苹果开源配置语言 Pkl 团队在发布文章和演讲里直接就读 pickle（酸黄瓜）！",
        "badge_en": "Creator · Apple",
        "badge_zh": "苹果团队实锤",
        "source_url": "/word/pkl",
        "speak_accept": ["pickle", "pkl"],
    },
    {
        "slug": "etcd",
        "deck": "dev",
        "word": "etcd",
        "ipa": "/ˌɛt siː ˈdiː/",
        "real_tts": "et C D.",
        "trap_tts": "E T C D.",
        "real_en": '"et-see-dee" (/etc + d)',
        "trap_en": '"E-T-C-D" (4 letters)',
        "real_zh": "et-C-D（/etc 目录 + daemon）",
        "trap_zh": "四个字母全拼 E-T-C-D",
        "receipt_en": "Official etcd FAQ: \"etcd is pronounced /ˈɛtsiːdiː/\" — Unix /etc directory + distributed d.",
        "receipt_zh": "官方文档 FAQ 白纸黑字：读 et-see-dee，源自 Linux 的 /etc 目录 + 守护进程 d。",
        "badge_en": "Official · etcd FAQ",
        "badge_zh": "官方 FAQ 实锤",
        "source_url": "/word/etcd",
        "speak_accept": ["et cd", "etcd", "etsy d", "at cd"],
    },
    {
        "slug": "latex",
        "deck": "dev",
        "word": "LaTeX",
        "ipa": "/ˈleɪtɛk/",
        "real_tts": "lay tek.",
        "trap_tts": "lay teks.",
        "real_en": '"LAY-tek" (hard K)',
        "trap_en": '"LAY-teks" (like rubber gloves)',
        "real_zh": "LAY-tek（结尾是 k，不是橡胶！）",
        "trap_zh": "LAY-teks（念成乳胶手套了）",
        "receipt_en": "Leslie Lamport & Donald Knuth: the X is Greek Chi (χ), so it ends in /k/, never 'teks'.",
        "receipt_zh": "高德纳和莱斯利·兰伯特双双盖章：X 是希腊字母 χ，念 LAY-tek，念成乳胶手套就社死了。",
        "badge_en": "Creator · Lamport",
        "badge_zh": "作者实锤",
        "source_url": "/word/latex",
        "speak_accept": ["lay tech", "latex", "la tech", "lay tek"],
    },
    {
        "slug": "gnu",
        "deck": "dev",
        "word": "GNU",
        "ipa": "/ɡnuː/",
        "real_tts": "guh new.",
        "trap_tts": "G N U.",
        "real_en": '"g-noo" (hard G, 1 syllable)',
        "trap_en": '"G-N-U" / silent G "new"',
        "real_zh": "guh-NEW（硬 G 发音）",
        "trap_zh": "G-N-U 或把 G 吞掉念 new",
        "receipt_en": "Richard Stallman's official GNU page: pronounce the hard G so it isn't confused with 'new'.",
        "receipt_zh": "Stallman 官方页面明确要求把 G 读出来，以免和英文“新的 new”混淆。",
        "badge_en": "Creator · Stallman",
        "badge_zh": "Stallman 实锤",
        "source_url": "/word/gnu",
        "speak_accept": ["gnu", "guh new", "canoe", "new"],
    },
    {
        "slug": "scrypt",
        "deck": "dev",
        "word": "scrypt",
        "ipa": "/ˌɛsˈkrɪpt/",
        "real_tts": "S crypt.",
        "trap_tts": "script.",
        "real_en": '"ess-crypt" (2 syllables)',
        "trap_en": '"script" (1 syllable)',
        "real_zh": "S-crypt（两音节）",
        "trap_zh": "script（直接念成脚本了）",
        "receipt_en": "Creator Colin Percival settled it on HN in 2009: \"It's pronounced ess-crypt, NOT script.\"",
        "receipt_zh": "作者 Colin Percival 在 HN 亲自辟谣：念 S-crypt，千万别念成脚本 script！",
        "badge_en": "Creator · Percival",
        "badge_zh": "作者 HN 实锤",
        "source_url": "/word/scrypt",
        "speak_accept": ["s crypt", "scrypt", "es crypt"],
    },
    {
        "slug": "guix",
        "deck": "dev",
        "word": "Guix",
        "ipa": "/ɡiːks/",
        "real_tts": "geeks.",
        "trap_tts": "gooey x.",
        "real_en": '"geeks" (like computer geek)',
        "trap_en": '"gooey-X" / "gwix"',
        "real_zh": "geeks（就是极客！）",
        "trap_zh": "古伊克斯 / 贵克斯",
        "receipt_en": "Founder Ludovic Courtès says 'geeks' — a pun combining Guile + Nix.",
        "receipt_zh": "创始人 Ludovic Courtès 原声实锤：就是极客 geeks！",
        "badge_en": "Creator Video",
        "badge_zh": "创始人原声实锤",
        "source_url": "/word/guix",
        "speak_accept": ["geeks", "guix", "geek"],
    },
    {
        "slug": "jooq",
        "deck": "dev",
        "word": "jOOQ",
        "ipa": "/dʒuːk/",
        "real_tts": "juke.",
        "trap_tts": "J O O Q.",
        "real_en": '"juke" (like jukebox)',
        "trap_en": '"J-O-O-Q" / "jock"',
        "real_zh": "juke（像点唱机 jukebox）",
        "trap_zh": "四个字母拼读 J-O-O-Q",
        "receipt_en": "Creator Lukas Eder says 'juke' on podcasts — rhymes with Duke.",
        "receipt_zh": "Java 知名库作者 Lukas Eder 播客原声实锤：单音节 juke！",
        "badge_en": "Creator Video",
        "badge_zh": "作者原声实锤",
        "source_url": "/word/jooq",
        "speak_accept": ["juke", "jooq", "duke"],
    },
    {
        "slug": "tcl",
        "deck": "dev",
        "word": "Tcl",
        "ipa": "/ˈtɪkəl/",
        "real_tts": "tickle.",
        "trap_tts": "T C L.",
        "real_en": '"tickle" (like making you laugh)',
        "trap_en": '"T-C-L" (like the TV brand)',
        "real_zh": "tickle（挠痒痒！）",
        "trap_zh": "TCL（念成家电牌子了）",
        "receipt_en": "Creator John Ousterhout calls it 'tickle' at every Tcl keynote.",
        "receipt_zh": "发明人 John Ousterhout 每次大会都念 tickle（挠痒痒），不是卖电视的 TCL！",
        "badge_en": "Creator · Ousterhout",
        "badge_zh": "发明人原声实锤",
        "source_url": "/word/tcl",
        "speak_accept": ["tickle", "tcl"],
    },
    {
        "slug": "chezmoi",
        "deck": "dev",
        "word": "chezmoi",
        "ipa": "/ʃeɪˈmwɑː/",
        "real_tts": "shay mwah.",
        "trap_tts": "chez moy.",
        "real_en": '"shay-MWAH" (French: at my place)',
        "trap_en": '"chez-MOY" (English phonics)',
        "real_zh": "shay-MWAH（法语“在我家”）",
        "trap_zh": "切兹莫伊（chez-moy）",
        "receipt_en": "Creator Tom Payne uses the French reading 'shay-MWAH' — dotfiles live 'at my home'.",
        "receipt_zh": "作者 Tom Payne 演讲实锤法语读音 shay-MWAH，意思是“在我家（home 目录）”。",
        "badge_en": "Creator Video",
        "badge_zh": "作者原声实锤",
        "source_url": "/word/chezmoi",
        "speak_accept": ["chezmoi", "shay mwah", "shea mwa"],
    },
    {
        "slug": "mise",
        "deck": "dev",
        "word": "mise",
        "ipa": "/miːz/",
        "real_tts": "meez.",
        "trap_tts": "mice.",
        "real_en": '"meez" (mise en place)',
        "trap_en": '"mice" (like rodents)',
        "real_zh": "meez（法语厨师备菜词）",
        "trap_zh": "mice（念成老鼠了）",
        "receipt_en": "Creator Jeff Dickey (jdx): short for French 'mise en place', pronounced 'meez'.",
        "receipt_zh": "作者 Jeff Dickey 访谈实锤念 meez，取自法餐术语 mise en place（一切就位）。",
        "badge_en": "Creator Video",
        "badge_zh": "作者原声实锤",
        "source_url": "/word/mise",
        "speak_accept": ["meez", "mise", "mees", "knees"],
    },
    {
        "slug": "quay",
        "deck": "dev",
        "word": "Quay.io",
        "ipa": "/kiː/",
        "real_tts": "key.",
        "trap_tts": "kway.",
        "real_en": '"key" (like door key)',
        "trap_en": '"kway" (rhymes with way)',
        "real_zh": "key（码头，和钥匙完全同音！）",
        "trap_zh": "夸伊（kway）",
        "receipt_en": "Quay co-founder Joey Schorr says 'key' — the British English word for a shipping dock.",
        "receipt_zh": "容器镜像站 Quay 联创实锤：读 key（码头），和钥匙 key 完全同音！",
        "badge_en": "Creator Video",
        "badge_zh": "联创原声实锤",
        "source_url": "/word/quay",
        "speak_accept": ["key", "quay"],
    },
    {
        "slug": "django",
        "deck": "dev",
        "word": "Django",
        "ipa": "/ˈdʒæŋɡoʊ/",
        "real_tts": "JANG go.",
        "trap_tts": "dee JANG go.",
        "real_en": '"JANG-go" (the D is silent)',
        "trap_en": '"dee-JANG-go" (voiced D)',
        "real_zh": "JANG-go（D 完全不发音）",
        "trap_zh": "迪姜戈（把 D 念出来了）",
        "receipt_en": "Django FAQ & co-creator Jacob Kaplan-Moss: named after guitarist Django Reinhardt — silent D.",
        "receipt_zh": "官方文档与核心作者实锤：开头 D 静音，致敬爵士吉他手 Django Reinhardt。",
        "badge_en": "Official · Django",
        "badge_zh": "官方 FAQ 实锤",
        "source_url": "/word/django",
        "speak_accept": ["django", "jango"],
    },
    {
        "slug": "debian",
        "deck": "dev",
        "word": "Debian",
        "ipa": "/ˈdɛbiən/",
        "real_tts": "DEB ee un.",
        "trap_tts": "DEE bee un.",
        "real_en": '"DEB-ee-un" (Debra + Ian)',
        "trap_en": '"DEE-bee-un" (long E)',
        "real_zh": "DEB-ee-un（老婆 Debra + 作者 Ian）",
        "trap_zh": "迪比安（长音 DEE）",
        "receipt_en": "Ian Murdock combined his wife Debra + his own name Ian → short E 'DEB-ee-un'.",
        "receipt_zh": "创始人 Ian Murdock 用当时女友 Debra 和自己的名字拼出来的，发短音 DEB-ee-un！",
        "badge_en": "Creator · Murdock",
        "badge_zh": "创始人原声实锤",
        "source_url": "/word/debian",
        "speak_accept": ["debian", "deb ian", "debby in"],
    },
    {
        "slug": "jwt",
        "deck": "dev",
        "word": "JWT",
        "ipa": "/dʒɒt/",
        "real_tts": "jot.",
        "trap_tts": "jawt-tee.",
        "real_en": '"jot" (per RFC 7519!)',
        "trap_en": '"jay-wut" (mumbled)',
        "real_zh": "jot（RFC 7519 官方规定！）",
        "trap_zh": "杰乌特",
        "receipt_en": "RFC 7519 literally specifies: \"The suggested pronunciation of JWT is the same as the English word 'jot'.\"",
        "receipt_zh": "很多人只知道拆着念 J-W-T，但 RFC 7519 规范文档里白纸黑字建议读作英文词 jot！",
        "badge_en": "RFC 7519",
        "badge_zh": "RFC 7519 规范",
        "source_url": "/word/jwt",
        "speak_accept": ["jot", "jwt", "j w t"],
    },
    {
        "slug": "immich",
        "deck": "dev",
        "word": "Immich",
        "ipa": "/ˈɪmɪdʒ/",
        "real_tts": "image.",
        "trap_tts": "im ik.",
        "real_en": '"image" (like a photo!)',
        "trap_en": '"im-ik" / "im-ich"',
        "real_zh": "就是 image（图片！）",
        "trap_zh": "伊米奇 / 伊米克",
        "receipt_en": "Founder Alex Tran pronounces this self-hosted photo app just like 'image'.",
        "receipt_zh": "爆火开源相册创始人 Alex Tran 播客原声实锤：直接就念 image（图片）！",
        "badge_en": "Creator Video",
        "badge_zh": "创始人原声实锤",
        "source_url": "/word/immich",
        "speak_accept": ["image", "immich"],
    },
    {
        "slug": "knip",
        "deck": "dev",
        "word": "Knip",
        "ipa": "/knɪp/",
        "real_tts": "kuh nip.",
        "trap_tts": "nip.",
        "real_en": '"k-nip" (hard K! Dutch for cut)',
        "trap_en": '"nip" (silent K)',
        "real_zh": "k-nip（荷兰语“剪掉”，K 要发音！）",
        "trap_zh": "nip（按英文习惯把 K 静音了）",
        "receipt_en": "Creator Lars Kappert (Dutch): unlike English 'knife', you DO pronounce the K in Knip!",
        "receipt_zh": "作者 Lars Kappert 访谈实锤：这是荷兰语“剪掉”，K 不能静音，必须发出来！",
        "badge_en": "Creator Video",
        "badge_zh": "作者原声实锤",
        "source_url": "/word/knip",
        "speak_accept": ["knip", "k nip", "kuh nip"],
    },
    {
        "slug": "jiff",
        "deck": "dev",
        "word": "Jiff (Rust)",
        "ipa": "/dʒɪf/",
        "real_tts": "jif.",
        "trap_tts": "ghif.",
        "real_en": '"jif" (soft G, like gem)',
        "trap_en": '"ghif" (hard G)',
        "real_zh": "jif（作者玩 GIF 梗）",
        "trap_zh": "ghif（硬 G）",
        "receipt_en": "Author Andrew Gallant (ripgrep) trolls the GIF debate: \"Jiff is pronounced like 'gif' with a soft 'g'.\"",
        "receipt_zh": "ripgrep 作者写 Rust 时间库时专门玩梗：Jiff 像 GIF 一样发软音 jif。",
        "badge_en": "Creator · BurntSushi",
        "badge_zh": "作者玩梗实锤",
        "source_url": "/word/jiff",
        "speak_accept": ["jiff", "jif", "gif"],
    },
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
    for e in all_entries:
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
