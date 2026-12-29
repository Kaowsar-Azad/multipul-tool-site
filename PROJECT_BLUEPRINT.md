# Multi-Tool Privacy-First Web App — Project Blueprint

> **কাজের ফোল্ডার:** `E:\multipul tool site`  
> **মূল নীতি:** ১০০% ব্রাউজার-ভিত্তিক (Client-Side), **\$0 সার্ভার খরচ**, **কোনো API রেট-লিমিট নেই**, এবং **Zero Server Upload** (ব্যবহারকারীর ফর্ম বা ফাইল কখনো সার্ভারে আপলোড হয় না)।

---

## ১. ওয়েবসাইটটি কী হবে? (Core Concept)

ল্যাপটপ ও মোবাইল ব্যবহারকারীদের দৈনন্দিন তিনটি বিরক্তিকর সমস্যার সমাধান এক জায়গায়—কোনো অ্যাপ ইনস্টল, লগইন বা পেমেন্ট ছাড়াই:

1. **Voice PDF & Image Form Filler (`/form-filler`) — মেইন হাইলাইট ফিচার**
   * ব্যবহারকারী যেকোনো PDF বা স্ক্যান করা ছবি (JPG/PNG) ফর্ম ওপেন করবে।
   * ফর্মের যেকোনো খালি ঘরে ক্লিক করে **মুখে বাংলা (বা অন্য যেকোনো ভাষা)** বলবে।
   * ইউজারের পছন্দ অনুযায়ী লেখাটি **বাংলায়** অথবা **অটো-অনুবাদ হয়ে ইংরেজিতে** (বা অন্য ভাষায়) সরাসরি ওই ঘরে বসে যাবে।
   * প্রয়োজনে ক্লিক করে ফন্ট সাইজ, পজিশন ও বানান ঠিক করে **ফাইনাল PDF বা ছবি হিসেবে ডাউনলোড** করা যাবে।
   * **প্রাইভেসি গ্যারান্টি:** পুরো কাজটা ইউজারের ব্রাউজারেই হবে—NID, পাসপোর্ট বা অফিস ফর্ম কোনো সার্ভারে যাবে না।

2. **Voice-to-Text + Live Translator (`/voice-typing`)**
   * ল্যাপটপে বাংলা (বা নিজের ভাষার) কিবোর্ড না থাকলে মুখে বলেই দ্রুত টাইপ করা যাবে।
   * একই সাথে **এক ভাষায় ভয়েস → অন্য ভাষায় টেক্সট** (যেমন বাংলায় বললে ইংরেজিতে লেখা) করার সুবিধা।
   * ১-ক্লিক কপি, টেক্সট ডাউনলোড (`.txt`), শব্দ/অক্ষর কাউন্ট এবং অটো-সেভ (localStorage)।

3. **Mobile ↔ Laptop Quick Transfer (`/transfer`)**
   * মোবাইলে থাকা কোনো জরুরি লেখা, লিংক, ছবি বা ফাইল কোনো অ্যাপ বা লগইন ছাড়াই ল্যাপটপে নেওয়ার টুল।
   * **৬-ডিজিট কোড বা QR কোড** স্ক্যান করলেই সরাসরি ডিভাইস-টু-ডিভাইস (**P2P WebRTC**) ট্রান্সফার হবে—সার্ভারে ১ KB ফাইলও স্টোর হবে না।

*(ভবিষ্যতে একই স্ট্রাকচারে যোগ করা যাবে: `/voice-invoice`, `/image-compress`, `/pdf-merge`)*

---

## ২. ওয়েবসাইটের পেজ ও URL স্ট্রাকচার

