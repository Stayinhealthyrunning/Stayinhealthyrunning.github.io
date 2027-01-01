// Visa Åre och Idre först när respektive lopp har analyserbara resultat från 2026.
export const races = [
{
  "key": "salen",
  "name": "Fjällmaraton Sälen",
  "description": "Jämför löpare på 21 och 42 km genom Sälenfjällen. Följ mellantiderna i 3D och planera ditt lopp.",
  "distances": [
    "21 km",
    "42 km"
  ],
  "years": [
    2024,
    2025,
    2026
  ],
  "terrain": "trail",
  "status": "Tillgänglig",
  "available": true,
  "url": "/fjallmaraton-salen-splits/",
  "image": "/fjall/salen.webp",
  "imageAlt": "Illustration av Fjällmaraton Sälen",
  "imagePosition": "center center"
},
{
  "key": "are",
  "hidden": true,
  "name": "Fjällmaraton Årefjällen",
  "description": "Analysera resultat från 2018–2020. Utforska fem referensbanor i 3D från 2022, 2023 och 2026.",
  "distances": [
    "27 km",
    "43 km",
    "100 km"
  ],
  "years": [
    2018,
    2019,
    2020
  ],
  "terrain": "trail",
  "status": "Tillgänglig",
  "available": true,
  "url": "/fjallmaraton-arefjallen-splits/",
  "image": "/fjall/are.webp",
  "imageAlt": "Illustration av Fjällmaraton Årefjällen",
  "imagePosition": "center center"
},
{
  "key": "idre",
  "name": "Idre Fjällmaraton",
  "description": "Analysera Idre Fjällmaraton 2026 med sökbara resultat, registrerade mellantider och individuella insikter. Utforska äldre banreferenser separat.",
  "distances": [
    "18 km",
    "28 km",
    "45 km"
  ],
  "years": [
    2026
  ],
  "terrain": "trail",
  "status": "Resultat 2026",
  "available": true,
  "url": "/idre-fjallmaraton-splits/",
  "image": "/fjall/idre.webp",
  "imageAlt": "Illustration av Idre Fjällmaraton",
  "imagePosition": "center center"
},
  {
    key: 'uka-pain',
    name: 'UKA PAIN',
    description: 'Följ löparna genom Älvdalens skogar i en kartduell i 3D. Jämför mellantider och planera ditt lopp med resultat från 2021–2026.',
    url: '/uka-pain-splits/',
    image: '/uka-pain-splits/skog.webp',
    imageAlt: 'Två traillöpare på en stenig stig i skogen',
    imagePosition: 'center center',
    status: 'Tillgänglig',
    available: true,
    terrain: 'trail',
    distances: ['28 km', '50–52 km', '100–102 km', '100 miles'],
    years: [2021, 2022, 2023, 2024, 2025, 2026]
  },
  {
    key: 'satila-trail',
    name: 'Sätila Trail',
    description: 'Interaktiv analys av Sätila Trail Run med resultat, mellantider, banprofiler, kartor och historik.',
    url: '/satila-splits/',
    image: '/satila-splits/assets/hero.webp?v=20261005-publish1',
    imageAlt: 'Traillöpare i skogslandskapet kring Sätila och Lygnern',
    imagePosition: 'center center',
    status: 'Tillgänglig',
    available: true,
    terrain: 'trail',
    distances: ['22 km', '43 km', '85 km'],
    years: []
  },
  {
    key: 'osterlen-spring-trail',
    name: 'Österlen Spring Trail',
    description: 'Interaktiv analys av Österlen Spring Trail med resultat, pacing, banor, kartor och historik.',
    url: '/osterlen-spring-trail-analys/',
    image: '/assets/osterlen-spring-trail-card.webp?v=20260930-ost1',
    imageAlt: 'Löpare på kuststig vid havet på Österlen med blommande träd och kustlandskap',
    imagePosition: 'center 56%',
    status: 'Tillgänglig',
    available: true,
    terrain: 'trail',
    distances: ['5 km', '13–14 km', '21–22 km', '60 km'],
    years: []
  },
  {
    key: 'gotaleden',
    name: 'Gotaleden',
    description: 'Interaktiv analys av Gotaleden Stafett & Ultra med delsträckor, banprofil, kartor och replay.',
    url: '/gotaleden-splits/',
    image: '/assets/gotaleden-card-sharp.jpg?v=20260930-sharp5',
    imageAlt: 'Kvinnlig traillöpare i gul tröja, korta löpartajts och löparryggsäck, sedd bakifrån på stig genom grön lövskog',
    imagePosition: 'center center',
    status: 'Tillgänglig',
    available: true,
    terrain: 'trail',
    distances: ['stafett', 'ultra'],
    years: []
  },
  {
    key: 'ultravasan',
    name: 'Ultravasan',
    description: 'Djupanalys av UV90 och UV45 med resultat, pacing, replay, banprofil och historik.',
    url: '/ultravasan-analys/',
    image: '/assets/hero-approved.jpg',
    imageAlt: 'Löpare på spång genom skogslandskap i varmt kvällsljus',
    imagePosition: '84% 16%',
    status: 'Tillgänglig',
    available: true,
    terrain: 'trail',
    distances: ['45 km', '90 km'],
    years: []
  },
  {
    key: 'gax100',
    name: 'GAX100 Splits',
    description: 'Utforska The GAX 100 miles med resultat från 14 upplagor, mellantider, löparjämförelser, kartor och personlig loppplan.',
    url: 'https://stayinhealthyrunning.github.io/TheGAX100-splits/',
    image: 'https://stayinhealthyrunning.github.io/TheGAX100-splits/assets/hero-ales-stenar-trail-runners.webp',
    imageAlt: 'Traillöpare längs den skånska kusten vid Ales stenar',
    imagePosition: 'center center',
    status: 'Tillgänglig',
    available: true,
    terrain: 'trail',
    distances: ['100 miles'],
    years: []
  },
{
  "key": "sandsjobacka-trail",
  "name": "Sandsjöbacka Trail",
  "description": "Planera långpasset över hedarna. Jämför två sluttider och se när du behöver passera varje etapp.",
  "url": "/sandsjobacka-trail-splits/",
  "image": "/sandsjobacka-trail-splits/sommar.webp",
  "imageAlt": "Illustration. Löpare bland blommande ljung och tallar i kvällssol",
  "imagePosition": "center 75%",
  "status": "Loppplan",
  "available": true,
  "terrain": "trail",
  "distances": [
    "31 km",
    "60 km",
    "96 km",
    "185 km",
    "15 km",
    "30 km · kväll",
    "30 km · dag",
    "90 km",
    "22 km",
    "25 km",
    "30 km",
    "44 km",
    "82 km"
  ],
  "years": [
    2026,
    2025,
    2024,
    2023,
    2018,
    2017
  ]
},
{
  "key": "ecotrail-stockholm",
  "name": "EcoTrail Stockholm",
  "description": "Från skogsstig till stad. Välj årgång och se hur tempot påverkas av dina pauser.",
  "url": "/ecotrail-stockholm-splits/",
  "image": "/ecotrail-stockholm-splits/sommar.webp",
  "imageAlt": "Illustration. Löpare under sommargröna lövträd vid vattnet med Stockholms stadshus i bakgrunden",
  "imagePosition": "center 75%",
  "status": "Loppplan",
  "available": true,
  "terrain": "trail",
  "distances": [
    "16 km",
    "33 km",
    "45 km",
    "80 km",
    "32 km"
  ],
  "years": [
    2026,
    2025,
    2024,
    2023,
    2022,
    2021,
    2019,
    2018
  ]
},
{
  "key": "harno-trail",
  "name": "Härnö Trail",
  "description": "Planera tiden längs kusten. Följ två tidsscheman och stäm av en egen passage.",
  "url": "/harno-trail-splits/",
  "image": "/harno-trail-splits/sommar.webp",
  "imageAlt": "Illustration. Löpare på solvarma kustklippor under en tall",
  "imagePosition": "center 75%",
  "status": "Loppplan",
  "available": true,
  "terrain": "trail",
  "distances": [
    "21 km",
    "Trippel 40 km",
    "17,8 km",
    "20,8 km",
    "22,2 km"
  ],
  "years": [
    2026,
    2025,
    2024,
    2023,
    2022,
    2021,
    2020,
    2019,
    2018,
    2017,
    2016
  ]
},
{
  "key": "black-river-run",
  "name": "Black River Run",
  "description": "Räkna på varvtider, vilopauser och målgång efter midnatt. Du väljer själv antal varv.",
  "url": "/black-river-run-splits/",
  "image": "/black-river-run-splits/sommar.webp",
  "imageAlt": "Illustration. Pannlampan lyser upp skogsstigen intill ån",
  "imagePosition": "center 75%",
  "status": "Loppplan",
  "available": true,
  "terrain": "trail",
  "distances": [
    "10 miles",
    "20 miles",
    "Instegsultra 48 km",
    "50 miles",
    "100 miles"
  ],
  "years": [
    2026,
    2025,
    2024,
    2023,
    2022,
    2021
  ]
},
{
  "key": "kullamannen",
  "name": "Kullamannen",
  "description": "Jämför distanserna på Kullahalvön och se vilken fart som krävs för din måltid.",
  "url": "/kullamannen-splits/",
  "image": "/kullamannen-splits/sommar.webp",
  "imageAlt": "Illustration. Löpare högt över vågorna på Kullaberg vid solnedgången",
  "imagePosition": "center 75%",
  "status": "Loppplan",
  "available": true,
  "terrain": "trail",
  "distances": [
    "North Shore · 22 km",
    "Seventh Seal · 53 km",
    "Sprint Ultra · 108 km",
    "Ultra 100 Miles · 168 km",
    "Ultra 100 Miles · 173 km",
    "Seventh Seal · 56,9 km",
    "Sprint Ultra · 104 km",
    "Ultra 100 Miles · 159,9 km",
    "22 km",
    "44 km",
    "109 km",
    "100 miles",
    "66 km",
    "Dödens Zon",
    "45 km"
  ],
  "years": [
    2026,
    2025,
    2024,
    2019,
    2017,
    2016,
    2015,
    2013
  ]
},
{
  "key": "hoga-kusten-trail",
  "name": "Höga Kusten Trail",
  "description": "Planera din dag längs Höga Kusten. Jämför två tidsmål och följ din plan etapp för etapp.",
  "url": "/hoga-kusten-trail-splits/",
  "image": "/hoga-kusten-trail-splits/sommar.webp",
  "imageAlt": "Illustration. Löpare på en klippa med utsikt över öar och skogklädda höjder",
  "imagePosition": "center 75%",
  "status": "Loppplan",
  "available": true,
  "terrain": "trail",
  "distances": [
    "18 km",
    "28 km",
    "32 km",
    "45 km",
    "17 km",
    "15 km",
    "26 km",
    "25 km",
    "43 km",
    "23 km"
  ],
  "years": [
    2026,
    2025,
    2024,
    2023,
    2022,
    2021,
    2020,
    2019,
    2018,
    2017,
    2016,
    2015,
    2014
  ]
},
  {
    key: 'future',
    name: 'Fler lopp på väg',
    description: 'Fler spännande lopp kommer snart till Loppanalys.',
    url: null,
    image: '/assets/future-card.jpg',
    imageAlt: '',
    imagePosition: 'center center',
    status: 'Kommer snart',
    available: false,
    terrain: 'trail',
    distances: [],
    years: []
  }
].filter(race => !race.hidden);


