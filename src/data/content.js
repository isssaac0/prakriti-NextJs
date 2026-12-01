import { SECTIONS } from './longform';
export const ING = {
  tomato: ['Tomato', 'टमाटर', 'tomato'], onion: ['Onion', 'प्याज़', 'onion'], potato: ['Potato', 'आलू', 'potato'], spinach: ['Spinach', 'पालक', 'spinach'],
  paneer: ['Paneer', 'पनीर', 'paneer'], cauliflower: ['Cauliflower', 'फूलगोभी', 'cauli'], peas: ['Green peas', 'हरी मटर', 'peas'], rice: ['Rice', 'चावल', 'rice'],
  dal: ['Toor dal', 'अरहर दाल', 'toor'], ghee: ['Ghee', 'घी', 'ghee'], jeera: ['Jeera', 'जीरा', 'jeera'], turmeric: ['Turmeric', 'हल्दी', 'turmeric'],
  rajma: ['Rajma', 'राजमा', 'rajma'], ginger: ['Ginger', 'अदरक', 'ginger'], garlic: ['Garlic', 'लहसुन', 'garlic'], chilli: ['Green chilli', 'हरी मिर्च', 'chilli'],
  ragi: ['Ragi flour', 'रागी आटा', 'ragi'], curd: ['Curd', 'दही', 'curd'], poha: ['Poha', 'पोहा', 'poha'], moong: ['Moong dal', 'मूँग दाल', 'moong'],
  carrot: ['Carrot', 'गाजर', 'carrot'], egg: ['Eggs', 'अंडे', 'eggs'], atta: ['Atta', 'आटा', 'atta'], milk: ['Milk', 'दूध', 'milk'],
  brinjal: ['Brinjal', 'बैंगन', 'brinjal'], banana: ['Banana', 'केला', 'banana'], bajra: ['Bajra flour', 'बाजरा आटा', 'bajra'], honey: ['Honey', 'शहद', 'honey'],
  mango: ['Mango', 'आम', 'mango'], cardamom: ['Cardamom', 'इलायची', 'cardamom'], mustoil: ['Mustard oil', 'सरसों का तेल', 'mustoil'], pepper: ['Black pepper', 'काली मिर्च', 'pepper'],
};
const R = (id, en, hi, time, level, emoji, ing, desc, steps, hiSteps) => ({ id, en, hi, time, level, emoji, ing, desc, steps, hiSteps });
const BASE_RECIPES = [
  R('palak-paneer', 'Palak Paneer', 'पालक पनीर', 30, 'Easy', '🥬', ['spinach', 'paneer', 'onion', 'tomato', 'ginger', 'garlic', 'ghee'],
    { en: 'Creamy spinach gravy with soft paneer cubes — a North Indian classic.', hi: 'नरम पनीर के टुकड़ों के साथ मलाईदार पालक की ग्रेवी — उत्तर भारत की शान।' },
    ['Blanch spinach for 2 minutes, then blend to a smooth purée.', 'Heat ghee, sauté onion, ginger and garlic until golden; add chopped tomato.', 'Pour in the purée and simmer for 8 minutes.', 'Add paneer cubes, simmer 3 more minutes and serve hot with roti.'],
    ['पालक को 2 मिनट उबालकर पीस लें।', 'घी में प्याज़, अदरक, लहसुन सुनहरा भूनें; टमाटर डालें।', 'पालक की प्यूरी डालकर 8 मिनट पकाएँ।', 'पनीर डालकर 3 मिनट और पकाएँ; रोटी के साथ गरमा-गरम परोसें।']),
  R('aloo-gobi', 'Aloo Gobi', 'आलू गोभी', 35, 'Easy', '🥔', ['potato', 'cauliflower', 'onion', 'tomato', 'turmeric', 'jeera', 'chilli'],
    { en: 'Dry-spiced potato and cauliflower, the Punjabi tiffin favourite.', hi: 'सूखे मसालों वाली आलू-गोभी, पंजाबी टिफ़िन की पसंदीदा।' },
    ['Crackle jeera in hot oil; add onion and cook until soft.', 'Add turmeric, chilli and tomato; cook till the oil separates.', 'Add potato and cauliflower florets; cover and cook on low heat for 15 minutes.', 'Finish with coriander and serve with phulka.'],
    ['गरम तेल में जीरा चटकाएँ; प्याज़ नरम होने तक भूनें।', 'हल्दी, मिर्च और टमाटर डालकर तेल छूटने तक पकाएँ।', 'आलू और गोभी डालकर ढककर धीमी आँच पर 15 मिनट पकाएँ।', 'धनिया डालकर फुलके के साथ परोसें।']),
  R('dal-tadka', 'Dal Tadka', 'दाल तड़का', 40, 'Easy', '🍲', ['dal', 'onion', 'tomato', 'garlic', 'jeera', 'ghee', 'turmeric'],
    { en: 'Comforting toor dal finished with a sizzling ghee tadka.', hi: 'घी के गरमागरम तड़के वाली आरामदायक अरहर दाल।' },
    ['Pressure-cook dal with turmeric until completely soft.', 'Sauté onion and tomato into a masala.', 'Stir the masala into the dal and simmer 5 minutes.', 'Heat ghee, crackle jeera and garlic; pour over the dal.'],
    ['दाल को हल्दी के साथ प्रेशर कुकर में गलने तक पकाएँ।', 'प्याज़-टमाटर का मसाला भूनें।', 'मसाला दाल में मिलाकर 5 मिनट उबालें।', 'घी गरम करके जीरा-लहसुन चटकाएँ और दाल पर डालें।']),
  R('rajma-chawal', 'Rajma Chawal', 'राजमा चावल', 60, 'Medium', '🍛', ['rajma', 'rice', 'onion', 'tomato', 'ginger', 'garlic', 'ghee'],
    { en: "Slow-cooked Himachali rajma over fluffy basmati — Sunday's soul food.", hi: 'फूले हुए बासमती पर धीमी आँच का हिमाचली राजमा — रविवार का सुकून।' },
    ['Soak rajma overnight, then pressure-cook until tender.', 'Sauté onion, ginger, garlic in ghee; add tomato purée and spices.', 'Add rajma with its liquid and simmer for 20 minutes.', 'Serve over steamed basmati rice.'],
    ['राजमा रात भर भिगोकर प्रेशर कुकर में गलाएँ।', 'घी में प्याज़, अदरक, लहसुन भूनें; टमाटर प्यूरी व मसाले डालें।', 'राजमा को पानी सहित डालकर 20 मिनट पकाएँ।', 'भाप में पके बासमती चावल के साथ परोसें।']),
  R('ragi-dosa', 'Ragi Dosa', 'रागी डोसा', 25, 'Easy', '🥞', ['ragi', 'curd', 'onion', 'chilli', 'carrot'],
    { en: 'Crisp, calcium-rich millet dosa with no fermentation needed.', hi: 'बिना ख़मीर के कुरकुरा, कैल्शियम से भरपूर मिलेट डोसा।' },
    ['Whisk ragi flour, curd and water into a thin batter; rest 10 minutes.', 'Fold in chopped onion, chilli and grated carrot.', 'Pour onto a hot tawa in a spiral and drizzle oil.', 'Cook until crisp, 2 minutes per side.'],
    ['रागी आटा, दही और पानी से पतला घोल बनाकर 10 मिनट रखें।', 'कटा प्याज़, मिर्च और कद्दूकस गाजर मिलाएँ।', 'गरम तवे पर गोल घुमाकर फैलाएँ और तेल डालें।', 'दोनों तरफ़ 2-2 मिनट कुरकुरा सेकें।']),
  R('kanda-poha', 'Kanda Poha', 'कांदा पोहा', 20, 'Easy', '🍚', ['poha', 'onion', 'potato', 'peas', 'chilli', 'turmeric'],
    { en: 'Maharashtrian breakfast classic, ready faster than your chai.', hi: 'महाराष्ट्र का नाश्ता — चाय से भी जल्दी तैयार।' },
    ['Rinse poha and let it drain.', 'Temper mustard, chilli and turmeric; cook onion, potato and peas until tender.', 'Fold in poha gently and steam for 2 minutes.', 'Finish with lemon and coriander.'],
    ['पोहा धोकर छान लें।', 'सरसों, मिर्च, हल्दी का तड़का लगाएँ; प्याज़, आलू, मटर पकाएँ।', 'पोहा धीरे से मिलाकर 2 मिनट भाप दें।', 'नींबू और धनिया डालकर परोसें।']),
  R('moong-khichdi', 'Moong Dal Khichdi', 'मूँग दाल खिचड़ी', 30, 'Easy', '🥣', ['rice', 'moong', 'ghee', 'jeera', 'turmeric', 'carrot'],
    { en: 'One-pot comfort that is gentle on the stomach.', hi: 'पेट के लिए हल्की, एक बर्तन वाली आरामदायक खिचड़ी।' },
    ['Rinse rice and moong dal together.', 'Crackle jeera in ghee; add carrot and turmeric.', 'Add rice, dal and 4 cups of water; pressure-cook 3 whistles.', 'Serve with a spoon of ghee and curd.'],
    ['चावल और मूँग दाल साथ धो लें।', 'घी में जीरा चटकाएँ; गाजर और हल्दी डालें।', 'चावल-दाल और 4 कप पानी डालकर 3 सीटी तक पकाएँ।', 'घी और दही के साथ परोसें।']),
  R('egg-bhurji', 'Desi Egg Bhurji', 'देसी अंडा भुर्जी', 15, 'Easy', '🍳', ['egg', 'onion', 'tomato', 'chilli', 'turmeric'],
    { en: 'Street-style scrambled eggs, perfect with pav or paratha.', hi: 'पाव या पराठे के साथ स्ट्रीट-स्टाइल अंडा भुर्जी।' },
    ['Sauté onion, chilli and tomato with turmeric.', 'Crack in the eggs and stir continuously on medium heat.', 'Cook until just set and soft.', 'Garnish with coriander and serve hot.'],
    ['प्याज़, मिर्च, टमाटर हल्दी के साथ भूनें।', 'अंडे फोड़कर मध्यम आँच पर लगातार चलाएँ।', 'नरम-नरम सेट होने तक पकाएँ।', 'धनिया से सजाकर गरम परोसें।']),
  R('baingan-bharta', 'Baingan Bharta', 'बैंगन भरता', 45, 'Medium', '🍆', ['brinjal', 'onion', 'tomato', 'garlic', 'ginger', 'chilli', 'mustoil'],
    { en: 'Smoky fire-roasted brinjal mashed with onion, tomato and mustard oil — the Punjabi dhaba way.', hi: 'आग पर भुने बैंगन का धुएँदार भरता, प्याज़-टमाटर और सरसों के तेल के साथ — पंजाबी ढाबे वाला अंदाज़।' },
    ['Rub the brinjal lightly with mustard oil and make two small slits; push in a few slivers of garlic.', 'Roast directly over a gas flame (or under a hot grill), turning often, for 12–15 minutes until the skin is charred and the flesh collapses.', 'Let it rest in a covered bowl for 5 minutes, then peel off the skin and mash the flesh coarsely, discarding the stem.', 'Heat mustard oil until it just smokes, then lower the heat; cook finely chopped onion, ginger and green chilli until golden.', 'Add chopped tomato and cook for 6–8 minutes until the oil separates from the masala.', 'Fold in the mashed brinjal, season, and cook on low heat for 5 more minutes. Finish with fresh coriander and serve with hot rotis.'],
    ['बैंगन पर हल्का सरसों का तेल लगाएँ, दो चीरे लगाकर उनमें लहसुन की कतरनें भरें।', 'सीधे गैस की आँच पर बार-बार पलटते हुए 12–15 मिनट भूनें, जब तक छिलका जल जाए और गूदा नरम हो जाए।', 'ढककर 5 मिनट रखें, फिर छिलका उतारकर गूदे को मोटा-मोटा मसल लें।', 'सरसों का तेल गरम करें, आँच धीमी करके प्याज़, अदरक और हरी मिर्च सुनहरा भूनें।', 'टमाटर डालकर 6–8 मिनट तक तेल छूटने तक पकाएँ।', 'बैंगन का भरता मिलाकर 5 मिनट धीमी आँच पर पकाएँ; धनिया डालकर रोटी के साथ परोसें।']),
  R('bajra-khichdi', 'Bajra Moong Khichdi', 'बाजरा मूँग खिचड़ी', 40, 'Easy', '🌾', ['bajra', 'moong', 'ghee', 'jeera', 'turmeric', 'ginger'],
    { en: 'A warming Rajasthani winter bowl: coarse bajra and moong simmered with ginger and finished with ghee.', hi: 'राजस्थान की सर्दियों की गरमाहट: अदरक के साथ पकी मोटी बाजरा-मूँग खिचड़ी, ऊपर से घी।' },
    ['Rinse the whole bajra and moong dal, then soak them together for 2 hours (or overnight).', 'Heat ghee in a pressure cooker and crackle the jeera; add grated ginger and cook for 30 seconds.', 'Stir in turmeric, then the drained bajra and moong and toast for 2 minutes.', 'Add 4 cups of water and salt; pressure-cook for 5–6 whistles until the grains are soft and porridge-like.', 'Rest for 10 minutes before opening, then loosen with a little hot water if it has thickened too much.', 'Serve hot with a spoon of ghee, curd and a pickle of your choice.'],
    ['साबुत बाजरा और मूँग दाल को धोकर 2 घंटे (या रात भर) भिगोएँ।', 'कुकर में घी गरम करके जीरा चटकाएँ; कद्दूकस अदरक डालकर 30 सेकंड भूनें।', 'हल्दी और छना हुआ बाजरा-मूँग डालकर 2 मिनट भूनें।', '4 कप पानी और नमक डालकर 5–6 सीटी तक पकाएँ।', '10 मिनट बाद ढक्कन खोलें; गाढ़ी लगे तो थोड़ा गरम पानी मिलाएँ।', 'ऊपर से घी, दही और अचार के साथ गरम परोसें।']),
  R('banana-honey-smoothie', 'Banana Honey Smoothie', 'केला शहद स्मूदी', 5, 'Easy', '🍌', ['banana', 'milk', 'honey', 'cardamom'],
    { en: 'A five-minute breakfast drink sweetened only with raw honey and scented with cardamom.', hi: 'पाँच मिनट में तैयार नाश्ते का पेय — सिर्फ़ कच्चे शहद की मिठास और इलायची की ख़ुशबू।' },
    ['Peel two ripe bananas and slice them; freeze for 20 minutes if you like it thick and cold.', 'Crush the seeds of two green cardamom pods into a fine powder.', 'Add banana, 1½ cups chilled milk, 1 tablespoon raw honey and the cardamom to a blender.', 'Blend for 40–60 seconds until completely smooth.', 'Taste and add a little more honey if needed, then pour into two glasses and drink right away.'],
    ['दो पके केले छीलकर काट लें; गाढ़ी और ठंडी स्मूदी के लिए 20 मिनट फ़्रीज़र में रखें।', 'दो हरी इलायची के दानों को बारीक पीस लें।', 'केला, डेढ़ कप ठंडा दूध, 1 बड़ा चम्मच कच्चा शहद और इलायची ब्लेंडर में डालें।', '40–60 सेकंड तक बिल्कुल चिकना होने तक ब्लेंड करें।', 'ज़रूरत हो तो थोड़ा शहद और मिलाएँ; दो गिलासों में डालकर तुरंत पिएँ।']),
  R('mango-lassi', 'Alphonso Mango Lassi', 'अल्फांसो आम लस्सी', 5, 'Easy', '🥭', ['mango', 'curd', 'honey', 'cardamom'],
    { en: 'Thick, tangy-sweet lassi made with ripe mango pulp, fresh curd and a pinch of cardamom.', hi: 'पके आम के गूदे, ताज़ा दही और चुटकी भर इलायची से बनी गाढ़ी, खट्टी-मीठी लस्सी।' },
    ['Peel and dice one large ripe mango; you need about 1 cup of pulp.', 'Add the mango, 1½ cups thick fresh curd, 2 teaspoons honey and a pinch of cardamom to a blender.', 'Blend until silky; add a splash of cold water or ice if you prefer it thinner.', 'Taste — a very sweet mango needs no extra honey, a tart one may need another teaspoon.', 'Chill for 15 minutes, then serve in tall glasses with a little chopped mango on top.'],
    ['एक बड़ा पका आम छीलकर काट लें; लगभग 1 कप गूदा चाहिए।', 'आम, डेढ़ कप गाढ़ा ताज़ा दही, 2 चम्मच शहद और चुटकी भर इलायची ब्लेंडर में डालें।', 'मखमली होने तक ब्लेंड करें; पतली चाहिए तो ठंडा पानी या बर्फ़ डालें।', 'स्वाद देखें — बहुत मीठे आम में शहद की ज़रूरत नहीं।', '15 मिनट ठंडा करें और ऊपर कटे आम से सजाकर ऊँचे गिलासों में परोसें।']),
];

