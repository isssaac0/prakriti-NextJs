export const CATS = [
  { id: 'veg', en: 'Vegetables', hi: 'सब्ज़ियाँ', emoji: '🥬' },
  { id: 'fruit', en: 'Fruits', hi: 'फल', emoji: '🥭' },
  { id: 'dairy', en: 'Dairy & Eggs', hi: 'डेयरी व अंडे', emoji: '🥛' },
  { id: 'grain', en: 'Grains & Millets', hi: 'अनाज व मोटे अनाज', emoji: '🌾' },
  { id: 'pulse', en: 'Pulses', hi: 'दालें', emoji: '🫘' },
  { id: 'spice', en: 'Spices', hi: 'मसाले', emoji: '🌶️' },
  { id: 'pantry', en: 'Pantry', hi: 'रसोई भंडार', emoji: '🍯' },
  { id: 'bakery', en: 'Bakery', hi: 'बेकरी', emoji: '🍞' },
];
export const FARM_PRODUCE = {
  veg: ['Desi Tomatoes', 'Pahadi Potatoes', 'Red Onions', 'Organic Brinjal (Baingan)', 'Palak (Spinach)', 'Red Carrots (Gajar)', 'Cauliflower (Gobhi)', 'Green Peas (Matar)', 'Bhindi (Okra)', 'Lauki (Bottle Gourd)', 'Karela (Bitter Gourd)', 'Green Chillies', 'Ginger (Adrak)', 'Garlic (Lahsun)', 'Pumpkin', 'Moringa (Drumstick)'],
  fruit: ['Alphonso Mangoes', 'Kinnaur Apples', 'Nendran Bananas', 'Nagpur Oranges', 'Nashik Grapes', 'Kagzi Lemons', 'Guava (Amrood)', 'Pomegranate (Anar)', 'Papaya', 'Amla', 'Litchi', 'Coconut'],
  dairy: ['A2 Desi Cow Milk', 'Matka Curd', 'Fresh Paneer', 'Bilona Cow Ghee', 'Free-range Desi Eggs', 'Desi Butter'],
  grain: ['Sharbati Whole Wheat', 'Aged Basmati Rice', 'Ragi (Finger Millet)', 'Bajra (Pearl Millet)', 'Jowar (Sorghum)', 'Red Poha', 'Foxtail Millet', 'Amaranth (Rajgira)', 'Maize'],
  pulse: ['Toor Dal', 'Chitra Rajma', 'Moong Dal', 'Urad Dal', 'Masoor Dal', 'Kala Chana', 'Kabuli Chana'],
  spice: ['Lakadong Turmeric', 'Sikkim Large Cardamom', 'Wayanad Black Pepper', 'Cumin Seeds (Jeera)', 'Coriander Seeds', 'Mustard Seeds', 'Kashmiri Saffron', 'Cinnamon', 'Cloves', 'Red Chillies'],
  pantry: ['Wild Himalayan Honey', 'Organic Jaggery (Gud)', 'Kachi Ghani Mustard Oil', 'Cold-Pressed Groundnut Oil', 'Coconut Oil', 'Sesame Seeds (Til)', 'Makhana'],
};
export const CAT_STYLE = {
  veg: ['#D8EAC0', '#8DBE6E'], fruit: ['#FFE0B0', '#F2A55C'], dairy: ['#FFF3D2', '#F2D79A'],
  grain: ['#F3E4C2', '#D6B473'], pulse: ['#F4D9B6', '#C48A52'], spice: ['#F9CFAE', '#E2774A'],
  pantry: ['#FCEBB0', '#E8B547'], bakery: ['#F4E0C6', '#CFA06A'],
};

