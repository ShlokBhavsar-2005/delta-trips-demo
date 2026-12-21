/* Day-by-day journeys. Sample data for the demo: swap in the real plans here and the map, dates and written plan all follow.

   PLACES   code: [longitude, latitude, name, small drawing shown beside it]
   TRIPS    each day is  D(title, moves, where the day is spent, things to do, where you sleep, photo number)
   MOVES    'how from to departs minutes'   how = fly, train, bus, car, jeep, boat or walk
*/
window.DTJ = (() => {
  const places = {
    amd: [72.585, 23.03, 'Ahmedabad', 'city'], del: [77.21, 28.61, 'Delhi', 'city'], bom: [72.88, 19.07, 'Mumbai', 'city'], blr: [77.59, 12.97, 'Bengaluru', 'city'], ccu: [88.36, 22.57, 'Kolkata', 'city'],
    leh: [77.58, 34.16, 'Leh', 'gompa'], khardung: [77.604, 34.278, 'Khardung La', 'peak'], nubra: [77.56, 34.54, 'Diskit, Nubra', 'gompa'], pangong: [78.44, 33.91, 'Pangong Tso', 'peak'], thiksey: [77.667, 34.057, 'Thiksey', 'gompa'], hemis: [77.70, 33.913, 'Hemis', 'gompa'], alchi: [77.175, 34.224, 'Alchi', 'gompa'],
    sxr: [74.80, 34.09, 'Srinagar', 'boat'], gulmarg: [74.38, 34.05, 'Gulmarg', 'pine'], pahalgam: [75.315, 34.015, 'Pahalgam', 'pine'], betaab: [75.365, 34.055, 'Betaab Valley', 'pine'],
    jaipur: [75.79, 26.92, 'Jaipur', 'fort'], jodhpur: [73.02, 26.29, 'Jodhpur', 'fort'], jaisalmer: [70.91, 26.915, 'Jaisalmer', 'fort'], sam: [70.50, 26.83, 'Sam dunes', 'dune'], udaipur: [73.69, 24.58, 'Udaipur', 'fort'],
    kochi: [76.27, 9.97, 'Kochi', 'palm'], munnar: [77.06, 10.09, 'Munnar', 'tea'], thekkady: [77.16, 9.60, 'Thekkady', 'pine'], alappuzha: [76.34, 9.495, 'Alappuzha', 'palm'], kumarakom: [76.42, 9.62, 'Kumarakom', 'palm'], kainakary: [76.385, 9.47, 'Kainakary', 'palm'],
    ixb: [88.33, 26.68, 'Bagdogra', 'tea'], darj: [88.263, 27.04, 'Darjeeling', 'tea'], ghum: [88.25, 27.005, 'Ghum', 'tea'], kalimpong: [88.47, 27.06, 'Kalimpong', 'pine'], gangtok: [88.61, 27.33, 'Gangtok', 'gompa'], tsomgo: [88.76, 27.375, 'Tsomgo Lake', 'peak'], lachen: [88.557, 27.72, 'Lachen', 'pine'], gurudongmar: [88.71, 28.0, 'Gurudongmar Lake', 'peak'], lachung: [88.745, 27.69, 'Lachung', 'pine'], yumthang: [88.695, 27.825, 'Yumthang Valley', 'peak'],
    ixz: [92.73, 11.64, 'Port Blair', 'palm'], havelock: [92.985, 12.02, 'Havelock', 'palm'], radhanagar: [92.95, 11.985, 'Radhanagar Beach', 'palm'], elephant: [92.945, 12.03, 'Elephant Beach', 'palm'], neil: [93.03, 11.84, 'Neil Island', 'palm'],
    gau: [91.59, 26.11, 'Guwahati', 'city'], shillong: [91.88, 25.575, 'Shillong', 'pine'], cherra: [91.73, 25.28, 'Cherrapunji', 'pine'], tyrna: [91.68, 25.263, 'Tyrna', 'pine'], nongriat: [91.672, 25.248, 'Nongriat', 'pine'], dawki: [92.02, 25.19, 'Dawki', 'boat'], laitlum: [91.94, 25.47, 'Laitlum canyon', 'peak'],
    varanasi: [82.99, 25.31, 'Varanasi', 'temple'], sarnath: [83.025, 25.38, 'Sarnath', 'temple'], ayodhya: [82.20, 26.80, 'Ayodhya', 'temple'],
    goi: [73.83, 15.38, 'Dabolim', 'palm'], palolem: [74.02, 15.01, 'Palolem', 'palm'], butterfly: [73.992, 15.005, 'Butterfly Beach', 'palm'], ponda: [74.03, 15.41, 'Ponda', 'palm'], panaji: [73.83, 15.495, 'Panaji', 'temple'], mollem: [74.23, 15.375, 'Mollem', 'pine'], dudhsagar: [74.314, 15.314, 'Dudhsagar Falls', 'pine'],
    hosapete: [76.39, 15.27, 'Hosapete', 'city'], hampi: [76.46, 15.335, 'Hampi', 'temple'], anegundi: [76.49, 15.352, 'Anegundi', 'temple'], badami: [75.68, 15.92, 'Badami', 'temple'], aihole: [75.88, 16.02, 'Aihole', 'temple'], pattadakal: [75.817, 15.95, 'Pattadakal', 'temple'],
  };

  const D = (title, go, at, todo, stay, photo) => ({ title, go, at, todo, stay, photo });
  const trips = {
    pangong: { from: 'amd', days: [
      D('Fly into Leh and do nothing, on purpose', ['fly amd del 06:10 95', 'fly del leh 09:20 85'], 'leh', ['Lunch on the hotel terrace', 'Rest. At 3,500 m it counts as an activity', 'Short walk to the main bazaar'], 'Hotel in Leh', 4),
      D('Leh Palace and the old town, slowly', [], 'leh', ['Leh Palace, nine storeys of it', 'Old town lanes with a local guide', 'Sunset from Shanti Stupa'], 'Hotel in Leh', 4),
      D('Over Khardung La to Nubra', ['car leh khardung 08:30 100', 'car khardung nubra 10:40 170'], 'nubra', ['Tea stop at 5,359 m', 'Lunch in Khardung village', 'Settle into a camp by the river'], 'Camp in Nubra', 2),
      D('Diskit monastery and the Hunder dunes', [], 'nubra', ['Morning at Diskit monastery', 'Two-humped camels at Hunder', 'Apricot orchards before dinner'], 'Camp in Nubra', 2),
      D('Shyok road to Pangong Tso', ['car nubra pangong 08:00 330'], 'pangong', ['River road under the cliffs', 'First sight of the lake around lunch', 'Stars, with no town for miles'], 'Lakeside cottage', 1),
      D('Sunrise at the lake, back over Chang La', ['car pangong leh 09:30 300'], 'leh', ['Sunrise from the shore', 'Hot momos at Chang La', 'Last evening in the bazaar'], 'Hotel in Leh', 1),
      D('Fly home', ['fly leh del 08:00 85', 'fly del amd 12:30 95'], 'amd', ['Breakfast, then the airport', 'Home by mid-afternoon'], null) ] },
    houseboat: { from: 'amd', days: [
      D('Fly to Srinagar, check in to the houseboat', ['fly amd del 07:00 95', 'fly del sxr 10:40 90'], 'sxr', ['Shikara across to your houseboat', 'Kahwa on the deck', 'Wazwan dinner on board'], 'Houseboat on Dal Lake', 1),
      D('Floating market and Mughal gardens', [], 'sxr', ['Floating market at first light', 'Nishat and Shalimar gardens', 'Old city by foot'], 'Houseboat on Dal Lake', 4),
      D('Gulmarg by gondola', ['car sxr gulmarg 09:00 95'], 'gulmarg', ['Gondola to the second station', 'Walk the meadow back down', 'Dinner by the bukhari stove'], 'Hotel in Gulmarg', 5),
      D('Drive to Pahalgam', ['car gulmarg pahalgam 09:30 220'], 'pahalgam', ['Saffron fields at Pampore on the way', 'Riverside lunch on the Lidder', 'Evening walk along the river'], 'Riverside hotel', 3),
      D('Betaab Valley walk', ['car pahalgam betaab 09:00 25', 'car betaab sxr 15:00 150'], 'sxr', ['Pine walk through Betaab Valley', 'Picnic by the stream', 'Back to Srinagar by evening'], 'Hotel in Srinagar', 3),
      D('Fly home', ['fly sxr del 11:00 90', 'fly del amd 15:20 95'], 'amd', ['One last kahwa', 'Home by early evening'], null) ] },
    forts: { from: 'amd', days: [
      D('Morning train to Jaipur', ['train amd jaipur 06:30 600'], 'jaipur', ['Breakfast and lunch on board', 'Hawa Mahal lit up at night', 'Lassi on MI Road'], 'Haveli in Jaipur', 5),
      D('Amber Fort and the old city', [], 'jaipur', ['Amber Fort before the crowds', 'Block-printing workshop', 'City Palace and Jantar Mantar'], 'Haveli in Jaipur', 5),
      D('Train to Jodhpur, Mehrangarh at dusk', ['train jaipur jodhpur 07:45 300'], 'jodhpur', ['Walk the blue lanes', 'Mehrangarh at dusk', 'Dinner facing the fort'], 'Haveli in Jodhpur', 3),
      D('Train to Jaisalmer', ['train jodhpur jaisalmer 08:15 330'], 'jaisalmer', ['Golden Fort, where people still live', 'Patwon ki Haveli', 'Rooftop dinner'], 'Fort-view hotel', 4),
      D('Dunes and a night in camp', ['jeep jaisalmer sam 15:30 60'], 'sam', ['Slow morning in the city', 'Camel ride at sunset', 'Folk music, then the stars'], 'Desert camp', 4),
      D('Drive to Udaipur', ['bus sam udaipur 07:00 540'], 'udaipur', ['Long drive with a proper lunch stop', 'Ranakpur, if you want to stretch', 'Lakeside dinner'], 'Lake Pichola hotel', 2),
      D('Lake Pichola and the City Palace', [], 'udaipur', ['City Palace in the morning', 'Boat on Lake Pichola', 'Bagore ki Haveli dance show'], 'Lake Pichola hotel', 2),
      D('Train home', ['train udaipur amd 09:00 330'], 'amd', ['Breakfast by the lake', 'Home by mid-afternoon'], null) ] },
    backwater: { from: 'amd', days: [
      D('Fly to Kochi, up to Munnar', ['fly amd kochi 06:00 155', 'car kochi munnar 10:00 240'], 'munnar', ['Waterfall stop at Cheeyappara', 'Check in above the clouds', 'Early night'], 'Tea hill resort', 3),
      D('Tea estate walk', [], 'munnar', ['Walk the rows with a planter', 'Tea museum and tasting', 'Top Station viewpoint'], 'Tea hill resort', 3),
      D('Drive to Thekkady', ['car munnar thekkady 09:00 190'], 'thekkady', ['Cardamom country all the way', 'Spice garden visit', 'Kalaripayattu show'], 'Forest lodge', 3),
      D('Periyar by boat', [], 'thekkady', ['First boat on Periyar Lake', 'Guided forest walk', 'Cook with a local family'], 'Forest lodge', 3),
      D('Board the houseboat at Alappuzha', ['car thekkady alappuzha 07:30 240', 'boat alappuzha kumarakom 12:30 150'], 'kumarakom', ['Lunch as you cast off', 'Canals, coconut groves, kingfishers', 'Moored under the stars'], 'Private houseboat', 2),
      D('Fort Kochi', ['car kumarakom kochi 09:30 100'], 'kochi', ['Chinese fishing nets', 'Mattancherry and the spice lanes', 'Kathakali in the evening'], 'Heritage hotel, Fort Kochi', 1),
      D('Fly home', ['fly kochi amd 11:30 155'], 'amd', ['Slow breakfast', 'Home by mid-afternoon'], null) ] },
    toytrain: { from: 'amd', days: [
      D('Bagdogra to Darjeeling', ['fly amd del 06:10 95', 'fly del ixb 09:40 130', 'car ixb darj 12:30 180'], 'darj', ['Up through the tea in three hours', 'Walk the Mall', 'First proper cup'], 'Heritage hotel', 5),
      D('Tiger Hill sunrise, Batasia Loop', ['car darj ghum 04:00 30', 'car ghum darj 07:00 30'], 'darj', ['Kangchenjunga turning pink', 'Batasia Loop on the way down', 'Himalayan Mountaineering Institute'], 'Heritage hotel', 1),
      D('Toy train to Ghum', ['train darj ghum 10:00 50', 'train ghum darj 11:20 50'], 'darj', ['Steam all the way', "India's highest railway station", 'Momos at Glenary\'s'], 'Heritage hotel', 2),
      D('A day on a tea estate', [], 'darj', ['Pluck with the morning team', 'Inside the factory', 'Tasting, then a nap'], 'Tea estate bungalow', 5),
      D('Kalimpong and the Teesta', ['car darj kalimpong 09:00 130'], 'kalimpong', ['Viewpoint over the two rivers', 'Orchid nursery', 'Durpin monastery'], 'Hill hotel', 3),
      D('Fly home', ['car kalimpong ixb 08:00 150', 'fly ixb del 12:30 140', 'fly del amd 17:00 95'], 'amd', ['Down along the Teesta', 'Home by evening'], null) ] },
    havelock: { from: 'amd', days: [
      D('Arrive in Port Blair', ['fly amd ccu 05:30 160', 'fly ccu ixz 10:00 130'], 'ixz', ['Cellular Jail', 'Light and sound show', 'Seafood by the harbour'], 'Hotel in Port Blair', 2),
      D('Ferry to Havelock, Radhanagar sunset', ['boat ixz havelock 08:00 90'], 'havelock', ['Check in at the beach', 'Afternoon swim', 'Sunset at Radhanagar'], 'Beach resort', 1),
      D('Discover dive or snorkel', [], 'havelock', ['Pool briefing', 'One guided reef dive', 'Hammock'], 'Beach resort', 2),
      D('Elephant Beach', ['boat havelock elephant 09:00 25', 'boat elephant havelock 14:00 25'], 'havelock', ['Snorkel off the beach', 'Kayak through mangroves', 'Fresh catch for dinner'], 'Beach resort', 4),
      D('Ferry to Neil Island', ['boat havelock neil 10:00 60'], 'neil', ['Cycle the island', 'Natural bridge at low tide', 'Sunset at Laxmanpur'], 'Beach cottage', 3),
      D('Reef walk, ferry back', ['boat neil ixz 14:30 90'], 'ixz', ['Reef walk at low tide', 'Bharatpur beach', 'Last evening in Port Blair'], 'Hotel in Port Blair', 5),
      D('Fly home', ['fly ixz ccu 09:30 130', 'fly ccu amd 14:00 165'], 'amd', ['Window seat, left side', 'Home by evening'], null) ] },
    roots: { from: 'amd', days: [
      D('Guwahati to Shillong', ['fly amd gau 07:00 195', 'car gau shillong 11:30 170'], 'shillong', ['Umiam Lake on the way up', 'Police Bazaar', 'Live music after dinner'], 'Boutique stay', 4),
      D('Cherrapunji falls and caves', ['car shillong cherra 09:00 110'], 'cherra', ['Nohkalikai Falls', 'Mawsmai cave', 'Clouds at eye level'], 'Village homestay', 4),
      D('3,000 steps down to Nongriat', ['car cherra tyrna 07:30 35', 'walk tyrna nongriat 08:30 150'], 'nongriat', ['Down through betel groves', 'The double-decker root bridge', 'Swim in the blue pools'], 'Village homestay', 3),
      D('Back up, then rest', ['walk nongriat tyrna 08:00 200', 'car tyrna cherra 11:45 35'], 'cherra', ['Early start, lots of water', 'Long lunch', 'Do not take the stairs'], 'Hill resort', 3),
      D('Boat at Dawki', ['car cherra dawki 08:00 150', 'car dawki shillong 14:30 150'], 'shillong', ['Boat on the glass-clear Umngot', 'Mawlynnong village', 'Back in Shillong by evening'], 'Boutique stay', 1),
      D('Fly home', ['car shillong gau 07:30 170', 'fly gau amd 13:00 200'], 'amd', ['Breakfast on the road', 'Home by late afternoon'], null) ] },
    ghats: { from: 'del', days: [
      D('Vande Bharat from Delhi, evening aarti', ['train del varanasi 06:00 480'], 'varanasi', ['Check in by the river', 'Kachori and jalebi', 'Aarti at Dashashwamedh'], 'Riverside hotel', 3),
      D('Sunrise boat, old city food walk', [], 'varanasi', ['Rowing boat before sunrise', 'Food walk through the lanes', 'Silk weavers at work'], 'Riverside hotel', 2),
      D('Sarnath, then a free evening', ['car varanasi sarnath 09:30 35', 'car sarnath varanasi 13:00 35'], 'varanasi', ['Dhamek Stupa', 'The museum lions', 'Evening on the steps'], 'Riverside hotel', 1),
      D('Train home', ['train varanasi del 15:00 480'], 'del', ['One more sunrise', 'Delhi by 11 pm'], null) ] },
    southgoa: { from: 'amd', days: [
      D('Arrive, straight to the beach', ['fly amd goi 08:30 110', 'car goi palolem 11:00 90'], 'palolem', ['Check in to your hut', 'Swim', 'Fish thali with your feet in the sand'], 'Beachfront hut', 4),
      D('Kayak to Butterfly Beach', ['boat palolem butterfly 08:00 40', 'boat butterfly palolem 11:30 40'], 'palolem', ['Dolphins, if they feel like it', 'A beach with no road to it', 'Long lunch'], 'Beachfront hut', 2),
      D('Spice farm lunch', ['car palolem ponda 09:30 100', 'car ponda palolem 15:00 100'], 'palolem', ['Walk the plantation', 'Lunch on a banana leaf', 'Sunset at Agonda'], 'Beachfront hut', 1),
      D('Old Goa and Fontainhas', ['car palolem panaji 09:00 110'], 'panaji', ['Basilica of Bom Jesus', 'Latin quarter on foot', 'Dinner in Panaji'], 'Heritage hotel, Panaji', 5),
      D('Fly home', ['car panaji goi 10:00 50', 'fly goi amd 13:00 110'], 'amd', ['Poi and coffee', 'Home by mid-afternoon'], null) ] },
    boulders: { from: 'blr', days: [
      D('Train to Hosapete, Virupaksha', ['train blr hosapete 06:15 420', 'car hosapete hampi 13:30 30'], 'hampi', ['Virupaksha Temple', 'Pick up your cycle', 'Sunset from Hemakuta Hill'], 'Riverside guesthouse', 1),
      D('Vittala Temple at opening time', [], 'hampi', ['The stone chariot, alone', 'Royal enclosure and stables', 'Queen\'s Bath'], 'Riverside guesthouse', 1),
      D('Coracle, then Matanga Hill sunset', ['boat hampi anegundi 09:00 30', 'boat anegundi hampi 14:00 30'], 'hampi', ['Spin across the Tungabhadra', 'Lunch in Anegundi', 'Climb Matanga for sunset'], 'Riverside guesthouse', 4),
      D('Train home', ['car hampi hosapete 09:00 30', 'train hosapete blr 10:30 430'], 'blr', ['Banana-leaf breakfast', 'Bengaluru by evening'], null) ] },
    monastery: { from: 'amd', days: [
      D('Arrive in Leh and rest', ['fly amd del 06:10 95', 'fly del leh 09:20 85'], 'leh', ['Lie down', 'Butter tea', 'Short walk at sunset'], 'Hotel in Leh', 4),
      D('Shey, Thiksey and Hemis', ['car leh hemis 09:00 75', 'car hemis thiksey 14:00 45'], 'thiksey', ['Hemis and its museum', 'Lunch by the Indus', 'Thiksey in the late light'], 'Guesthouse at Thiksey', 5),
      D('Morning prayers, then Alchi', ['car thiksey alchi 08:30 130', 'car alchi leh 15:00 105'], 'leh', ['Prayers at Thiksey at 6 am', 'Thousand-year-old murals at Alchi', 'Where the Indus meets the Zanskar'], 'Hotel in Leh', 3),
      D('A day with a historian', [], 'leh', ['Leh Palace and the old town', 'Ladakh Arts and Media', 'Farewell dinner'], 'Hotel in Leh', 4),
      D('Fly home', ['fly leh del 08:00 85', 'fly del amd 12:30 95'], 'amd', ['Mountains out of the window', 'Home by mid-afternoon'], null) ] },
    snow: { from: 'amd', days: [
      D('Srinagar to Gulmarg', ['fly amd del 07:00 95', 'fly del sxr 10:40 90', 'car sxr gulmarg 13:00 95'], 'gulmarg', ['Kit fitting', 'Gondola for the view', 'Kahwa by the fire'], 'Heated hotel, Gulmarg', 5),
      D('Ski lesson one', [], 'gulmarg', ['Morning on the baby slope', 'Fall over, politely', 'Hot soup'], 'Heated hotel, Gulmarg', 5),
      D('Ski lesson two, or a snowshoe walk', [], 'gulmarg', ['Linked turns, probably', 'Or snowshoes through the pines', 'Bonfire'], 'Heated hotel, Gulmarg', 5),
      D('Back down to Dal Lake', ['car gulmarg sxr 10:00 95'], 'sxr', ['Shikara in the cold clear air', 'Shawl workshop', 'Houseboat dinner'], 'Houseboat on Dal Lake', 2),
      D('Fly home', ['fly sxr del 11:00 90', 'fly del amd 15:20 95'], 'amd', ['Breakfast on deck', 'Home by early evening'], null) ] },
    desert: { from: 'amd', days: [
      D('Train to Jaisalmer', ['train amd jaisalmer 06:00 720'], 'jaisalmer', ['Watch the green run out', 'Rooftop dinner under the fort'], 'Fort-view hotel', 4),
      D('Golden fort and havelis', [], 'jaisalmer', ['The living fort', 'Patwon ki Haveli', 'Gadisar Lake at sunset'], 'Fort-view hotel', 4),
      D('Camel ride and dune camp', ['jeep jaisalmer sam 15:00 60'], 'sam', ['Kuldhara, the empty village', 'Camels at sunset', 'Folk music and the stars'], 'Dune camp', 4),
      D('Train home', ['jeep sam jaisalmer 06:30 60', 'train jaisalmer amd 08:30 720'], 'amd', ['Sunrise on the dunes', 'Home by night'], null) ] },
    houseboatk: { from: 'amd', days: [
      D('Kochi to Alappuzha, cast off', ['fly amd kochi 06:00 155', 'car kochi alappuzha 09:30 95', 'boat alappuzha kainakary 12:30 90'], 'kainakary', ['Lunch as you cast off', 'Paddy fields below water level', 'Moored by sunset'], 'Private houseboat', 2),
      D('Narrow canals by canoe', ['boat kainakary kumarakom 10:00 150'], 'kumarakom', ['Canoe where the houseboat cannot go', 'Toddy shop lunch', 'Birds at dusk'], 'Private houseboat', 1),
      D('Village lunch, second night moored', ['boat kumarakom alappuzha 10:00 160'], 'alappuzha', ['Coir-making with a village family', 'Karimeen fry', 'Beach at sunset'], 'Private houseboat', 5),
      D('Back to Kochi', ['car alappuzha kochi 08:30 95', 'fly kochi amd 13:00 155'], 'amd', ['Breakfast on deck', 'Home by late afternoon'], null) ] },
    gurudongmar: { from: 'amd', days: [
      D('Bagdogra to Gangtok', ['fly amd del 06:10 95', 'fly del ixb 09:40 130', 'bus ixb gangtok 12:30 260'], 'gangtok', ['Lunch along the Teesta', 'MG Marg in the evening'], 'Hotel in Gangtok', 5),
      D('Gangtok and Rumtek', [], 'gangtok', ['Rumtek monastery', 'Ropeway over the town', 'Permits sorted for you'], 'Hotel in Gangtok', 5),
      D('Tsomgo Lake', ['jeep gangtok tsomgo 09:00 110', 'jeep tsomgo gangtok 14:00 110'], 'gangtok', ['Glacial lake at 3,753 m', 'Baba Mandir', 'Thukpa'], 'Hotel in Gangtok', 4),
      D('Drive to Lachen', ['jeep gangtok lachen 09:00 330'], 'lachen', ['Seven Sisters falls', 'Lunch at Mangan', 'Early dinner, earlier bed'], 'Lodge in Lachen', 4),
      D('Gurudongmar Lake', ['jeep lachen gurudongmar 04:30 210', 'jeep gurudongmar lachen 10:00 180'], 'lachen', ['The lake at 5,183 m', 'Thirty minutes, then down', 'Rest'], 'Lodge in Lachen', 4),
      D('Lachung and Yumthang', ['jeep lachen lachung 08:00 120', 'jeep lachung yumthang 10:30 70'], 'yumthang', ['Valley of flowers', 'Hot spring', 'Down to Lachung for the night'], 'Lodge in Lachung', 1),
      D('Back to Gangtok', ['jeep yumthang gangtok 09:00 330'], 'gangtok', ['Waterfalls again, other side', 'Shopping on MG Marg'], 'Hotel in Gangtok', 5),
      D('Fly home', ['car gangtok ixb 07:00 260', 'fly ixb del 13:30 140', 'fly del amd 18:00 95'], 'amd', ['Down along the Teesta', 'Home by night'], null) ] },
    reef: { from: 'amd', days: [
      D('Arrive, ferry to Havelock', ['fly amd ccu 05:30 160', 'fly ccu ixz 09:30 130', 'boat ixz havelock 14:00 90'], 'havelock', ['Meet your instructor', 'Theory homework, sorry'], 'Dive lodge', 1),
      D('Pool and theory', [], 'havelock', ['Skills in shallow water', 'Knowledge review', 'Sunset swim'], 'Dive lodge', 2),
      D('Dives one and two', [], 'havelock', ['Two dives to 12 metres', 'Lunch on the boat', 'Log book'], 'Dive lodge', 2),
      D('Dives three and four', [], 'havelock', ['Down to 18 metres', 'You are certified', 'Dinner with the crew'], 'Dive lodge', 3),
      D('Beach day, ferry back', ['car havelock radhanagar 09:00 25', 'car radhanagar havelock 14:00 25', 'boat havelock ixz 16:00 90'], 'ixz', ['Radhanagar, all morning', 'No diving before a flight', 'Evening in Port Blair'], 'Hotel in Port Blair', 4),
      D('Fly home', ['fly ixz ccu 09:30 130', 'fly ccu amd 14:00 165'], 'amd', ['Window seat', 'Home by evening'], null) ] },
    caves: { from: 'ccu', days: [
      D('Guwahati to Shillong', ['fly ccu gau 08:00 75', 'car gau shillong 10:15 170'], 'shillong', ['Umiam Lake', 'Cafe crawl', 'Live music'], 'Boutique stay', 4),
      D('Laitlum canyon walk', ['car shillong laitlum 09:00 50', 'car laitlum shillong 14:00 50'], 'shillong', ['Along the canyon rim', 'Picnic in the clouds', 'Smoked pork dinner'], 'Boutique stay', 4),
      D('Nohkalikai and Mawsmai cave', ['car shillong cherra 08:30 110', 'car cherra shillong 15:30 110'], 'shillong', ['The tallest plunge falls in India', 'Limestone caves', 'Orange-blossom honey'], 'Boutique stay', 4),
      D('Fly home', ['car shillong gau 08:00 170', 'fly gau ccu 13:00 75'], 'ccu', ['Breakfast on the road', 'Kolkata by mid-afternoon'], null) ] },
    ganga: { from: 'amd', days: [
      D('Arrive, aarti by boat', ['fly amd varanasi 09:00 120'], 'varanasi', ['Check in by the river', 'Boat at dusk', 'Aarti from the water'], 'Riverside hotel', 3),
      D('Kashi Vishwanath and the lanes', [], 'varanasi', ['Early darshan', 'Lanes with a temple guide', 'Banarasi thali'], 'Riverside hotel', 1),
      D('Drive to Ayodhya', ['bus varanasi ayodhya 09:00 260'], 'ayodhya', ['Lunch in Jaunpur', 'Ram ki Paidi', 'Evening aarti on the Sarayu'], 'Hotel in Ayodhya', 5),
      D('Temples and the Sarayu ghats', [], 'ayodhya', ['Ram Mandir', 'Hanuman Garhi', 'Boat on the Sarayu'], 'Hotel in Ayodhya', 5),
      D('Train home', ['train ayodhya del 07:00 480', 'fly del amd 18:30 95'], 'amd', ['Vande Bharat to Delhi', 'Home by night'], null) ] },
    dudhsagar: { from: 'bom', days: [
      D('Arrive and head inland', ['fly bom goi 08:00 75', 'bus goi mollem 10:00 90'], 'mollem', ['Eco lodge in the trees', 'River swim', 'Dinner on a wood fire'], 'Eco lodge', 3),
      D('Jeep to Dudhsagar Falls', ['jeep mollem dudhsagar 08:30 60', 'jeep dudhsagar mollem 13:00 60'], 'mollem', ['Through three streams', 'Swim below the falls', 'Watch the train cross'], 'Eco lodge', 3),
      D('Night walk, plantation lunch', ['car mollem ponda 11:00 45', 'car ponda mollem 15:00 45'], 'mollem', ['Spice plantation lunch', 'Frogs and fireflies after dark'], 'Eco lodge', 3),
      D('Fly home', ['bus mollem goi 09:00 90', 'fly goi bom 13:00 75'], 'bom', ['Forest breakfast', 'Mumbai by mid-afternoon'], null) ] },
    deccan: { from: 'bom', days: [
      D('Train to Hosapete', ['train bom hosapete 06:00 840', 'car hosapete hampi 20:15 30'], 'hampi', ['Down through the Ghats', 'Late dinner by the river'], 'Riverside guesthouse', 5),
      D('Hampi, royal side', [], 'hampi', ['Lotus Mahal and the elephant stables', 'Vittala Temple', 'Hemakuta sunset'], 'Riverside guesthouse', 1),
      D('Hampi, river side', ['boat hampi anegundi 09:00 30', 'boat anegundi hampi 14:00 30'], 'hampi', ['Coracle across', 'Anegundi village', 'Matanga Hill'], 'Riverside guesthouse', 3),
      D('Drive to Badami caves', ['car hampi badami 08:30 190'], 'badami', ['Four caves in red sandstone', 'Agastya Lake', 'Sunset from the fort'], 'Hotel in Badami', 2),
      D('Aihole and Pattadakal', ['car badami pattadakal 09:00 35', 'car pattadakal aihole 12:00 25', 'car aihole badami 15:30 55'], 'badami', ['Where temple-building was invented', 'Lunch under a neem tree', 'Weavers of Ilkal'], 'Hotel in Badami', 3),
      D('Train home', ['train badami bom 07:00 720'], 'bom', ['Breakfast on the platform', 'Mumbai by evening'], null) ] },
  };
  // ferries, coracles and footpaths do not follow roads, so their bends are given here
  const via = {
    'boat ixz havelock': [[92.80, 11.67], [92.93, 11.78], [92.99, 11.87], [93.035, 11.93], [93.035, 12.0], [93.012, 12.03]], 'boat havelock neil': [[93.012, 12.03], [93.038, 11.98], [93.04, 11.90]],
    'boat neil ixz': [[93.0, 11.80], [92.90, 11.71], [92.79, 11.655]], 'boat havelock ixz': [[93.012, 12.03], [93.035, 12.0], [93.035, 11.93], [92.99, 11.87], [92.93, 11.78], [92.80, 11.67]],
    'boat havelock elephant': [[93.0, 12.05], [92.975, 12.077], [92.945, 12.065]], 'boat elephant havelock': [[92.945, 12.065], [92.975, 12.077], [93.0, 12.05]],
    'boat alappuzha kumarakom': [[76.36, 9.52], [76.37, 9.56], [76.39, 9.60]], 'boat alappuzha kainakary': [[76.355, 9.49], [76.37, 9.48]], 'boat kainakary kumarakom': [[76.38, 9.51], [76.375, 9.56], [76.395, 9.60]], 'boat kumarakom alappuzha': [[76.39, 9.60], [76.37, 9.56], [76.36, 9.52]],
    'boat palolem butterfly': [[74.012, 15.0]], 'boat butterfly palolem': [[74.012, 15.0]],
  };
  return { places, trips, via };
})();