// category + the extra detail shown on each recipe card (servings, quantities, chef's tip, why organic matters here)
export const RECIPE_CATS = { Breakfast: 'नाश्ता', Curries: 'सब्ज़ी-करी', 'Dal & Rice': 'दाल-चावल', Drinks: 'पेय' };
const EXTRA = {
  'palak-paneer': { cat: 'Curries', diet: 'Vegetarian', serves: 3, qty: { spinach: '2 bunches (about 400 g)', paneer: '200 g', onion: '1 large', tomato: '2 medium', ginger: '1 inch', garlic: '4 cloves', ghee: '2 tbsp' }, tip: 'Plunge the blanched spinach into ice water before blending — it keeps the gravy a vivid green.', why: 'Leafy greens hold the most pesticide residue, so spinach is one of the best things to buy organic.' },
  'aloo-gobi': { cat: 'Curries', diet: 'Vegan', serves: 3, qty: { potato: '3 medium', cauliflower: '1 small head', onion: '1 medium', tomato: '1 large', turmeric: '½ tsp', jeera: '1 tsp', chilli: '2' }, tip: 'Do not add water — the vegetables steam in their own moisture, which keeps the flavour concentrated.', why: 'Hill-grown organic potatoes keep their skins firm, so they hold their shape in a dry sabzi.' },
  'dal-tadka': { cat: 'Dal & Rice', diet: 'Vegetarian', serves: 4, qty: { dal: '1 cup', onion: '1 medium', tomato: '2 medium', garlic: '5 cloves', jeera: '1 tsp', ghee: '2 tbsp', turmeric: '½ tsp' }, tip: 'Make the tadka last and pour it sizzling over the dal — it should hiss when it lands.', why: 'Organic toor dal is polished less, so it cooks soft with a nuttier flavour.' },
  'rajma-chawal': { cat: 'Dal & Rice', diet: 'Vegetarian', serves: 4, qty: { rajma: '1 cup (soaked overnight)', rice: '1½ cups basmati', onion: '2 medium', tomato: '3 medium', ginger: '1 inch', garlic: '6 cloves', ghee: '2 tbsp' }, tip: 'Mash a few rajma beans against the side of the pot — they thicken the gravy naturally, no cream needed.', why: 'Himachali rajma is rain-fed and grown without chemical fertiliser; it cooks creamier than most.' },
  'ragi-dosa': { cat: 'Breakfast', diet: 'Vegetarian', serves: 2, qty: { ragi: '1 cup', curd: '½ cup', onion: '1 small', chilli: '1', carrot: '1 small' }, tip: 'The batter should pour like thin buttermilk; thick batter gives a soft dosa instead of a crisp one.', why: 'Ragi is among the most calcium-rich grains and needs far less water to grow than rice.' },
  'kanda-poha': { cat: 'Breakfast', diet: 'Vegan', serves: 2, qty: { poha: '2 cups thick poha', onion: '1 large', potato: '1 small', peas: '¼ cup', chilli: '1', turmeric: '¼ tsp' }, tip: 'Rinse the poha only until it softens — it keeps swelling as it rests, and over-soaking makes it mushy.', why: 'Organic poha is flattened from unpolished paddy, so it keeps more fibre.' },
  'moong-khichdi': { cat: 'Dal & Rice', diet: 'Vegetarian', serves: 3, qty: { rice: '½ cup', moong: '½ cup', ghee: '1 tbsp', jeera: '1 tsp', turmeric: '¼ tsp', carrot: '1 small' }, tip: 'Use a 1:1 rice-to-dal ratio and 4 cups of water for a porridge-soft khichdi that is easy on the stomach.', why: 'Split moong is the gentlest dal to digest — a good first meal after being unwell.' },
  'egg-bhurji': { cat: 'Breakfast', diet: 'Eggetarian', serves: 2, qty: { egg: '4', onion: '1 medium', tomato: '1 medium', chilli: '1', turmeric: '¼ tsp' }, tip: 'Take the pan off the heat a moment before the eggs look done — residual heat finishes them soft.', why: 'Eggs from free-range hens raised on organic feed have richer yolks.' },
  'baingan-bharta': { cat: 'Curries', diet: 'Vegan', serves: 3, qty: { brinjal: '1 large (about 500 g)', onion: '2 medium', tomato: '2 medium', garlic: '6 cloves', ginger: '1 inch', chilli: '2', mustoil: '3 tbsp' }, tip: 'Choose a heavy brinjal with glossy skin; the fewer the seeds, the sweeter the bharta.', why: 'Brinjal is regularly sprayed in conventional farms — organic is worth it when you eat the whole flesh.' },
  'bajra-khichdi': { cat: 'Dal & Rice', diet: 'Vegetarian', serves: 3, qty: { bajra: '¾ cup whole bajra', moong: '¼ cup', ghee: '1 tbsp', jeera: '1 tsp', turmeric: '¼ tsp', ginger: '1 inch' }, tip: 'Soaking is not optional — whole bajra is tough and needs the 2 hours to cook evenly.', why: 'Bajra thrives in dry land on rain alone, so it is one of the lowest-water grains you can eat.' },
  'banana-honey-smoothie': { cat: 'Drinks', diet: 'Vegetarian', serves: 2, qty: { banana: '2 ripe', milk: '1½ cups', honey: '1 tbsp', cardamom: '2 pods' }, tip: 'Freckled, spotty bananas are sweetest — you may need almost no honey at all.', why: 'Raw, unheated honey keeps its natural enzymes; never boil it or add it to hot drinks.' },
  'mango-lassi': { cat: 'Drinks', diet: 'Vegetarian', serves: 2, qty: { mango: '1 large ripe', curd: '1½ cups', honey: '2 tsp', cardamom: '1 pinch' }, tip: 'Hang the curd in muslin for 20 minutes first if you like a spoonable, extra-thick lassi.', why: 'Tree-ripened organic Alphonso is sweet enough that no sugar is needed.' },
};
export const RECIPES = BASE_RECIPES.map((r) => ({ ...r, ...EXTRA[r.id] }));

