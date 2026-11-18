import type { Locale } from "@/lib/i18n/config";

const en = {
  brand: {
    tagline: "Coins · Training · Tournaments in Bangladesh",
  },
  header: {
    search: "Search",
    searchPackages: "Search packages",
    account: "Account",
    signIn: "Sign in",
    myAccount: "My account",
    cart: "Shopping cart",
    menu: "Toggle menu",
    home: "Home",
  },
  hero: {
    eyebrow: "Bangladesh · bKash & Nagad",
    subhead: "Player packs & coin top-up",
    copy: "Pick a pack, pay in BDT, then track your order until delivery is done.",
    cta: "Buy packages",
    coinLabel: "eFootball Coins",
  },
  shop: {
    matchday: "Matchday shop",
    defaultTitle: "eFootball Coin Top-Up BD",
    defaultSubtitle:
      "Choose Android or iOS, select a package, then purchase or add to cart.",
    platform: "Platform",
    tag: "Tag",
    all: "All",
    allPackages: "All packages",
    option: "option",
    options: "options",
    empty:
      "No packages for this tag on {platform}. Try another tag or platform.",
    selectedPackage: "Selected package",
    shoppingAs: "Shopping as",
    price: "Price",
    purchase: "Purchase",
    addToCart: "Add to cart",
    added: "Added",
    viewDetails: "View details",
    cart: "Cart",
    buy: "Buy",
    choosePackage: "Choose a package from the list.",
    trustNote: "bKash / Nagad · Order tracking · Fast delivery",
    available: "Available",
    unavailable: "Unavailable",
    selected: "Selected",
    coins: "Coins",
  },
  home: {
    howTitle: "How it works",
    howCopy: "Four simple steps from package to delivery.",
    step: "Step",
    steps: [
      "Choose a package",
      "Enter contact details",
      "Pay with bKash/Nagad",
      "Track your order",
    ],
    whyTitle: "Why WinHub BD",
    whyCopy: "Straightforward shopping — no clutter, no tricks.",
    faqTitle: "FAQ",
    reasons: [
      {
        title: "Transparent pricing",
        copy: "Clear BDT prices on every package — what you see is what you pay.",
      },
      {
        title: "Safe checkout",
        copy: "bKash/Nagad payment proof with admin verification before delivery.",
      },
      {
        title: "Clear delivery",
        copy: "Authorized digital fulfillment with estimated delivery shown on each product.",
      },
      {
        title: "Order tracking",
        copy: "Track every order with your order ID from payment to completion.",
      },
      {
        title: "Support",
        copy: "Contact support anytime with your order details.",
      },
    ],
  },
  footer: {
    blurb: "eFootball coins and packs in Bangladesh. Pay with bKash or Nagad.",
    help: "Help",
    policies: "Policies",
    contact: "Support",
    terms: "Terms",
    privacy: "Privacy",
    refund: "Refund",
    delivery: "Delivery",
    shopCoins: "Buy coins",
    trackOrder: "Track order",
  },
  lang: {
    en: "English",
    bn: "বাংলা",
    switchTo: "Language",
  },
} as const;

