/* MYRA live weather — Open-Meteo, no API key required. */
(() => {
  "use strict";
  const aliases = {
    "সিলেট":"Sylhet","ঢাকা":"Dhaka","চট্টগ্রাম":"Chattogram","চট্টগ্রাম":"Chattogram",
    "কুমিল্লা":"Cumilla","রাজশাহী":"Rajshahi","খুলনা":"Khulna","বরিশাল":"Barishal",
    "রংপুর":"Rangpur","ময়মনসিংহ":"Mymensingh","ময়মনসিংহ":"Mymensingh","গাজীপুর":"Gazipur",
    "নারায়ণগঞ্জ":"Narayanganj","নারায়ণগঞ্জ":"Narayanganj","নরসিংদী":"Narsingdi","ফেনী":"Feni","নোয়াখালী":"Noakhali",
    "নোয়াখালী":"Noakhali","কক্সবাজার":"Cox's Bazar","বান্দরবান":"Bandarban","রাঙামাটি":"Rangamati",
    "খাগড়াছড়ি":"Khagrachhari","খাগড়াছড়ি":"Khagrachhari","মৌলভীবাজার":"Moulvibazar",
    "হবিগঞ্জ":"Habiganj","সুনামগঞ্জ":"Sunamganj","ব্রাহ্মণবাড়িয়া":"Brahmanbaria",
    "ব্রাহ্মণবাড়িয়া":"Brahmanbaria","টাঙ্গাইল":"Tangail","জামালপুর":"Jamalpur",
    "শেরপুর":"Sherpur","নেত্রকোনা":"Netrokona","কিশোরগঞ্জ":"Kishoreganj","মানিকগঞ্জ":"Manikganj",
    "মুন্সিগঞ্জ":"Munshiganj","ফরিদপুর":"Faridpur","গোপালগঞ্জ":"Gopalganj","মাদারীপুর":"Madaripur",
    "শরীয়তপুর":"Shariatpur","শরিয়তপুর":"Shariatpur","রাজবাড়ী":"Rajbari","রাজবাড়ী":"Rajbari",
    "পাবনা":"Pabna","সিরাজগঞ্জ":"Sirajganj","বগুড়া":"Bogura","বগুড়া":"Bogura",
    "নাটোর":"Natore","নওগাঁ":"Naogaon","জয়পুরহাট":"Joypurhat","জয়পুরহাট":"Joypurhat",
    "চাঁপাইনবাবগঞ্জ":"Chapainawabganj","দিনাজপুর":"Dinajpur","ঠাকুরগাঁও":"Thakurgaon",
    "পঞ্চগড়":"Panchagarh","পঞ্চগড়":"Panchagarh","নীলফামারী":"Nilphamari","লালমনিরহাট":"Lalmonirhat",
    "কুড়িগ্রাম":"Kurigram","কুড়িগ্রাম":"Kurigram","গাইবান্ধা":"Gaibandha","যশোর":"Jashore",
    "সাতক্ষীরা":"Satkhira","বাগেরহাট":"Bagerhat","নড়াইল":"Narail","নড়াইল":"Narail",
    "মাগুরা":"Magura","ঝিনাইদহ":"Jhenaidah","কুষ্টিয়া":"Kushtia","কুষ্টিয়া":"Kushtia",
    "চুয়াডাঙ্গা":"Chuadanga","চুয়াডাঙ্গা":"Chuadanga","মেহেরপুর":"Meherpur","পটুয়াখালী":"Patuakhali",
    "পটুয়াখালী":"Patuakhali","ভোলা":"Bhola","ঝালকাঠি":"Jhalokati","পিরোজপুর":"Pirojpur",
    "বরগুনা":"Barguna","লক্ষ্মীপুর":"Lakshmipur","চাঁদপুর":"Chandpur","লক্ষ্মীপুর":"Lakshmipur"
  };
  const weatherText = code => {
    if (code === 0) return "আকাশ পরিষ্কার";
    if ([1,2,3].includes(code)) return "আংশিক মেঘলা থেকে মেঘলা";
    if ([45,48].includes(code)) return "কুয়াশা";
    if ([51,53,55,56,57].includes(code)) return "হালকা গুঁড়ি গুঁড়ি বৃষ্টি";
    if ([61,63,65,66,67].includes(code)) return "বৃষ্টি";
    if ([71,73,75,77].includes(code)) return "তুষারপাত";
    if ([80,81,82].includes(code)) return "বৃষ্টির ঝরনা";
    if ([85,86].includes(code)) return "তুষার ঝরনা";
    if ([95,96,99].includes(code)) return "বজ্রসহ বৃষ্টি";
    return "আবহাওয়ার অবস্থা অনির্দিষ্ট";
  };
  async function getWeather(district) {
    const raw = String(district || "").trim();
    const name = aliases[raw] || raw;
    if (!name) throw new Error("কোন জেলার আবহাওয়া জানতে চাও? যেমন সিলেট, ঢাকা বা চট্টগ্রাম বলো।");
    const geoUrl = "https://geocoding-api.open-meteo.com/v1/search?name=" + encodeURIComponent(name) + "&count=10&language=en&format=json";
    const geoRes = await fetch(geoUrl);
    if (!geoRes.ok) throw new Error("জেলার অবস্থান খুঁজে পাওয়া যায়নি।");
    const geo = await geoRes.json();
    const place = (geo.results || []).find(x => x.country_code === "BD" && (x.feature_code || "").startsWith("P")) || (geo.results || []).find(x => x.country_code === "BD");
    if (!place) throw new Error(raw + " জেলার অবস্থান পাওয়া যায়নি। জেলার নামটি আবার বলো।");
    const url = "https://api.open-meteo.com/v1/forecast?latitude=" + place.latitude + "&longitude=" + place.longitude + "&current=temperature_2m,relative_humidity_2m,apparent_temperature,is_day,precipitation,rain,weather_code,wind_speed_10m&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&forecast_days=3&timezone=Asia%2FDhaka";
    const res = await fetch(url);
    if (!res.ok) throw new Error("আবহাওয়ার তথ্য আনা যাচ্ছে না। একটু পরে আবার চেষ্টা করো।");
    const data = await res.json();
    const c = data.current || {}, d = data.daily || {};
    const bn = n => Number(n).toLocaleString("bn-BD", {maximumFractionDigits:0});
    const dayNames = ["আজ","আগামীকাল","পরশু"];
    const forecast = (d.time || []).slice(0,3).map((date,i) => dayNames[i] + ": " + weatherText(d.weather_code[i]) + ", সর্বোচ্চ " + bn(d.temperature_2m_max[i]) + "° এবং সর্বনিম্ন " + bn(d.temperature_2m_min[i]) + "° সেলসিয়াস; বৃষ্টির সম্ভাবনা " + bn(d.precipitation_probability_max[i] ?? 0) + "%।").join(" ");
    return "BOSS, " + (place.name || raw) + " জেলার বর্তমান আবহাওয়া: " + weatherText(c.weather_code) + "। তাপমাত্রা " + bn(c.temperature_2m) + "° সেলসিয়াস, অনুভূত হচ্ছে " + bn(c.apparent_temperature) + "°। আর্দ্রতা " + bn(c.relative_humidity_2m) + "%, বাতাসের গতি ঘণ্টায় " + bn(c.wind_speed_10m) + " কিলোমিটার, বৃষ্টিপাত " + bn(c.precipitation) + " মিলিমিটার। " + forecast + " তথ্য Open-Meteo থেকে লাইভ নেওয়া হয়েছে।";
  }
  window.MyraWeather = { getWeather };
})();