const DAY = 864e5;
const CLUB_SEED = [
  { id: 'c1', pid: 'rice', title: { en: 'Basmati Bulk Club', hi: 'बासमती बल्क क्लब' }, area: 'Model Town, Jalandhar', host: 'Simran K.', target: 25, members: 19, price: 138, days: 6 },
  { id: 'c2', pid: 'ghee', title: { en: 'Bilona Ghee Circle', hi: 'बिलोना घी सर्कल' }, area: 'Koramangala, Bengaluru', host: 'Arjun M.', target: 15, members: 15, price: 980, days: 2 },
  { id: 'c3', pid: 'mango', title: { en: 'Alphonso Dozen Drop', hi: 'अल्फांसो दर्जन ड्रॉप' }, area: 'Bandra West, Mumbai', host: 'Neha S.', target: 40, members: 33, price: 749, days: 4 },
  { id: 'c4', pid: 'ragi', title: { en: 'Millet Mornings', hi: 'मिलेट मॉर्निंग्स' }, area: 'Kothrud, Pune', host: 'Vaishali P.', target: 20, members: 8, price: 69, days: 9 },
  { id: 'c5', pid: 'milk', title: { en: 'A2 Milk Society', hi: 'A2 दूध सोसाइटी' }, area: 'Sector 17, Chandigarh', host: 'Rajinder S.', target: 30, members: 22, price: 68, days: 5 },
  { id: 'c6', pid: 'honey', title: { en: 'Himalayan Honey Circle', hi: 'हिमालयन शहद सर्कल' }, area: 'Hauz Khas, New Delhi', host: 'Tanya G.', target: 18, members: 10, price: 330, days: 7 },
];
// every club has a capacity (target), a closing date and a lifecycle status: open → filled / success / failed
export const CLUBS = CLUB_SEED.map((c) => ({ ...c, closesAt: Date.now() + c.days * DAY, status: 'open' }));