export const SELLERS = [
  { id: 's1', name: 'Kheti Naturals', owner: 'Harpreet Kaur', city: 'Jalandhar', state: 'Punjab', since: 2019, rating: 4.8, count: 312, hue: '#8DBE6E', bio: { en: 'Third-generation Punjab farmers growing chemical-free vegetables, wheat and eggs on 60 acres near Jalandhar.', hi: 'जालंधर के पास 60 एकड़ में रसायन-मुक्त सब्ज़ी, गेहूँ और अंडे उगाने वाले तीसरी पीढ़ी के पंजाबी किसान।' } },
  { id: 's2', name: 'Himalayan Harvest Co.', owner: 'Rohit Thakur', city: 'Kangra', state: 'Himachal Pradesh', since: 2018, rating: 4.7, count: 241, hue: '#7FB2C9', bio: { en: 'Apples, rajma and wild honey gathered from terraced farms across the Dhauladhar foothills.', hi: 'धौलाधार की तलहटी के सीढ़ीदार खेतों से सेब, राजमा और जंगली शहद।' } },
  { id: 's3', name: 'Malabar Spice Trails', owner: 'Anjali Nair', city: 'Wayanad', state: 'Kerala', since: 2017, rating: 4.9, count: 428, hue: '#C9A25A', bio: { en: 'Shade-grown pepper and nendran bananas from small Wayanad estates, sun-dried the traditional way.', hi: 'वायनाड के छोटे बागानों से छाँव में उगी काली मिर्च और नेंद्रन केले, पारंपरिक धूप-सुखाई विधि से।' } },
  { id: 's4', name: 'Sahyadri Organics', owner: 'Ramesh Patil', city: 'Nashik', state: 'Maharashtra', since: 2020, rating: 4.6, count: 187, hue: '#B472C4', bio: { en: 'Grapes, onions and Alphonso mangoes from a farmer collective of 140 families in the Sahyadri belt.', hi: 'सह्याद्रि क्षेत्र के 140 परिवारों के किसान समूह से अंगूर, प्याज़ और अल्फांसो आम।' } },
  { id: 's5', name: 'Desi Dairy Dhara', owner: 'Kiran Desai', city: 'Anand', state: 'Gujarat', since: 2016, rating: 4.8, count: 366, hue: '#F2D79A', bio: { en: 'Gir and Sahiwal cow dairy — A2 milk, matka curd, paneer and hand-churned bilona ghee.', hi: 'गिर और साहीवाल गायों की डेयरी — A2 दूध, मटका दही, पनीर और हाथ से बिलोया घी।' } },
  { id: 's6', name: 'Coorg Estate Co.', owner: 'Deepa Ponnappa', city: 'Madikeri', state: 'Karnataka', since: 2021, rating: 4.7, count: 129, hue: '#6FA37F', bio: { en: 'Ragi, chillies and small-batch millet bakes from Kodagu hills.', hi: 'कोडागु की पहाड़ियों से रागी, मिर्च और छोटे बैच की मिलेट बेकरी।' } },
  { id: 's7', name: 'Thar Millet Collective', owner: 'Mohan Ram Bishnoi', city: 'Jodhpur', state: 'Rajasthan', since: 2019, rating: 4.5, count: 98, hue: '#E0A86A', bio: { en: 'Rain-fed bajra, dals and cumin grown by Bishnoi farming families in the Thar.', hi: 'थार में बिश्नोई किसान परिवारों द्वारा वर्षा-आधारित बाजरा, दालें और जीरा।' } },
  { id: 's8', name: 'Sikkim Pure', owner: 'Tsering Bhutia', city: 'Gangtok', state: 'Sikkim', since: 2016, rating: 4.8, count: 205, hue: '#D9784C', bio: { en: "From India's first fully organic state — large cardamom and Lakadong turmeric.", hi: 'भारत के पहले पूर्णतः जैविक राज्य से — बड़ी इलायची और लाकाडोंग हल्दी।' } },
];

export const FARMERS = [
  { id: 'f1', name: 'Gurmeet Singh', village: 'Phagwara', state: 'Punjab', acres: 18, crops: 'Wheat, Rice, Potato, Peas', rating: 4.8, count: 96, since: 2019, hue: '#E0B050', bio: { en: 'Third-generation wheat and basmati farmer near Phagwara. Zero chemical sprays for 6 seasons.', hi: 'फगवाड़ा के पास गेहूँ और बासमती के तीसरी पीढ़ी के किसान। 6 मौसमों से रासायनिक छिड़काव नहीं।' } },
  { id: 'f2', name: 'Lakshmi Devi', village: 'Meppadi, Wayanad', state: 'Kerala', acres: 6, crops: 'Pepper, Banana', rating: 4.9, count: 58, since: 2018, hue: '#C9A25A', bio: { en: 'Shade-grown pepper and nendran bananas on a 6-acre family estate.', hi: '6 एकड़ के पारिवारिक बागान में छाँव में उगी काली मिर्च और नेंद्रन केले।' } },
  { id: 'f3', name: 'Ramesh Patil', village: 'Pimpalgaon, Nashik', state: 'Maharashtra', acres: 22, crops: 'Grapes, Onion, Mango', rating: 4.6, count: 74, since: 2020, hue: '#B472C4', bio: { en: 'Grape and onion grower, leader of a 140-family farmer collective in Nashik.', hi: 'अंगूर और प्याज़ उत्पादक, नासिक के 140 परिवारों के किसान समूह के प्रमुख।' } },
  { id: 'f4', name: 'Pema Lepcha', village: 'Pelling', state: 'Sikkim', acres: 4, crops: 'Cardamom, Ginger, Turmeric', rating: 4.8, count: 41, since: 2017, hue: '#D9784C', bio: { en: 'Large-cardamom farmer from West Sikkim, certified organic since 2016.', hi: 'पश्चिम सिक्किम के बड़ी इलायची किसान, 2016 से जैविक प्रमाणित।' } },
  { id: 'f5', name: 'Mohan Ram Bishnoi', village: 'Osian, Jodhpur', state: 'Rajasthan', acres: 30, crops: 'Bajra, Moong, Toor, Jeera', rating: 4.5, count: 63, since: 2019, hue: '#E0A86A', bio: { en: 'Rain-fed millet and pulse farmer from a Bishnoi community known for conservation.', hi: 'संरक्षण के लिए प्रसिद्ध बिश्नोई समुदाय के वर्षा-आधारित मोटे अनाज व दाल किसान।' } },
  { id: 'f6', name: 'Hari Singh Thakur', village: 'Palampur, Kangra', state: 'Himachal Pradesh', acres: 9, crops: 'Apple, Rajma, Honey', rating: 4.7, count: 52, since: 2018, hue: '#7FB2C9', bio: { en: 'Terrace farmer and beekeeper in the Dhauladhar foothills.', hi: 'धौलाधार की तलहटी के सीढ़ीदार खेतों के किसान और मधुमक्खी पालक।' } },
  { id: 'f7', name: 'Bhavesh Patel', village: 'Anand', state: 'Gujarat', acres: 12, crops: 'Ghee (Gir cows)', rating: 4.8, count: 88, since: 2016, hue: '#F2D79A', bio: { en: 'Gir cow dairy farmer making bilona ghee in small batches.', hi: 'गिर गायों के डेयरी किसान, छोटे बैच में बिलोना घी बनाते हैं।' } },
  { id: 'f8', name: 'Raju Gowda', village: 'Madikeri, Kodagu', state: 'Karnataka', acres: 8, crops: 'Ragi, Chillies', rating: 4.6, count: 37, since: 2021, hue: '#6FA37F', bio: { en: 'Ragi and chilli farmer from the Kodagu hills.', hi: 'कोडागु की पहाड़ियों के रागी और मिर्च किसान।' } },
];