| URL | পেজের নাম | ভূমিকা |
|---|---|---|
| `/` | Homepage | পরিষ্কার হিরো (Voice Form Filler হাইলাইট) + ৩টি টুলের কার্ড + "100% Browser-Only / Zero Upload" প্রাইভেসি ব্যাজ |
| `/form-filler` | Voice Form Filler | PDF/Image ফর্ম আপলোড, ক্লিক-টু-স্পিক, বাংলা↔ইংরেজি অটো-ট্রান্সলেট, ফন্ট/পজিশন এডিট ও PDF এক্সপোর্ট |
| `/voice-typing` | Voice-to-Text & Translate | বাংলাসহ ১০০+ ভাষায় ভয়েস টাইপিং + আনলিমিটেড অন-ডিভাইস অনুবাদ |
| `/transfer` | Mobile ↔ Laptop Transfer | QR/কোড দিয়ে সরাসরি P2P ফাইল ও টেক্সট/ক্লিপবোর্ড শেয়ার |
| `/privacy` | Privacy Policy | ফাইল কখনো সার্ভারে আপলোড হয় না—তার স্পষ্ট ব্যাখ্যা |
| `/about` | About & How It Works | ব্যবহারের গাইড ও FAQ (SEO-র জন্য সহায়ক) |

---

## ৩. টেকনিক্যাল আর্কিটেকচার (**\$0 খরচ ও আনলিমিটেড লিমিট**)

### ফ্রেমওয়ার্ক ও হোস্টিং
* **Frontend:** React + Vite + TypeScript + Tailwind CSS *(হালকা, ফাস্ট ও Cloudflare Pages / Vercel-এ ১০০% ফ্রি স্ট্যাটিক হোস্টিং)*।
* **Routing:** প্রতিটা টুলের আলাদা SEO-friendly পেজ (`/form-filler`, `/voice-typing`, `/transfer`)।

### ১) Voice-to-Text ইঞ্জিন (**\$0, আনলিমিটেড**)
* **Browser `Web Speech API` (`SpeechRecognition`)**
* কোনো API Key বা সার্ভার লাগে না। বাংলা (`bn-BD`, `bn-IN`), ইংরেজি (`en-US`), হিন্দি (`hi-IN`), আরবি (`ar-SA`) সহ ১০০+ ভাষা সাপোর্ট করে।
* *(Chrome, Edge ও Android Chrome-এ ফুল সাপোর্ট; অন্য ব্রাউজারে ইউজারকে পরিষ্কার নির্দেশনা দেখাবে।)*

### ২) এক ভাষা → অন্য ভাষা অনুবাদ ইঞ্জিন (**\$0, আনলিমিটেড Waterfall**)
কোনো ফ্রি API কোটা যেন কখনো শেষ না হয়, তাই অনুবাদ চলবে **ইউজারের নিজের ডিভাইসেই**:
1. **Primary (ইনস্ট্যান্ট, \$0, আনলিমিটেড):** **Chrome Built-in Translator API** (`Translator.create`) — অন-ডিভাইস, `bn` ↔ `en` স্থায়ীভাবে সাপোর্টেড।
2. **Secondary Backup (অন্য ব্রাউজার / পুরনো Chrome-এর জন্য, \$0, আনলিমিটেড):** **`@huggingface/transformers` (Transformers.js)** Web Worker + WebAssembly/WebGPU (`NLLB-200` quantized) — ব্রাউজারে একবার ক্যাশ হয়ে তারপর অফলাইনেই চলে।
3. **Graceful UX:** যদি কোনো পুরনো ডিভাইসে অন-ডিভাইস মডেল সাপোর্ট না করে, তাহলে ইউজারকে স্পষ্টভাবে জানাবে এবং একই ভাষায় ভয়েস টাইপিং চালু থাকবে।

### ৩) PDF ও Image ফর্ম রেন্ডারিং ইঞ্জিন (**\$0, বাংলা যুক্তবর্ণ ১০০% নিখুঁত**)
* **`pdfjs-dist`:** আপলোড করা PDF-এর প্রতিটি পেজ হাই-রেজুলেশন Canvas-এ দেখানো।
* **HTML5 Canvas টেক্সট লেয়ার:** সাধারণ PDF লাইব্রেরিতে বাংলা যুক্তবর্ণ ভেঙে যায়। তাই ব্রাউজার Canvas-এ (Noto Sans Bengali / Hind Siliguri ফন্টসহ) নিখুঁতভাবে বাংলা ও ইংরেজি বসিয়ে প্রিভিউ ও রেন্ডার করা হবে।
* **`pdf-lib`:** সব পেজ একত্র করে পরিষ্কার ফাইনাল `.pdf` (বা `.png`) ডাউনলোড তৈরি করা।