const BASE_ARTICLES = [
  { id: 'why-organic', cat: { en: 'Healthy Eating', hi: 'स्वस्थ आहार' }, min: 5, g: ['#CFE3B4', '#4F8F5E'], emoji: '🌱',
    title: { en: 'Why organic is more than a label', hi: 'जैविक सिर्फ़ एक लेबल नहीं है' },
    excerpt: { en: 'What "organic" really guarantees on your plate — and what it does not.', hi: '"जैविक" आपकी थाली में असल में क्या गारंटी देता है — और क्या नहीं।' },
    body: { en: ['Organic farming avoids synthetic pesticides and chemical fertilisers, relying instead on compost, crop rotation and natural pest control. For the consumer, that means fewer pesticide residues on the food you eat every day.', 'Organic does not automatically mean "more nutritious", and honest brands say so. What it does guarantee is a system that protects soil life, pollinators and the farmers who handle the crop daily.', 'Look for certifications such as India Organic (NPOP) or PGS-India, and prefer sellers who tell you the farm, the village and the farmer. Traceability is the real quality mark.'],
      hi: ['जैविक खेती में कृत्रिम कीटनाशकों और रासायनिक खाद की जगह कम्पोस्ट, फ़सल चक्र और प्राकृतिक कीट-नियंत्रण अपनाया जाता है। उपभोक्ता के लिए इसका मतलब है रोज़ खाए जाने वाले भोजन में कीटनाशकों के अंश कम।', 'जैविक का मतलब अपने-आप "ज़्यादा पौष्टिक" नहीं होता, और ईमानदार ब्रांड यह मानते हैं। हाँ, यह मिट्टी के जीवन, परागण करने वाले कीटों और रोज़ फ़सल संभालने वाले किसानों की सुरक्षा ज़रूर करता है।', 'India Organic (NPOP) या PGS-India जैसे प्रमाणन देखें, और उन विक्रेताओं को चुनें जो खेत, गाँव और किसान का नाम बताते हैं। पारदर्शिता ही असली गुणवत्ता है।'] } },
  { id: 'millets', cat: { en: 'Sustainable Agriculture', hi: 'टिकाऊ खेती' }, min: 6, g: ['#F3E4C2', '#C98E3B'], emoji: '🌾',
    title: { en: 'The millet comeback: ancient grains for a thirsty planet', hi: 'मिलेट की वापसी: प्यासी धरती के लिए प्राचीन अनाज' },
    excerpt: { en: 'Ragi, bajra and jowar need far less water than rice — and they are delicious.', hi: 'रागी, बाजरा और ज्वार को चावल से बहुत कम पानी चाहिए — और ये स्वादिष्ट भी हैं।' },
    body: { en: ['India championed the International Year of Millets in 2023, and for good reason. Millets are hardy, rain-fed crops that grow on poor soils with a fraction of the water that paddy demands.', 'Ragi brings calcium and iron, bajra keeps you full through a cold Rajasthan winter, and jowar is naturally gluten-free. Rediscovering them also supports smallholder farmers in dry regions.', 'Start simple: swap one meal a week — ragi dosa for breakfast, bajra roti with white butter for dinner.'],
      hi: ['2023 को अंतर्राष्ट्रीय मिलेट वर्ष बनाने में भारत की अहम भूमिका रही। मिलेट मज़बूत, वर्षा-आधारित फ़सलें हैं जो कमज़ोर मिट्टी में धान की तुलना में बहुत कम पानी से उगती हैं।', 'रागी में कैल्शियम और आयरन है, बाजरा राजस्थान की सर्दी में देर तक पेट भरा रखता है, और ज्वार स्वाभाविक रूप से ग्लूटेन-मुक्त है। इन्हें अपनाने से सूखे इलाक़ों के छोटे किसानों को भी सहारा मिलता है।', 'शुरुआत आसान रखें: हफ़्ते में एक भोजन बदलें — नाश्ते में रागी डोसा, रात में सफ़ेद मक्खन के साथ बाजरे की रोटी।'] } },
  { id: 'label-reading', cat: { en: 'Healthy Eating', hi: 'स्वस्थ आहार' }, min: 4, g: ['#FFE0B0', '#E2774A'], emoji: '🔍',
    title: { en: 'How to read a food label like a farmer', hi: 'किसान की नज़र से फ़ूड लेबल कैसे पढ़ें' },
    excerpt: { en: 'Five minutes of label-reading can change your entire grocery basket.', hi: 'पाँच मिनट लेबल पढ़ना आपकी पूरी ख़रीदारी बदल सकता है।' },
    body: { en: ['Ingredients are listed by weight — the first three tell you what the product mostly is. If sugar, refined flour or palm oil leads the list, the front-of-pack claims matter much less.', 'Be wary of long chemical names and numbers you cannot pronounce. The shorter the list, the closer it usually is to real food.', 'Check packing and "best before" dates, and ask where it was grown. A good seller will answer in one line.'],
      hi: ['सामग्री वज़न के क्रम में लिखी होती है — पहली तीन चीज़ें बताती हैं कि उत्पाद असल में क्या है। अगर चीनी, मैदा या पाम ऑयल सबसे आगे हैं, तो पैकेट के आगे के दावे कम मायने रखते हैं।', 'लंबे रासायनिक नामों और नंबरों से सावधान रहें। सूची जितनी छोटी, भोजन उतना असली।', 'पैकिंग और "बेस्ट बिफ़ोर" तारीख़ देखें, और पूछें कि यह कहाँ उगा है। अच्छा विक्रेता एक पंक्ति में जवाब देगा।'] } },
  { id: 'chemical-farming', cat: { en: 'Environment', hi: 'पर्यावरण' }, min: 7, g: ['#D6E3EE', '#4D7FA0'], emoji: '💧',
    title: { en: 'The hidden cost of conventional farming', hi: 'पारंपरिक रासायनिक खेती की छिपी क़ीमत' },
    excerpt: { en: 'From falling groundwater in Punjab to soil that has forgotten how to breathe.', hi: 'पंजाब में गिरते भूजल से लेकर उस मिट्टी तक जो साँस लेना भूल गई है।' },
    body: { en: ['The Green Revolution fed a growing nation, but intensive paddy-wheat cycles and heavy fertiliser use have come at a price. Groundwater tables across parts of Punjab and Haryana have been falling for years.', 'Excess nitrogen runs into rivers and wells, and repeated chemical inputs reduce soil organic carbon — the very thing that holds water and nutrients.', 'Natural and organic methods rebuild that carbon with compost, cover crops and diversified rotations. The shift is slow, but farmers who make it often cut input costs.'],
      hi: ['हरित क्रांति ने बढ़ती आबादी का पेट भरा, लेकिन धान-गेहूँ के सघन चक्र और भारी रासायनिक खाद की क़ीमत भी चुकानी पड़ी। पंजाब और हरियाणा के कई हिस्सों में भूजल स्तर बरसों से गिर रहा है।', 'अतिरिक्त नाइट्रोजन नदियों और कुओं में पहुँचती है, और बार-बार रसायन डालने से मिट्टी का जैविक कार्बन घटता है — जो पानी और पोषक तत्व थामता है।', 'प्राकृतिक और जैविक तरीक़े कम्पोस्ट, आवरण फ़सलों और विविध फ़सल चक्र से वह कार्बन लौटाते हैं। बदलाव धीमा है, पर अपनाने वाले किसान अक्सर लागत घटा लेते हैं।'] } },
  { id: 'plastic-free', cat: { en: 'Environment', hi: 'पर्यावरण' }, min: 5, g: ['#E7E1CC', '#8A7A4A'], emoji: '♻️',
    title: { en: 'A plastic-free Indian kitchen, one jar at a time', hi: 'प्लास्टिक-मुक्त भारतीय रसोई, एक-एक जार से' },
    excerpt: { en: 'Our grandmothers did it with steel dabbas and cloth — here is how to bring it back.', hi: 'हमारी दादी-नानी स्टील के डिब्बों और कपड़े से यह करती थीं — इसे वापस कैसे लाएँ।' },
    body: { en: ['Start with storage: steel and glass containers for dal, rice and spices, muslin bags for vegetables, and a jute bag for the weekly shop.', 'At Prakriti we pack in jute, banana-leaf wraps, paper-pulp trays and returnable glass jars. Every kilo we keep out of the waste stream is counted on our live impact meter.', 'Small habits compound: refuse the carry bag, return the jar, compost the peels. That is how a neighbourhood changes.'],
      hi: ['शुरुआत भंडारण से करें: दाल, चावल, मसालों के लिए स्टील-काँच के डिब्बे, सब्ज़ियों के लिए मलमल की थैलियाँ और साप्ताहिक ख़रीदारी के लिए जूट का थैला।', 'प्रकृति में हम जूट, केले के पत्ते, पेपर-पल्प ट्रे और लौटाए जा सकने वाले काँच के जार में पैक करते हैं। कचरे से बचाया हर किलो हमारे लाइव इम्पैक्ट मीटर में गिना जाता है।', 'छोटी आदतें जुड़ती जाती हैं: कैरी बैग मना करें, जार लौटाएँ, छिलकों की खाद बनाएँ। मोहल्ले ऐसे ही बदलते हैं।'] } },
];
// long-form body (see data/longform.js); read time is derived from the word count
export const ARTICLES = BASE_ARTICLES.map((a) => { const sections = SECTIONS[a.id] || []; const words = sections.reduce((n, x) => n + x.p.join(' ').split(/\s+/).length, 0); return { ...a, sections, min: Math.max(a.min, Math.round(words / 200)) }; });