// Farmer-direct offers: lower price, but a Minimum Order Quantity (MOQ, counted in the product\'s own unit).
export const FARMER_OFFERS = {
  atta: { fid: 'f1', price: 48, moq: 25, days: '3–5' }, rice: { fid: 'f1', price: 128, moq: 25, days: '3–5' },
  potato: { fid: 'f1', price: 38, moq: 20, days: '3–5' }, peas: { fid: 'f1', price: 72, moq: 10, days: '3–5' },
  pepper: { fid: 'f2', price: 250, moq: 8, days: '5–7' }, banana: { fid: 'f2', price: 62, moq: 10, days: '4–6' },
  onion: { fid: 'f3', price: 30, moq: 25, days: '3–5' }, grapes: { fid: 'f3', price: 95, moq: 10, days: '3–5' }, mango: { fid: 'f3', price: 680, moq: 5, days: '3–5' },
  ginger: { fid: 'f4', price: 90, moq: 10, days: '5–7' }, cardamom: { fid: 'f4', price: 175, moq: 10, days: '5–7' }, turmeric: { fid: 'f4', price: 120, moq: 8, days: '5–7' },
  bajra: { fid: 'f5', price: 44, moq: 25, days: '4–6' }, moong: { fid: 'f5', price: 112, moq: 10, days: '4–6' }, toor: { fid: 'f5', price: 132, moq: 10, days: '4–6' }, jeera: { fid: 'f5', price: 100, moq: 8, days: '4–6' },
  apple: { fid: 'f6', price: 150, moq: 20, days: '4–6' }, rajma: { fid: 'f6', price: 140, moq: 10, days: '4–6' }, honey: { fid: 'f6', price: 290, moq: 4, days: '4–6' },
  ghee: { fid: 'f7', price: 880, moq: 3, days: '3–5' },
  ragi: { fid: 'f8', price: 62, moq: 20, days: '4–6' }, chilli: { fid: 'f8', price: 60, moq: 10, days: '4–6' },
};
Object.values(FARMER_OFFERS).forEach((o) => (o.active = true));

const P = (id, en, hi, cat, price, unit, emoji, seller, origin, tags, rating, stock, badge) =>
  ({ id, en, hi, cat, price, unit, emoji, seller, origin, tags, rating, stock, badge, featured: false });