### ৪) Mobile ↔ Laptop P2P ফাইল ও টেক্সট ট্রান্সফার (**\$0**)
* **WebRTC DataChannel** (সার্ভারলেস সিগন্যালিং বা হালকা ফ্রি সিগন্যালিং) + **`qrcode`** লাইব্রেরি।
* ফাইল সরাসরি মোবাইল থেকে ল্যাপটপে যাবে—কোনো ক্লাউড স্টোরেজ বা ব্যান্ডউইথ খরচ নেই।

---

## ৪. প্রজেক্ট ফোল্ডার স্ট্রাকচার

```text
E:\multipul tool site\
├── PROJECT_BLUEPRINT.md          # এই ব্লুপ্রিন্ট ফাইল
├── package.json                  # React + Vite + TypeScript + Tailwind ডিপেন্ডেন্সি
├── index.html                    # মেইন HTML + Google Fonts (Noto Sans Bengali, Inter)
├── public/
│   ├── robots.txt
│   └── sitemap.xml
└── src/
    ├── main.tsx
    ├── App.tsx                   # রাউটিং (/, /form-filler, /voice-typing, /transfer)
    ├── components/
    │   ├── layout/
    │   │   ├── Navbar.tsx        # টপ নেভিগেশন (৩টি টুলের কুইক লিংক)
    │   │   └── Footer.tsx        # প্রাইভেসি ব্যাজ ও লিংক
    │   └── common/
    │       ├── LanguageSelect.tsx
    │       └── BrowserNotice.tsx
    ├── engines/
    │   ├── speech.ts             # Web Speech API র‍্যাপার (বাংলা + ১০০+ ভাষা)
    │   ├── translator.ts         # Chrome Translator API → Transformers.js ফলব্যাক
    │   ├── translator.worker.ts  # ব্যাকগ্রাউন্ড Web Worker (UI হ্যাং হবে না)
    │   ├── pdfFormEngine.ts      # pdfjs-dist + Canvas বাংলা রেন্ডার + pdf-lib এক্সপোর্ট
    │   └── p2pTransfer.ts        # WebRTC P2P ফাইল ও টেক্সট শেয়ার ইঞ্জিন
    └── pages/
        ├── HomePage.tsx          # হিরো + ৩টি টুলের কার্ড
        ├── FormFillerPage.tsx    # /form-filler
        ├── VoiceTypingPage.tsx   # /voice-typing
        ├── TransferPage.tsx      # /transfer
        └── PrivacyPage.tsx       # /privacy
```

---

## ৫. ধাপে ধাপে কাজের রোডম্যাপ (Build Plan)

* **ধাপ ১ — প্রজেক্ট সেটআপ ও ডিজাইন সিস্টেম:** Vite + React + TypeScript + Tailwind CSS সেটআপ, পরিষ্কার হোমপেজ, Navbar/Footer এবং বাংলা ফন্ট কনফিগারেশন।
* **ধাপ ২ — Voice-to-Text + আনলিমিটেড অন-ডিভাইস অনুবাদ (`/voice-typing`):** `speech.ts` ও `translator.ts` তৈরি ও লাইভ টেস্ট (বাংলা বললে বাংলায় + বাংলা বললে ইংরেজিতে)।
* **ধাপ ৩ — Voice PDF & Image Form Filler (`/form-filler`):** PDF/ছবি আপলোড, যেকোনো জায়গায় ক্লিক করে টেক্সট/ভয়েস বসানো, ড্র্যাগ করে পজিশন/সাইজ ঠিক করা এবং নিখুঁত বাংলা/ইংরেজিসহ PDF ডাউনলোড।
* **ধাপ ৪ — Mobile ↔ Laptop P2P Transfer (`/transfer`):** ৬-ডিজিট কোড + QR কোড দিয়ে সরাসরি টেক্সট ও ফাইল ট্রান্সফার।
* **ধাপ ৫ — SEO, টেস্ট ও ফ্রি ডিপ্লয়:** Sitemap, মেটা ট্যাগ, মোবাইল রেসপন্সিভ চেক, এবং Cloudflare Pages / Vercel-এ **\$0-তে লাইভ ডিপ্লয়**।