const bn = {
  brand: {
    tagline: "বাংলাদেশে কয়েন · ট্রেনিং · টুর্নামেন্ট",
  },
  header: {
    search: "খুঁজুন",
    searchPackages: "প্যাকেজ খুঁজুন",
    account: "অ্যাকাউন্ট",
    signIn: "সাইন ইন",
    myAccount: "আমার অ্যাকাউন্ট",
    cart: "শপিং কার্ট",
    menu: "মেনু খুলুন",
    home: "হোম",
  },
  hero: {
    eyebrow: "বাংলাদেশ · বিকাশ ও নগদ",
    subhead: "প্লেয়ার প্যাক ও কয়েন টপ-আপ",
    copy: "প্যাক বেছে নিন, বিডিটিতে পেমেন্ট করুন, তারপর ডেলিভারি পর্যন্ত অর্ডার ট্র্যাক করুন।",
    cta: "প্যাকেজ কিনুন",
    coinLabel: "ইফুটবল কয়েন",
  },
  shop: {
    matchday: "ম্যাচডে শপ",
    defaultTitle: "ইফুটবল কয়েন টপ-আপ বিডি",
    defaultSubtitle:
      "অ্যান্ড্রয়েড বা আইওএস বেছে নিন, প্যাকেজ সিলেক্ট করুন, তারপর কিনুন বা কার্টে যোগ করুন।",
    platform: "প্ল্যাটফর্ম",
    tag: "ট্যাগ",
    all: "সব",
    allPackages: "সব প্যাকেজ",
    option: "অপশন",
    options: "অপশন",
    empty:
      "{platform}-এ এই ট্যাগে কোনো প্যাকেজ নেই। অন্য ট্যাগ বা প্ল্যাটফর্ম চেষ্টা করুন।",
    selectedPackage: "নির্বাচিত প্যাকেজ",
    shoppingAs: "শপিং করছেন",
    price: "মূল্য",
    purchase: "কিনুন",
    addToCart: "কার্টে যোগ করুন",
    added: "যোগ হয়েছে",
    viewDetails: "বিস্তারিত দেখুন",
    cart: "কার্ট",
    buy: "কিনুন",
    choosePackage: "তালিকা থেকে একটি প্যাকেজ বেছে নিন।",
    trustNote: "বিকাশ / নগদ · অর্ডার ট্র্যাকিং · দ্রুত ডেলিভারি",
    available: "উপলব্ধ",
    unavailable: "নাই",
    selected: "নির্বাচিত",
    coins: "কয়েন",
  },
  home: {
    howTitle: "কীভাবে কাজ করে",
    howCopy: "প্যাকেজ থেকে ডেলিভারি পর্যন্ত চারটি সহজ ধাপ।",
    step: "ধাপ",
    steps: [
      "প্যাকেজ বেছে নিন",
      "যোগাযোগের তথ্য দিন",
      "বিকাশ/নগদে পেমেন্ট করুন",
      "অর্ডার ট্র্যাক করুন",
    ],
    whyTitle: "কেন WinHub BD",
    whyCopy: "সহজ শপিং — জটিলতা নেই, ফাঁকি নেই।",
    faqTitle: "প্রশ্নোত্তর",
    reasons: [
      {
        title: "স্বচ্ছ মূল্য",
        copy: "প্রতিটি প্যাকেজে স্পষ্ট বিডিটি মূল্য — যা দেখবেন তাই দিয়ে কিনবেন।",
      },
      {
        title: "নিরাপদ চেকআউট",
        copy: "বিকাশ/নগদ পেমেন্ট প্রুফ ও অ্যাডমিন যাচাই — তারপর ডেলিভারি।",
      },
      {
        title: "পরিষ্কার ডেলিভারি",
        copy: "অনুমোদিত ডিজিটাল ডেলিভারি এবং পণ্যে আনুমানিক ডেলিভারি সময়।",
      },
      {
        title: "অর্ডার ট্র্যাকিং",
        copy: "পেমেন্ট থেকে সম্পন্ন হওয়া পর্যন্ত অর্ডার আইডি দিয়ে ট্র্যাক করুন।",
      },
      {
        title: "সাপোর্ট",
        copy: "অর্ডারের তথ্য নিয়ে যেকোনো সময় সাপোর্টে যোগাযোগ করুন।",
      },
    ],
  },
  footer: {
    blurb: "বাংলাদেশে ইফুটবল কয়েন ও প্যাক। বিকাশ বা নগদে পেমেন্ট করুন।",
    help: "সাহায্য",
    policies: "নীতিমালা",
    contact: "সাপোর্ট",
    terms: "শর্তাবলী",
    privacy: "প্রাইভেসি",
    refund: "রিফান্ড",
    delivery: "ডেলিভারি",
    shopCoins: "কয়েন কিনুন",
    trackOrder: "অর্ডার ট্র্যাক",
  },
  lang: {
    en: "English",
    bn: "বাংলা",
    switchTo: "ভাষা",
  },
};

export type Dictionary = typeof en;

export const dictionaries = {
  en,
  bn,
} as unknown as Record<Locale, Dictionary>;

export function getDictionary(locale: Locale): Dictionary {
  return dictionaries[locale] ?? dictionaries.en;
}