export const PRODUCTS = [
  P('tomato', 'Desi Tomatoes', 'देसी टमाटर', 'veg', 48, 'kg', '🍅', 's1', 'Jalandhar, Punjab', ['tomato'], 4.7, 120, 'Bestseller'),
  P('spinach', 'Palak (Spinach)', 'पालक', 'veg', 30, 'bunch', '🥬', 's1', 'Phagwara, Punjab', ['spinach'], 4.8, 80),
  P('onion', 'Red Onions', 'लाल प्याज़', 'veg', 42, 'kg', '🧅', 's4', 'Nashik, Maharashtra', ['onion'], 4.6, 200),
  P('potato', 'Pahadi Potatoes', 'पहाड़ी आलू', 'veg', 54, 'kg', '🥔', 's2', 'Shimla, Himachal Pradesh', ['potato'], 4.7, 150),
  P('carrot', 'Gajar (Red Carrots)', 'लाल गाजर', 'veg', 58, 'kg', '🥕', 's1', 'Ludhiana, Punjab', ['carrot'], 4.8, 90, 'Winter pick'),
  P('brinjal', 'Baingan (Brinjal)', 'बैंगन', 'veg', 46, 'kg', '🍆', 's4', 'Pune, Maharashtra', ['brinjal'], 4.5, 70),
  P('cauli', 'Phool Gobhi (Cauliflower)', 'फूलगोभी', 'veg', 52, 'pc', '🥦', 's1', 'Jalandhar, Punjab', ['cauliflower'], 4.6, 60),
  P('peas', 'Matar (Green Peas)', 'हरी मटर', 'veg', 96, 'kg', '🌱', 's1', 'Phagwara, Punjab', ['peas'], 4.7, 55),
  P('chilli', 'Hari Mirch (Green Chillies)', 'हरी मिर्च', 'veg', 90, 'kg', '🌶️', 's6', 'Guntur, Andhra Pradesh', ['chilli'], 4.5, 40),
  P('ginger', 'Adrak (Ginger)', 'अदरक', 'veg', 120, 'kg', '🫚', 's8', 'Pelling, Sikkim', ['ginger'], 4.8, 45),
  P('garlic', 'Lahsun (Garlic)', 'लहसुन', 'veg', 180, 'kg', '🧄', 's7', 'Ratlam, Madhya Pradesh', ['garlic'], 4.6, 50),
  P('basket', 'Seasonal Veg Basket (2 kg)', 'मौसमी सब्ज़ी टोकरी', 'veg', 199, 'basket', '🧺', 's1', 'Jalandhar, Punjab', [], 4.9, 100, 'Subscribe & save'),
  P('mango', 'Alphonso Mangoes', 'अल्फांसो आम', 'fruit', 899, 'dozen', '🥭', 's4', 'Ratnagiri, Maharashtra', [], 4.9, 35, 'Seasonal'),
  P('apple', 'Kinnaur Apples', 'किन्नौर सेब', 'fruit', 210, 'kg', '🍎', 's2', 'Kinnaur, Himachal Pradesh', [], 4.8, 70),
  P('banana', 'Nendran Bananas', 'नेंद्रन केला', 'fruit', 85, 'dozen', '🍌', 's3', 'Wayanad, Kerala', [], 4.7, 90),
  P('orange', 'Nagpur Oranges', 'नागपुर संतरे', 'fruit', 95, 'kg', '🍊', 's4', 'Nagpur, Maharashtra', [], 4.6, 110),
  P('grapes', 'Nashik Grapes', 'नासिक अंगूर', 'fruit', 130, 'kg', '🍇', 's4', 'Nashik, Maharashtra', [], 4.7, 65),
  P('lemon', 'Kagzi Lemons', 'कागज़ी नींबू', 'fruit', 110, 'kg', '🍋', 's1', 'Hoshiarpur, Punjab', [], 4.5, 60),
  P('milk', 'A2 Desi Cow Milk', 'A2 देसी गाय का दूध', 'dairy', 78, 'litre', '🥛', 's5', 'Anand, Gujarat', ['milk'], 4.8, 300, 'Daily fresh'),
  P('curd', 'Matka Curd', 'मटका दही', 'dairy', 64, '500 g', '🥣', 's5', 'Anand, Gujarat', ['curd'], 4.7, 120),
  P('paneer', 'Fresh Paneer', 'ताज़ा पनीर', 'dairy', 420, 'kg', '🧀', 's5', 'Anand, Gujarat', ['paneer'], 4.8, 40),
  P('ghee', 'Bilona Cow Ghee', 'बिलोना गाय का घी', 'dairy', 1150, 'kg', '🧈', 's5', 'Anand, Gujarat', ['ghee'], 4.9, 50, 'Hand-churned'),
  P('eggs', 'Free-range Desi Eggs', 'देसी अंडे', 'dairy', 120, 'dozen', '🥚', 's1', 'Jalandhar, Punjab', ['egg'], 4.7, 100),
  P('atta', 'Sharbati Whole Wheat Atta', 'शरबती गेहूँ आटा', 'grain', 62, 'kg', '🌾', 's1', 'Phagwara, Punjab', ['atta'], 4.8, 250),
  P('rice', 'Aged Basmati Rice', 'पुराना बासमती चावल', 'grain', 165, 'kg', '🍚', 's1', 'Amritsar, Punjab', ['rice'], 4.8, 180),
  P('ragi', 'Ragi (Finger Millet) Flour', 'रागी आटा', 'grain', 88, 'kg', '🌾', 's6', 'Madikeri, Karnataka', ['ragi'], 4.7, 90, 'Millet'),
  P('bajra', 'Bajra (Pearl Millet)', 'बाजरा', 'grain', 64, 'kg', '🌾', 's7', 'Jodhpur, Rajasthan', [], 4.5, 120, 'Millet'),
  P('poha', 'Red Poha', 'लाल पोहा', 'grain', 78, '500 g', '🥣', 's6', 'Madikeri, Karnataka', ['poha'], 4.5, 80),
  P('toor', 'Toor Dal', 'अरहर दाल', 'pulse', 178, 'kg', '🫘', 's7', 'Latur, Maharashtra', ['dal'], 4.6, 140),
  P('rajma', 'Chitra Rajma', 'चित्रा राजमा', 'pulse', 190, 'kg', '🫘', 's2', 'Bharmour, Himachal Pradesh', ['rajma'], 4.8, 75),
  P('moong', 'Moong Dal', 'मूँग दाल', 'pulse', 150, 'kg', '🫘', 's7', 'Bikaner, Rajasthan', ['moong'], 4.6, 100),
  P('turmeric', 'Lakadong Turmeric', 'लाकाडोंग हल्दी', 'spice', 165, '250 g', '🟡', 's8', 'Jaintia Hills, Meghalaya', ['turmeric'], 4.9, 85, 'High curcumin'),
  P('cardamom', 'Sikkim Large Cardamom', 'सिक्किम बड़ी इलायची', 'spice', 240, '100 g', '🌿', 's8', 'Gangtok, Sikkim', [], 4.8, 60),
  P('pepper', 'Wayanad Black Pepper', 'वायनाड काली मिर्च', 'spice', 320, '250 g', '⚫', 's3', 'Wayanad, Kerala', [], 4.9, 70),
  P('jeera', 'Jeera (Cumin Seeds)', 'जीरा', 'spice', 140, '250 g', '🌰', 's7', 'Jodhpur, Rajasthan', ['jeera'], 4.6, 90),
  P('honey', 'Wild Himalayan Honey', 'जंगली हिमालयन शहद', 'pantry', 390, '500 g', '🍯', 's2', 'Kangra, Himachal Pradesh', [], 4.9, 55, 'Raw'),
  P('mustoil', 'Kachi Ghani Mustard Oil', 'कच्ची घानी सरसों तेल', 'pantry', 260, 'litre', '🫒', 's1', 'Bathinda, Punjab', [], 4.7, 80),
  P('bread', 'Multigrain Sourdough Loaf', 'मल्टीग्रेन सॉरडो ब्रेड', 'bakery', 90, 'loaf', '🍞', 's6', 'Madikeri, Karnataka', [], 4.6, 60),
  P('cookies', 'Ragi Jaggery Cookies', 'रागी गुड़ कुकीज़', 'bakery', 150, '200 g', '🍪', 's6', 'Madikeri, Karnataka', [], 4.5, 70),
];
['mango', 'ghee', 'honey', 'turmeric', 'basket', 'milk', 'apple', 'pepper'].forEach((id) => (PRODUCTS.find((p) => p.id === id).featured = true));

