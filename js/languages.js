/**
 * KONJA POWER (konjabess.com) - 45 Supported Languages Registry
 * Clean directory URLs (NO index.html). Synchronized with SEO_DATA & hreflang.
 */
window.KONJA_DOMAIN = "https://konjabess.com";

window.KONJA_LANGUAGES = [
  { code: "en", name: "English", native: "English", flag: "🇬🇧", dir: "ltr" },
  { code: "de", name: "German", native: "Deutsch", flag: "🇩🇪", dir: "ltr" },
  { code: "fr", name: "French", native: "Français", flag: "🇫🇷", dir: "ltr" },
  { code: "it", name: "Italian", native: "Italiano", flag: "🇮🇹", dir: "ltr" },
  { code: "es", name: "Spanish", native: "Español", flag: "🇪🇸", dir: "ltr" },
  { code: "uk", name: "Ukrainian", native: "Українська", flag: "🇺🇦", dir: "ltr" },
  { code: "pl", name: "Polish", native: "Polski", flag: "🇵🇱", dir: "ltr" },
  { code: "ro", name: "Romanian", native: "Română", flag: "🇷🇴", dir: "ltr" },
  { code: "nl", name: "Dutch", native: "Nederlands", flag: "🇳🇱", dir: "ltr" },
  { code: "sv", name: "Swedish", native: "Svenska", flag: "🇸🇪", dir: "ltr" },
  { code: "cs", name: "Czech", native: "Čeština", flag: "🇨🇿", dir: "ltr" },
  { code: "pt", name: "Portuguese", native: "Português", flag: "🇵🇹", dir: "ltr" },
  { code: "el", name: "Greek", native: "Ελληνικά", flag: "🇬🇷", dir: "ltr" },
  { code: "hu", name: "Hungarian", native: "Magyar", flag: "🇭🇺", dir: "ltr" },
  { code: "bg", name: "Bulgarian", native: "Български", flag: "🇧🇬", dir: "ltr" },
  { code: "sr", name: "Serbian", native: "Српски", flag: "🇷🇸", dir: "ltr" },
  { code: "da", name: "Danish", native: "Dansk", flag: "🇩🇰", dir: "ltr" },
  { code: "no", name: "Norwegian", native: "Norsk", flag: "🇳🇴", dir: "ltr" },
  { code: "sk", name: "Slovak", native: "Slovenčina", flag: "🇸🇰", dir: "ltr" },
  { code: "hr", name: "Croatian", native: "Hrvatski", flag: "🇭🇷", dir: "ltr" },
  { code: "bs", name: "Bosnian", native: "Bosanski", flag: "🇧🇦", dir: "ltr" },
  { code: "lt", name: "Lithuanian", native: "Lietuvių", flag: "🇱🇹", dir: "ltr" },
  { code: "sq", name: "Albanian", native: "Shqip", flag: "🇦🇱", dir: "ltr" },
  { code: "sl", name: "Slovenian", native: "Slovenščina", flag: "🇸🇮", dir: "ltr" },
  { code: "lv", name: "Latvian", native: "Latviešu", flag: "🇱🇻", dir: "ltr" },
  { code: "mk", name: "Macedonian", native: "Македонски", flag: "🇲🇰", dir: "ltr" },
  { code: "et", name: "Estonian", native: "Eesti", flag: "🇪🇪", dir: "ltr" },
  { code: "tr", name: "Turkish", native: "Türkçe", flag: "🇹🇷", dir: "ltr" },
  { code: "kk", name: "Kazakh", native: "Қазақша", flag: "🇰🇿", dir: "ltr" },
  { code: "az", name: "Azerbaijani", native: "Azərbaycan", flag: "🇦🇿", dir: "ltr" },
  { code: "ka", name: "Georgian", native: "ქართული", flag: "🇬🇪", dir: "ltr" },
  { code: "hy", name: "Armenian", native: "Հայերեն", flag: "🇦🇲", dir: "ltr" },
  { code: "ar", name: "Arabic", native: "العربية", flag: "🇸🇦", dir: "rtl" },
  { code: "fa", name: "Persian", native: "فارسی", flag: "🇮🇷", dir: "rtl" },
  { code: "ru", name: "Russian", native: "Русский", flag: "🇷🇺", dir: "ltr" },
  { code: "ga", name: "Irish", native: "Gaeilge", flag: "🇮🇪", dir: "ltr" },
  { code: "fi", name: "Finnish", native: "Suomi", flag: "🇫🇮", dir: "ltr" },
  { code: "lb", name: "Luxembourgish", native: "Lëtzebuergesch", flag: "🇱🇺", dir: "ltr" },
  { code: "mt", name: "Maltese", native: "Malti", flag: "🇲🇹", dir: "ltr" },
  { code: "is", name: "Icelandic", native: "Íslenska", flag: "🇮🇸", dir: "ltr" },
  { code: "vi", name: "Vietnamese", native: "Tiếng Việt", flag: "🇻🇳", dir: "ltr" },
  { code: "id", name: "Indonesian", native: "Bahasa Indonesia", flag: "🇮🇩", dir: "ltr" },
  { code: "th", name: "Thai", native: "ไทย", flag: "🇹🇭", dir: "ltr" },
  { code: "ms", name: "Malay", native: "Bahasa Melayu", flag: "🇲🇾", dir: "ltr" },
  { code: "hi", name: "Hindi", native: "हिन्दी", flag: "🇮🇳", dir: "ltr" }
];

window.SEO_DATA = {};
window.KONJA_LANGUAGES.forEach(function (lang) {
  window.SEO_DATA[lang.code] = {
    url: window.KONJA_DOMAIN + "/" + lang.code,
    dir: lang.dir,
    lang: lang.code
  };
});