export const QUIZ = [
  { q: { en: 'Which Indian state was declared the first fully organic state in 2016?', hi: 'किस भारतीय राज्य को 2016 में पहला पूर्णतः जैविक राज्य घोषित किया गया?' }, o: ['Kerala', 'Sikkim', 'Punjab', 'Goa'], a: 1 },
  { q: { en: 'Which grain needs the least water?', hi: 'किस अनाज को सबसे कम पानी चाहिए?' }, o: { en: ['Paddy', 'Sugarcane', 'Bajra', 'Wheat'], hi: ['धान', 'गन्ना', 'बाजरा', 'गेहूँ'] }, a: 2 },
  { q: { en: 'What does composting turn kitchen waste into?', hi: 'कम्पोस्टिंग रसोई के कचरे को क्या बनाती है?' }, o: { en: ['Plastic', 'Nutrient-rich soil', 'Fuel oil', 'Cement'], hi: ['प्लास्टिक', 'पोषक मिट्टी', 'ईंधन तेल', 'सीमेंट'] }, a: 1 },
  { q: { en: 'Which millet is especially rich in calcium?', hi: 'कौन-सा मिलेट कैल्शियम से विशेष रूप से भरपूर है?' }, o: { en: ['Ragi', 'Maize', 'Rice', 'Oats'], hi: ['रागी', 'मक्का', 'चावल', 'जई'] }, a: 0 },
  { q: { en: 'Best swap to cut plastic at the grocery store?', hi: 'किराने पर प्लास्टिक घटाने का सबसे अच्छा बदलाव?' }, o: { en: ['More cling film', 'Carry a jute bag', 'Double-bag everything', 'Buy pre-cut fruit'], hi: ['ज़्यादा क्लिंग फ़िल्म', 'जूट का थैला साथ रखना', 'हर चीज़ दो थैलों में', 'कटे फल ख़रीदना'] }, a: 1 },
];
export const WHEEL = [
  { id: 'p5', label: '5% OFF', type: 'percent', value: 5, w: 20, color: '#F2A93B' },
  { id: 'f50', label: '₹50 OFF', type: 'flat', value: 50, w: 20, color: '#0F3D2A' },
  { id: 'ship', label: 'FREE DELIVERY', type: 'ship', value: 0, w: 16, color: '#D9482B' },
  { id: 'p10', label: '10% OFF', type: 'percent', value: 10, w: 14, color: '#2F6B45' },
  { id: 'pts', label: '+100 POINTS', type: 'points', value: 100, w: 14, color: '#F2A93B' },
  { id: 'f100', label: '₹100 OFF', type: 'flat', value: 100, w: 6, color: '#4B1F6F' },
  { id: 'none', label: 'TRY AGAIN', type: 'none', value: 0, w: 6, color: '#7a8a7f' },
  { id: 'p15', label: '15% OFF', type: 'percent', value: 15, w: 4, color: '#D9482B' },
];