export const COUPONS = [
  { code: 'WELCOME10', type: 'percent', value: 10, max: 150, min: 299, active: true, uses: 214, label: { en: '10% off your first order (up to ₹150)', hi: 'पहले ऑर्डर पर 10% छूट (₹150 तक)' } },
  { code: 'ORGANIC100', type: 'flat', value: 100, min: 799, active: true, uses: 98, label: { en: '₹100 off on orders above ₹799', hi: '₹799 से ऊपर के ऑर्डर पर ₹100 की छूट' } },
  { code: 'FARM20', type: 'percent', value: 20, max: 300, min: 999, active: true, uses: 41, label: { en: '20% off on ₹999+ (up to ₹300)', hi: '₹999+ पर 20% छूट (₹300 तक)' } },
  { code: 'FREESHIP', type: 'ship', value: 0, min: 0, active: true, uses: 156, label: { en: 'Free delivery on any order', hi: 'किसी भी ऑर्डर पर मुफ़्त डिलीवरी' } },
  { code: 'DIWALI25', type: 'percent', value: 25, max: 500, min: 1499, active: false, uses: 77, label: { en: 'Festive special — 25% off on ₹1,499+', hi: 'त्योहार ऑफ़र — ₹1,499+ पर 25% छूट' } },
];

export const CITIES = [
  ['Delhi', 'Delhi'], ['Mumbai', 'Maharashtra'], ['Bengaluru', 'Karnataka'], ['Pune', 'Maharashtra'], ['Hyderabad', 'Telangana'],
  ['Chennai', 'Tamil Nadu'], ['Kolkata', 'West Bengal'], ['Chandigarh', 'Chandigarh'], ['Jalandhar', 'Punjab'], ['Ludhiana', 'Punjab'],
  ['Amritsar', 'Punjab'], ['Jaipur', 'Rajasthan'], ['Ahmedabad', 'Gujarat'], ['Lucknow', 'Uttar Pradesh'], ['Dehradun', 'Uttarakhand'],
  ['Shimla', 'Himachal Pradesh'], ['Kochi', 'Kerala'], ['Guwahati', 'Assam'], ['Gurugram', 'Haryana'], ['Indore', 'Madhya Pradesh'],
];
export const STATES = [
  'Andhra Pradesh', 'Arunachal Pradesh', 'Assam', 'Bihar', 'Chhattisgarh', 'Goa', 'Gujarat', 'Haryana',
  'Himachal Pradesh', 'Jharkhand', 'Karnataka', 'Kerala', 'Madhya Pradesh', 'Maharashtra', 'Manipur',
  'Meghalaya', 'Mizoram', 'Nagaland', 'Odisha', 'Punjab', 'Rajasthan', 'Sikkim', 'Tamil Nadu',
  'Telangana', 'Tripura', 'Uttar Pradesh', 'Uttarakhand', 'West Bengal',
  'Andaman and Nicobar Islands', 'Chandigarh', 'Dadra and Nagar Haveli and Daman and Diu',
  'Delhi', 'Jammu and Kashmir', 'Ladakh', 'Lakshadweep', 'Puducherry',
];

