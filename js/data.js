/* All packages, prices and itineraries are sample data for the demo. Edit freely. */
window.DT = (() => {
  // side = which side of the pin the map label sits on, k = map zoom (1 = full image resolution)
  const places = [
    { id:'ladakh', name:'Ladakh', native:'लद्दाख', alt:'Leh 3,500 m', side:'r', k:.98, by:'bus', best:[5,6,7,8,9],
      blurb:'Cold desert, blue lakes and monasteries stacked up cliffs. Two easy days first, so your lungs can catch up.',
      reach:'Fly to Leh, then drive', caps:['Pangong Tso','Diskit monastery, Nubra','Cham dance at a monastery festival','Leh Palace','Prayer wheels'], video:'High Himalaya' },
    { id:'kashmir', name:'Kashmir', native:'कश्मीर', alt:'Srinagar 1,585 m', side:'l', k:.98, by:'plane', best:[1,3,4,5,6,9,10,12],
      blurb:'Wake up on a houseboat, cross Dal Lake by shikara, then head up to the meadows where the road runs out.',
      reach:'Fly to Srinagar', caps:['A shikara on Dal Lake','Dal Lake in winter','High valley, Kashmir','Fruit seller, Dal Lake','Snow season'], video:'Mountain valley' },
    { id:'rajasthan', name:'Rajasthan', native:'राजस्थान', alt:'Jaipur 431 m', side:'l', k:.72, by:'train', best:[1,2,3,10,11,12],
      blurb:'Forts by day, dunes by dusk. The overnight train to Jaisalmer does half the storytelling for you.',
      reach:'Train from Delhi, or fly to Jaipur', caps:['Jodhpur below Mehrangarh','Lake Pichola, Udaipur','Mehrangarh Fort','Jaisalmer at last light','Hawa Mahal, Jaipur'], video:'Camels in the dunes' },
    { id:'varanasi', name:'Varanasi', native:'वाराणसी', alt:'Varanasi 81 m', side:'t', k:.8, by:'train', best:[1,2,3,10,11,12],
      blurb:'Eighty-odd ghats, one river. Be in a boat before sunrise and on the steps again when the lamps are lit.',
      reach:'Vande Bharat from Delhi', caps:['The ghats from the water','Boats at first light','Evening aarti','Old palaces on the ghats','Aarti crowds after dark'] },
    { id:'darjeeling', name:'Darjeeling & Sikkim', short:'Darjeeling', native:'দার্জিলিং', alt:'Darjeeling 2,042 m', side:'t', k:.98, by:'train', best:[3,4,5,10,11],
      blurb:'A two-foot-gauge steam train, tea gardens in the clouds, and Kangchenjunga when the clouds let go.',
      reach:'Fly to Bagdogra, then toy train', caps:['Kangchenjunga','The Darjeeling toy train','Batasia Loop','Gurudongmar Lake','Tea country in cloud'], video:'Tea garden rows' },
    { id:'meghalaya', name:'Meghalaya', native:'मेघालय', alt:'Cherrapunji 1,430 m', side:'b', k:.98, by:'bus', best:[1,2,3,4,10,11,12],
      blurb:'Bridges grown from living roots, and a river so clear the boats look like they are hovering.',
      reach:'Fly to Guwahati, then drive', caps:['Umngot River, Dawki','Between the cliffs at Dawki','Double-decker root bridge','Nohkalikai Falls','Boats at the riverbank'], video:'Rainforest waterfall' },
    { id:'goa', name:'Goa', native:'गोंय', alt:'Panaji 7 m', side:'l', k:.95, by:'plane', best:[1,2,3,11,12],
      blurb:'The quiet south: palm-backed coves, long lunches, and a train that crosses a waterfall.',
      reach:'Fly to Dabolim or Mopa', caps:['Evening on the sand','Beach huts, Palolem','Dudhsagar Falls','Palolem palms','Fishing boats'], video:'Palm at sunset' },
    { id:'hampi', name:'Hampi', native:'ಹಂಪಿ', alt:'Hampi 467 m', side:'r', k:.95, by:'train', best:[1,2,10,11,12],
      blurb:'A ruined capital scattered through giant boulders. Hire a cycle, start early, climb something for sunset.',
      reach:'Overnight train to Hosapete', caps:['Vittala Temple','Temple tank','Among the ruins','Hampi from above','Dusk over the hills'] },
    { id:'kerala', name:'Kerala', native:'കേരളം', alt:'Munnar 1,532 m', side:'r', k:.98, by:'plane', best:[1,2,3,9,10,11,12],
      blurb:'Start in the tea hills, finish on the backwaters. At night the loudest engine around is a frog.',
      reach:'Fly to Kochi', caps:['Backwaters, Alappuzha','A kettuvallam houseboat','Tea hills near Munnar','Houseboat at anchor','Houseboats, Alappuzha'], video:'Clouds over tea hills' },
    { id:'andaman', name:'Andaman', native:'अंडमान', alt:'Port Blair 16 m', side:'l', k:.85, by:'plane', best:[1,2,3,4,11,12],
      blurb:'White sand, reef a short swim out, and forest right down to the tide line.',
      reach:'Fly to Port Blair, then ferry', caps:['Forest meets the tide','Open water','A lone dinghy','A quiet cove','After the rain'], video:'Island shallows' },
  ];

  const P = (id, place, type, name, nights, price, line, days, inc) => ({ id, place, type, name, nights, price, line, days, inc });
  const packages = [
    P('pangong','ladakh','Mountains','Pangong and Nubra by road',6,34500,'Two passes, two valleys, one very blue lake',['Fly into Leh and do nothing, on purpose','Leh Palace and the old town, slowly','Over Khardung La to Nubra','Diskit monastery and the Hunder dunes','Shyok road to Pangong Tso','Sunrise at the lake, back over Chang La','Fly home'],['Inner line permits','Oxygen in every vehicle','Private car with driver','Breakfast and dinner']),
    P('houseboat','kashmir','Mountains','Houseboat and high meadows',5,27800,'Dal Lake, Gulmarg and Pahalgam',['Arrive in Srinagar, check in to the houseboat','Floating market and Mughal gardens','Gulmarg by gondola','Drive to Pahalgam','Betaab Valley walk','Fly home'],['Two nights on a houseboat','Shikara at sunrise','Private car','Breakfast and dinner']),
    P('forts','rajasthan','Heritage','Four forts by rail',7,38900,'Jaipur, Jodhpur, Jaisalmer and Udaipur',['Morning train to Jaipur','Amber Fort and the old city','Train to Jodhpur, Mehrangarh at dusk','Overnight train to Jaisalmer','Dunes and a night in camp','Drive to Udaipur','Lake Pichola and the City Palace','Fly home'],['AC train tickets','Desert camp night','City guides','Breakfast daily']),
    P('backwater','kerala','Coast','Hills to backwaters',6,29900,'Munnar, Thekkady and a night on the water',['Kochi to Munnar','Tea estate walk','Drive to Thekkady','Periyar by boat','Board the houseboat at Alappuzha','Fort Kochi','Fly home'],['Private houseboat, all meals','Private car','Tea factory visit','Breakfast daily']),
    P('toytrain','darjeeling','Mountains','Toy train and tea',5,25600,'Steam, first flush and sunrise at Tiger Hill',['Bagdogra to Darjeeling','Tiger Hill sunrise, Batasia Loop','Toy train to Ghum','A day on a tea estate','Kalimpong and the Teesta','Fly home'],['Toy train joyride','Tea estate stay','Private car','Breakfast and dinner']),
    P('havelock','andaman','Coast','Havelock and Neil',6,41500,'Radhanagar, reef dives and a glass-calm ferry',['Arrive in Port Blair, Cellular Jail','Ferry to Havelock, Radhanagar sunset','Discover dive or snorkel','Elephant Beach','Ferry to Neil Island','Reef walk at low tide','Fly home'],['All ferry tickets','One guided dive','Beach resort','Breakfast daily']),
    P('roots','meghalaya','Forest','Root bridges and clear water',5,24300,'Nongriat, Dawki and Cherrapunji',['Guwahati to Shillong','Cherrapunji falls and caves','3,000 steps down to Nongriat','Back up, then rest','Boat at Dawki','Fly home'],['Trek guide','Village homestay','Boat ride','Private car']),
    P('ghats','varanasi','Heritage','Dawn on the ghats',3,12900,'Two sunrises, one aarti, a lot of kachori',['Vande Bharat from Delhi, evening aarti','Sunrise boat, old city food walk','Sarnath, then a free evening','Train home'],['Chair car tickets','Private rowing boat','Food walk','Riverside hotel']),
    P('southgoa','goa','Coast','South Goa, unhurried',4,18900,'Palolem, Agonda and nowhere to be',['Arrive, straight to the beach','Kayak to Butterfly Beach','Spice farm lunch','Old Goa and Fontainhas','Fly home'],['Beachfront hut','Kayak hire','Scooter for the stay','Breakfast daily']),
    P('boulders','hampi','Heritage','Boulders and temples',3,13700,'The ruins by cycle, the river by coracle',['Overnight train to Hosapete, Virupaksha','Vittala Temple at opening time','Coracle, then Matanga Hill sunset','Train home'],['Sleeper AC tickets','Cycle hire','Archaeology guide','Coracle ride']),
    P('monastery','ladakh','Mountains','Monasteries of the Indus',4,22900,'A gentle first trip to altitude',['Arrive in Leh and rest','Shey, Thiksey and Hemis','Alchi and the river confluence','Morning prayers at Thiksey','Fly home'],['Monastery entry fees','Private car','Breakfast daily','Local historian for a day']),
    P('snow','kashmir','Mountains','First snow in Gulmarg',4,31200,'Ski school in the morning, kahwa by the fire after',['Srinagar to Gulmarg','Ski lesson one','Ski lesson two, or a snowshoe walk','Back down to Dal Lake','Fly home'],['Ski kit and instructor','Gondola tickets','Heated hotel','Breakfast daily']),
    P('desert','rajasthan','Heritage','Jaisalmer dune weekend',3,16400,'The short version, with all of the stars',['Overnight train out','Golden fort and havelis','Camel ride and dune camp','Train home'],['AC train tickets','Dune camp with dinner','Camel ride','Fort walk']),
    P('houseboatk','kerala','Coast','Two nights afloat',3,19800,'A kettuvallam, a cook and no plan',['Kochi to Alappuzha, cast off','Narrow canals by canoe','Village lunch, second night moored','Back to Kochi'],['Private houseboat','All meals on board','Canoe with boatman','Airport transfers']),
    P('gurudongmar','darjeeling','Mountains','North Sikkim lakes',7,36800,'Up to Gurudongmar, above 5,000 m',['Bagdogra to Gangtok','Gangtok and Rumtek','Tsomgo Lake','Drive to Lachen','Gurudongmar Lake','Lachung and Yumthang','Back to Gangtok','Fly home'],['Restricted area permits','4x4 with driver','All meals in the north','Oxygen on board']),
    P('reef','andaman','Coast','Learn to dive',5,46800,'Open Water certificate, warm water',['Arrive, ferry to Havelock','Pool and theory','Dives one and two','Dives three and four','Beach day','Fly home'],['Course and certificate','All dive kit','Dive lodge','Breakfast daily']),
    P('caves','meghalaya','Forest','Shillong slow weekend',3,14800,'Pine hills, live music, one big waterfall',['Guwahati to Shillong','Laitlum canyon walk','Nohkalikai and Mawsmai cave','Fly home'],['Boutique stay','Private car','Cafe crawl','Breakfast daily']),
    P('ganga','varanasi','Heritage','Varanasi and Ayodhya',4,17600,'Two old cities and the road between',['Arrive, aarti by boat','Kashi Vishwanath and the lanes','Drive to Ayodhya','Temples and the Sarayu ghats','Train home'],['All transfers','Temple guide','Vegetarian meals','Breakfast daily']),
    P('dudhsagar','goa','Forest','Falls and forest',3,15600,'Dudhsagar, when it is really going',['Arrive and head inland','Jeep to Dudhsagar Falls','Night walk, plantation lunch','Fly home'],['Forest permits','Jeep safari','Eco lodge','All meals in the forest']),
    P('deccan','hampi','Heritage','Hampi to Badami',5,23900,'Three capitals carved from sandstone',['Train to Hosapete','Hampi, royal side','Hampi, river side','Drive to Badami caves','Aihole and Pattadakal','Train home'],['All entry fees','Private car','Guide throughout','Breakfast daily']),
  ];
  // which of the place's five photos each package leads with
  const cover = { monastery:2, snow:5, desert:4, houseboatk:2, gurudongmar:4, toytrain:2, reef:2, caves:4, ganga:3, dudhsagar:3, southgoa:2, deccan:4, roots:3 };
  packages.forEach(p => { p.cover = cover[p.id] || 1; });

  return {
    tagline: ['One life.', 'Take that trip.'], // edit the tagline here: bold part, then the rest
    places, packages,
    vehicles: { plane:'By air', train:'By rail', bus:'By road', boat:'By water' },
    months: ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'],
    monthNotes: [
      'Clear, cold north and a warm, dry south. One of the widest choices of the year.',
      'Still cool on the plains, and the crowds have started to thin.',
      'The last mild month in the desert, and spring reaches Srinagar.',
      'The plains heat up, so go high or go to the islands.',
      'The Ladakh season begins as the high roads reopen.',
      'Monsoon reaches the coast. The high valleys stay dry.',
      'Rain nearly everywhere except behind the Himalaya. This is Ladakh month.',
      'Still wet on the plains, still blue in Ladakh.',
      'The rain eases. Kerala is at its greenest and the mountains are sharp.',
      'The skies clear and Kangchenjunga comes out. The desert is pleasant again.',
      'Dry almost everywhere. A very good month to not be at your desk.',
      'Peak season on the coast and snow in Gulmarg. Book early.'],
    place: id => places.find(p => p.id === id),
    inr: n => '₹' + n.toLocaleString('en-IN'),
    img: (id, n, small) => `assets/img/${id}-${n}${small ? '-s' : ''}.webp`,
  };
})();