export const STAGES = [
  { id: 'placed', en: 'Order Placed', hi: 'ऑर्डर दिया गया', icon: '🧾' },
  { id: 'confirmed', en: 'Order Confirmed', hi: 'ऑर्डर कन्फ़र्म', icon: '✅' },
  { id: 'processing', en: 'Processing', hi: 'प्रोसेसिंग', icon: '🌾' },
  { id: 'packed', en: 'Packed', hi: 'पैक हो गया', icon: '📦' },
  { id: 'shipped', en: 'Shipped', hi: 'भेज दिया गया', icon: '🚚' },
  { id: 'out', en: 'Out for Delivery', hi: 'डिलीवरी के लिए निकला', icon: '🛵' },
  { id: 'delivered', en: 'Delivered', hi: 'डिलीवर हो गया', icon: '🏡' },
];
export const STAGE_MS = 7000;

const day = 86400000;
const now = Date.now();
const it = (pid, qty, price, name, sellerId) => ({ pid, qty, price, name, sellerId, mode: 'retail' });
const fit = (pid, qty, price, name, farmerId, moq) => ({ pid, qty, price, name, sellerId: null, farmerId, mode: 'farmer', moq });
export const SEED_ORDERS = [
  { id: 'PRK-48213', userId: 'u-demo', items: [it('tomato', 2, 48, 'Desi Tomatoes', 's1'), it('spinach', 3, 30, 'Palak (Spinach)', 's1'), it('paneer', 1, 420, 'Fresh Paneer', 's5')], subtotal: 606, discount: 0, shipping: 0, total: 606, payment: { method: 'UPI', status: 'paid', txn: 'pay_N8f2KxQ1aZ' }, city: 'Jalandhar', createdAt: now - 12 * day, live: false, stage: 6 },
  { id: 'PRK-49877', userId: 'u-demo', items: [it('ghee', 1, 1150, 'Bilona Cow Ghee', 's5'), it('honey', 1, 390, 'Wild Himalayan Honey', 's2')], subtotal: 1540, discount: 154, shipping: 0, total: 1386, payment: { method: 'Card', status: 'paid', txn: 'pay_N9aT7LmPq2' }, city: 'Jalandhar', createdAt: now - 5 * day, live: false, stage: 6 },
  { id: 'PRK-51640', userId: 'u-demo', items: [it('milk', 4, 78, 'A2 Desi Cow Milk', 's5'), it('atta', 5, 62, 'Sharbati Whole Wheat Atta', 's1')], subtotal: 622, discount: 0, shipping: 0, total: 622, payment: { method: 'UPI', status: 'paid', txn: 'pay_NB1cWz84Ke' }, city: 'Jalandhar', createdAt: now - 3600000, live: false, stage: 4 },
  { id: 'PRK-47002', userId: 'u-demo', items: [fit('atta', 25, 48, 'Sharbati Whole Wheat Atta', 'f1', 25)], subtotal: 1200, discount: 0, shipping: 0, total: 1200, payment: { method: 'UPI', status: 'paid', txn: 'pay_N7dQ4cLw0P' }, city: 'Jalandhar', createdAt: now - 20 * day, live: false, stage: 6 },
  { id: 'PRK-50888', userId: 'u2', items: [fit('rice', 25, 128, 'Aged Basmati Rice', 'f1', 25)], subtotal: 3200, discount: 0, shipping: 0, total: 3200, payment: { method: 'Netbanking', status: 'paid', txn: 'pay_NB4rT1yUc9' }, city: 'Bengaluru', createdAt: now - 2 * day, live: false, stage: 3 },
  { id: 'PRK-50501', userId: 'u3', items: [fit('mango', 5, 680, 'Alphonso Mangoes', 'f3', 5)], subtotal: 3400, discount: 0, shipping: 0, total: 3400, payment: { method: 'Card', status: 'paid', txn: 'pay_NA7hP6qSd2' }, city: 'Mumbai', createdAt: now - 4 * day, live: false, stage: 6 },
  { id: 'PRK-50122', userId: 'u2', items: [it('rice', 5, 165, 'Aged Basmati Rice', 's1'), it('rajma', 2, 190, 'Chitra Rajma', 's2')], subtotal: 1205, discount: 0, shipping: 0, total: 1205, payment: { method: 'Card', status: 'paid', txn: 'pay_NA3dQ0pZxm' }, city: 'Bengaluru', createdAt: now - 2 * day, live: false, stage: 5 },
  { id: 'PRK-50431', userId: 'u3', items: [it('mango', 2, 899, 'Alphonso Mangoes', 's4')], subtotal: 1798, discount: 180, shipping: 0, total: 1618, payment: { method: 'Netbanking', status: 'paid', txn: 'pay_NA9vR2sTb7' }, city: 'Mumbai', createdAt: now - 1 * day, live: false, stage: 3 },
  { id: 'PRK-50702', userId: 'u4', items: [it('turmeric', 2, 165, 'Lakadong Turmeric', 's8'), it('cardamom', 1, 240, 'Sikkim Large Cardamom', 's8')], subtotal: 570, discount: 0, shipping: 0, total: 570, payment: { method: 'UPI', status: 'paid', txn: 'pay_NB0kP5uYh1' }, city: 'Pune', createdAt: now - 6 * 3600000, live: false, stage: 2 },
  { id: 'PRK-50913', userId: 'u5', items: [it('basket', 1, 199, 'Seasonal Veg Basket (2 kg)', 's1'), it('eggs', 1, 120, 'Free-range Desi Eggs', 's1')], subtotal: 319, discount: 32, shipping: 0, total: 287, payment: { method: 'Wallet', status: 'paid', txn: 'pay_NB2mC8oUd4' }, city: 'Chandigarh', createdAt: now - 2 * 3600000, live: false, stage: 1 },
];

export const SEED_REVIEWS = [
  { id: 'r1', sellerId: 's1', user: 'Aarav S.', city: 'Jalandhar', rating: 5, text: "Tomatoes taste like the ones from my nani's kitchen garden. Packed in jute and newspaper — zero plastic!", date: '2026-10-28', verified: true },
  { id: 'r2', sellerId: 's1', user: 'Meera K.', city: 'Ludhiana', rating: 5, text: 'Palak was fresh and the eggs had proper orange yolks. Delivery was on time.', date: '2026-10-19', verified: true },
  { id: 'r3', sellerId: 's1', user: 'Sandeep B.', city: 'Chandigarh', rating: 4, text: 'Great quality. Wish the delivery slot was a little earlier in the morning.', date: '2026-09-30', verified: true },
  { id: 'r4', sellerId: 's5', user: 'Nisha P.', city: 'Ahmedabad', rating: 5, text: 'The bilona ghee smells divine. Reminds me of home in Gujarat.', date: '2026-11-02', verified: true },
  { id: 'r5', sellerId: 's5', user: 'Karthik R.', city: 'Bengaluru', rating: 5, text: 'A2 milk arrives cold and early. Switched my whole family.', date: '2026-10-11', verified: true },
  { id: 'r6', sellerId: 's2', user: 'Vikram T.', city: 'Delhi', rating: 5, text: 'Kinnaur apples crisp and sweet; honey is thick and raw. Worth every rupee.', date: '2026-10-22', verified: true },
  { id: 'r7', sellerId: 's3', user: 'Fatima Z.', city: 'Kochi', rating: 5, text: 'Pepper is incredibly pungent and fresh. Beautiful glass-jar packaging.', date: '2026-10-08', verified: true },
  { id: 'r8', sellerId: 's4', user: 'Rohan D.', city: 'Pune', rating: 4, text: 'Alphonsos were ripe and fragrant. Two were slightly soft but customer care replaced them.', date: '2026-06-02', verified: true },
  { id: 'r9', sellerId: 's8', user: 'Ishita G.', city: 'Guwahati', rating: 5, text: 'Lakadong haldi has a deep colour you can see in the dal. Absolutely superb.', date: '2026-10-15', verified: true },
  { id: 'r10', sellerId: 's7', user: 'Pooja J.', city: 'Jaipur', rating: 4, text: 'Bajra is fresh and flavourful. Good value.', date: '2026-09-18', verified: true },
];

SEED_REVIEWS.push(
  { id: 'r11', sellerId: 'f1', user: 'Aarav S.', city: 'Jalandhar', rating: 5, text: 'Bought 25 kg of atta straight from Gurmeet ji — fresher and far cheaper than the shop. Worth the MOQ!', date: '2026-10-30', verified: true },
  { id: 'r12', sellerId: 'f1', user: 'Kavita M.', city: 'Delhi', rating: 5, text: 'Basmati aroma is unreal. Packed in a jute sack, arrived in 4 days.', date: '2026-10-12', verified: true },
  { id: 'r13', sellerId: 'f1', user: 'Imran K.', city: 'Lucknow', rating: 4, text: 'Good quality; courier took a day longer than promised.', date: '2026-09-25', verified: true },
  { id: 'r14', sellerId: 'f3', user: 'Rohan D.', city: 'Mumbai', rating: 5, text: 'Five dozen Alphonsos shared with the whole society. Farm-fresh and ripe on time.', date: '2026-06-10', verified: true },
  { id: 'r15', sellerId: 'f2', user: 'Fatima Z.', city: 'Kochi', rating: 5, text: 'Lakshmi ji\'s pepper is the best I have tasted. Will order 2 kg again.', date: '2026-10-02', verified: true },
  { id: 'r16', sellerId: 'f4', user: 'Ishita G.', city: 'Guwahati', rating: 5, text: 'Cardamom aroma fills the room. Direct from Sikkim at a fair price.', date: '2026-09-14', verified: true },
);
export const SEED_USERS = [
  { id: 'u-demo', name: 'Aarav Sharma', email: 'aarav@example.in', role: 'customer', city: 'Jalandhar', status: 'active', joined: '2026-03-12' },
  { id: 'u2', name: 'Priya Nair', email: 'priya.n@example.in', role: 'customer', city: 'Bengaluru', status: 'active', joined: '2026-04-02' },
  { id: 'u3', name: 'Rohan Deshmukh', email: 'rohan.d@example.in', role: 'customer', city: 'Mumbai', status: 'active', joined: '2026-05-21' },
  { id: 'u4', name: 'Sneha Kulkarni', email: 'sneha.k@example.in', role: 'customer', city: 'Pune', status: 'active', joined: '2026-06-17' },
  { id: 'u5', name: 'Gurpreet Bajwa', email: 'gurpreet@example.in', role: 'customer', city: 'Chandigarh', status: 'active', joined: '2026-07-08' },
  { id: 'u6', name: 'Harpreet Kaur', email: 'kheti@example.in', role: 'seller', city: 'Jalandhar', status: 'active', joined: '2026-01-10' },
  { id: 'u7', name: 'Rohit Thakur', email: 'himalayan@example.in', role: 'seller', city: 'Kangra', status: 'active', joined: '2026-01-22' },
  { id: 'u8', name: 'Deepa Ponnappa', email: 'coorg@example.in', role: 'seller', city: 'Madikeri', status: 'pending', joined: '2026-11-09' },
  { id: 'u9', name: 'Gurmeet Singh', email: 'gurmeet@example.in', role: 'farmer', city: 'Phagwara', status: 'active', joined: '2026-02-14' },
  { id: 'u10', name: 'Lakshmi Devi', email: 'lakshmi@example.in', role: 'farmer', city: 'Wayanad', status: 'active', joined: '2026-03-30' },
  { id: 'u11', name: 'Pema Lepcha', email: 'pema@example.in', role: 'farmer', city: 'Pelling', status: 'pending', joined: '2026-11-11' },
  { id: 'u12', name: 'Anil Verma', email: 'anil.v@example.in', role: 'customer', city: 'Lucknow', status: 'suspended', joined: '2026-08-04' },
];

export const HARVESTS = [
  { id: 'h1', crop: 'Wheat (Sharbati)', qty: 1800, price: 31, loc: 'Phagwara, Punjab', status: 'Ready' },
  { id: 'h2', crop: 'Green Peas', qty: 420, price: 62, loc: 'Phagwara, Punjab', status: 'Harvesting' },
  { id: 'h3', crop: 'Pahadi Potato', qty: 950, price: 28, loc: 'Phagwara, Punjab', status: 'Ready' },
];
export const BUYER_REQUESTS = [
  { id: 'b1', buyer: 'Desi Dairy Dhara', city: 'Anand, Gujarat', crop: 'Wheat (Sharbati)', qty: 600, offer: 33, status: 'pending' },
  { id: 'b2', buyer: 'Kheti Naturals', city: 'Jalandhar, Punjab', crop: 'Green Peas', qty: 150, offer: 66, status: 'pending' },
  { id: 'b3', buyer: 'Sahyadri Organics', city: 'Nashik, Maharashtra', crop: 'Pahadi Potato', qty: 300, offer: 29, status: 'pending' },
  { id: 'b4', buyer: 'Thar Millet Collective', city: 'Jodhpur, Rajasthan', crop: 'Wheat (Sharbati)', qty: 400, offer: 32, status: 'accepted' },
];
export const MANDI = [
  { crop: 'Wheat', price: 2425, ch: 1.2 }, { crop: 'Basmati', price: 4100, ch: -0.8 }, { crop: 'Tomato', price: 2400, ch: 6.5 },
  { crop: 'Onion', price: 1800, ch: -2.1 }, { crop: 'Potato', price: 1500, ch: 0.4 }, { crop: 'Green Peas', price: 6200, ch: 3.3 }, { crop: 'Turmeric', price: 13800, ch: 1.9 },
];
