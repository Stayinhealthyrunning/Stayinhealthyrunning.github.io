// Samma begrepp och exempel i alla lopp. Rubrik, förklaring och vid behov ett exempel.
const topics = new Map();
function add(key, title, text, example='') {
  topics.set(key, {title, text, example});
}
function section(title, text, example='') { add(title,title,text,example); }
section('Loppet i siffror','Siffrorna gäller valt år och vald distans. Börja med hur många som startade och fullföljde. Medianen visar hur lång tid en löpare mitt i fältet behövde.','Om listan bara innehåller målgångar går det inte att se hur många som egentligen bröt.');
add('starters','Startande','Här räknas de som gick i mål och de som registrerades som brutna. Den som inte startade (DNS) räknas bort.','Med 90 målgångar och 10 avbrott blir det 100 startande, även om ytterligare 15 var anmälda.');
add('finishers','Fullföljde','Andelen visar hur många av de registrerade startande som nådde mål.','Om 80 av 100 startande går i mål är andelen 80 %. Om källan bara visar målgångar kan siffran bli 100 %.');
add('dnf','Bröt loppet','DNF betyder att löparen startade men inte fullföljde. En sista mellantid visar hur långt vi kan följa löparen. Den räknas inte som en sluttid.','DNS betyder att löparen aldrig startade och är en separat grupp.');
add('median','Median och medeltid','Sortera sluttiderna från snabbast till långsammast. Medianen är tiden i mitten. Finns två mittentider används deras genomsnitt. Medeltiden är summan av alla tider delad med antalet målgångar.','Med tiderna 4, 5 och 9 timmar är medianen 5 timmar och medeltiden 6 timmar.');
add('fastest','Snabbast','Den kortaste sluttiden i den valda upplagan visas överst. Finns klassresultat visas också den snabbaste tiden för kvinnor (K) och män (M).');
add('search','Hitta din löpare','Skriv några bokstäver i namnet. Välj Alla år för att söka på samma distans över flera år. Öppna namnet för en personlig analys.','Välj lägger till resultatet i jämförelsen. Stjärnan sparar det till senare.');
add('database','Resultatdatabas','Kombinera sökning med år, klass och status där de finns. Sortera på tid för att hitta de snabbaste eller på namn för att hitta en löpare.','Får du inga träffar? Nollställ filtren och börja med en del av efternamnet.');
add('profile','Löparanalys','Totalplatsen jämför löparen med hela fältet. Andel i mål visar hur många av dem som fullföljde som var i mål vid samma tid eller tidigare. En lägre andel innebär en placering längre fram.','20 % betyder att ungefär en av fem hade gått i mål. Mot median visar tidsskillnaden på delsträckan. −2 min betyder två minuter snabbare än mitten av fältet.');
section('Valda löpare','De två första valen visas i direktjämförelsen. Välj fler från samma år och distans för gemensam uppspelning. Ta bort ett val för att byta löpare.');
add('duel','Jämför två lopp','Välj två målgångar. Vid gemensamma kontroller räknas den första löparens tid minus den andras. Vid olika år kan du i stället jämföra hur långt fram i respektive startfält löparna kom.','Om löpare 1 passerar efter 52 minuter och löpare 2 efter 55 minuter blir luckan −3 minuter. Löpare 1 leder.');
add('map','Kartduell i 3D','Välj löpare från samma år och distans eller använd en toppknapp. Starta uppspelningen och dra i tidsreglaget för att hoppa till en viss del av loppet.','Läget uppskattas med jämn fart mellan kända tider. Finns bara sluttid antas jämn fart hela vägen. En referensbana kan skilja sig från årets bana.');
add('replay','Följ loppet','Välj löpare från samma upplaga och starta uppspelningen. Markörerna visar hur stor del av loppet var och en beräknas ha klarat. Saknas en karta används en distansskala.','Utan mellantider hamnar en löpare med fyra timmars sluttid halvvägs efter två timmar. Det verkliga tempot kan ha varierat.');
add('segments','Delsträckelabbet','Välj två intilliggande kontroller genom att välja en delsträcka. Deltiden är skillnaden mellan passeringstiderna. Jämför minuter per kilometer för att se var farten sjönk.','Passering efter 1 timme och sedan 1 timme 30 minuter ger 30 minuter på sträckan. Är den 5 km blir tempot 6 min/km.');
add('interval','Välj en egen delsträcka','Välj en startpunkt och en senare kontroll. Du kan hoppa över flera kontroller. Jämförelsen gäller fullföljande med tid vid båda punkterna.','Snabbaste tid visar vem som tog sig fram fortast. Högst fart mot eget snitt visar vem som ökade mest jämfört med sin egen snittfart.');
add('planning','Personlig loppplan','Ange måltiden inklusive alla pauser. Välj jämn fart eller låt tidigare löpares fördelning av tiden styra. För en historisk plan krävs minst fem kompletta tidsserier. Annars fördelas löptiden efter avstånd.','Med målet 5 timmar och totalt 15 minuters paus återstår 4 timmar och 45 minuter för löpningen. Passering är ankomst före pausen.');
add('distribution','Vad hände i loppet?','Här ser du hur tätt löparna kom i mål och vilken tid som krävdes för en viss placering. Sluttiderna gäller dem som fullföljde. Välj klass där det går för att ändra jämförelsegruppen.','En liten spridning mellan P25 och P75 betyder att den mittersta halvan av löparna gick i mål nära varandra i tid.');
add('history','Loppet genom åren','Jämför samma distans över flera år. Titta på antalet startande, andelen som gick i mål och mediantiden tillsammans. Kontrollera banlängd och banversion innan du jämför tider.','En snabbare median ett år kan bero på kortare bana, bättre väder eller ett annat startfält.');
add('classes','Klasser och fart genom loppet','Följ varje klass från kontroll till kontroll. Mediantempo visar hur många minuter en kilometer tog. Fartindex visar hur fort löparna sprang jämfört med sin egen snittfart.','En klass kan vara snabbare i minuter per kilometer men ändå ha tappat mer fart jämfört med sitt eget snitt.');
add('course','Banan i detalj','Följ banlinjen och läs av höjdprofilen från start till mål. En brant uppgång visar att många höjdmeter tas på kort sträcka. Kontrollera vilket år spåret gäller.','GPX-längden mäts längs spåret. Tidtagarens angivna distans används för tempo och kan skilja sig något.');
section('Lopp som sticker ut','Byt mått för att hitta olika prestationer. En stark avslutning jämför sista sträckan med löparens eget tempo. Jämnast tempo premierar liten variation mellan delsträckorna.','En löpare kan avsluta starkast i förhållande till sin egen fart utan att ha snabbast sluttid.');
section('Klubbjämförelse','Välj föreningar och jämför antal målgångar och mediantid. Minst fem målgångar behövs för att en förening ska visas. Alla klasser räknas ihop.');
section('Klubbstatistik','Här visas den förening som har minst fem målgångar. Medianen är tiden mitt i föreningens sorterade sluttider.');
section('Sparade lopp','Tryck på stjärnan vid ett resultat för att spara det. Här ser du dina sparade resultat för den valda distansen. Tryck på stjärnan igen för att ta bort ett enskilt resultat.');
section('Så fungerar analysen','Här hittar du källan till tiderna och hur beräkningarna görs. Antal och placeringar gäller de resultat som ingår i analysen. Ett streck betyder att värdet saknas eller att underlaget är för litet.');
section('Tid från start','Varje punkt visar hur länge löparen har varit ute sedan starten. Skillnaden mellan två efterföljande punkter är tiden på just den delsträckan.','Om en linje visar medianen representerar den mitten av fältet vid varje kontroll. Det kan vara olika löpare.');
section('Placering vid passering','Placering 1 ligger högst i diagrammet. Varje kontroll räknas för sig bland löpare med registrerad tid. En stigande linje betyder att placeringen förbättrats.');
section('Placering genom loppet','Följ de två linjerna för att se vem som låg bäst till vid varje kontroll. En högre punkt är en bättre placering. Avståndet mellan linjerna visar platser, inte minuter.');
section('Tempo mot fältet','Noll motsvarar delsträckans mediantid. Positiva värden betyder att löparen behövde mindre tid än medianen.','Om medianen var 50 minuter och löparen tog 45 minuter är tidsvinsten 10 %.');
section('Segmentduellen','Varje delsträcka med tid för båda löparna är en egen tävling. Kortast deltid vinner. Lika tider räknas för sig.','Det går att vinna flest delsträckor och ändå förlora totalt om man tappar mycket tid på en enda sträcka.');
section('Tidslucka vid kontrollerna','Noll betyder att löparna passerade efter lika lång tid. Under noll leder den första löparen. Över noll leder den andra.','När luckan går från −5 till −2 minuter har den andra löparen tagit in tre minuter.');
section('Start och målgång','Staplarna visar hur resultatlistan fördelas mellan målgång, avbrott och utebliven start. Andelen som fullföljde bland startande räknas utan dem som inte startade.');
section('Klasser och kön','Jämför antal startande och andel som fullföljde inom varje klass. Medianen visar mitten av sluttiderna, medan medeltiden påverkas mer av ovanligt långa tider.');
section('Pallplatser','Här visas de första placeringarna i den angivna gruppen. Till ettan anger hur lång tid efter segraren löparen kom i mål.');
section('Tid mot placering','Läs från snabbaste till långsammaste sluttid. En flack del av kurvan betyder att många löpare gick i mål tätt. Där kan några sekunder motsvara flera placeringar.');
section('Vad räcker tiden till?','Ange en tänkt sluttid och välj Visa placering. Du jämförs med den valda upplagans resultat.','Om 24 löpare hade kortare tid skulle din tid räcka till plats 25.');
section('Percentiler och målgång','P25 är tiden då ungefär en fjärdedel av dem som fullföljde hade gått i mål. P50 är medianen och P75 motsvarar tre fjärdedelar. Gränserna kan ligga mellan två uppmätta tider.','Om P25 är 4 timmar och P75 är 5 timmar gick den mittersta halvan i mål inom en timme.');
section('Prestationer som sticker ut','Jämför vinnartiden med tiderna runt mitten av fältet. Värdena beror på vilken grupp du har valt. En tid nära medianen är typisk för gruppen.');
section('När gick fältet i mål?','Varje stapel motsvarar ett tidsintervall. Ju högre stapel, desto fler löpare gick i mål då. Välj en stapel för att se resultaten i intervallet.');
section('Loppets puls','Kurvan visar hur stor andel av dem som fullföljde som hunnit i mål vid varje tidpunkt. Där kurvan är brant kom många löpare i mål på kort tid.','Vid 50 % har hälften gått i mål.');
section('Hur många har en mellantid?','Täckning är andelen fullföljande som har en registrerad tid vid kontrollen. En saknad tid kan bero på en missad registrering.','Om 90 av 100 har en tid är täckningen 90 %. De övriga tio saknas i den jämförelsen.');
section('Delsträckornas karaktär','Jämför tempo och fartindex för att hitta sträckor där många saktade ner. Spridning visar tidsskillnaden mellan P25 och P75.','Fartindex 80 % betyder att farten var fyra femtedelar av den egna snittfarten. Tabellen visar medianen av löparnas index.');
section('Placeringsexpressen','Här visas de som vann flest platser på den valda delsträckan. '+(location.pathname.includes('uka-pain-splits')?'Jämförelsen gäller fullföljande med tider vid alla kontroller.':'Jämförelsen gäller fullföljande med båda passeringarna.')+' Vid start finns ingen inbördes placering.','Från plats 37 till 29 innebär åtta vunna platser.');
section('Sista passering före avbrott','Här grupperas de som bröt efter sin sista registrerade kontroll. Ett avbrott kan ha skett senare längs banan. Ingen passering betyder att första kontrolltiden saknas.');
section('Fältet genom loppet','Registrerade tider visar hur många som har en passering. Medianen gäller fullföljande med tid där. P25–P75 visar tidsintervallet för den mittersta halvan.');
section('Klasser × delsträckor','Varje ruta jämför klassens mediantid med hela fältets på samma sträcka. Ett lägre procenttal betyder kortare tid.','Om klassens median är 18 minuter och fältets är 20 minuter blir värdet 90 %.');
section('Snabbast på vald delsträcka','Listan sorteras på tiden mellan de två kontrollerna, oavsett placering i mål. Byt delsträcka för att se vilka som var snabbast just där.');
section('Snabbast på sista delsträckan','Tiden gäller hela sträckan från sista mellantiden till mål. Den mäter alltså även det som hände före själva spurten.');
section('Deltagande och målgång','Jämför hur många som startade och gick i mål varje år. Fler målgångar kan bero på ett större startfält. Jämför därför även andelen som fullföljde.');
section('Deltagande per klass','Varje linje följer antalet startande i en klass från år till år. Läs av samma år på båda linjerna för att jämföra grupperna.');
section('Mediantid per år','Varje punkt visar mitten av det årets sluttider. En lägre tid betyder att mitten av fältet tog sig runt snabbare. Saknade punkter kan bero på för få tider.');
section('Fullföljande per år','Andelen är antalet målgångar delat med antalet startande för respektive år. Ett år med färre målgångar kan ändå ha högre andel fullföljande.');
section('Mediantempo per delsträcka','Jämför klassernas tid per kilometer på samma delsträcka. Ett lägre värde betyder snabbare löpning.','5 minuter per kilometer är en minut snabbare per kilometer än 6 minuter.');
section('Fart jämfört med egen snittfart','För varje löpare delas farten på sträckan med snittfarten i hela loppet. Kurvan visar mittenvärdet i klassen.','110 % innebär 10 % högre fart än eget snitt. Det är hastighet som jämförs, inte minuter per kilometer.');
section('Sista passering per klass','Jämför den sista registrerade kontrollen för dem som bröt i respektive klass. Tänk på att klasserna kan ha olika många startande.');
section('Hur långt nådde startfältet?','En senare mätning visar att löparen tog sig minst så här långt, även om tiden vid just den här kontrollen saknas. Procenten räknas av de startande i klassen.');
section('Antal i mål','Staplarna visar hur många i varje förening som fullföljde. En längre stapel betyder fler målgångar, oavsett tid.');
section('Tempo och tid','Jämför föreningarnas mediantid och motsvarande tempo. Poster omfattar även resultat utan målgång. Bara målgångar används för sluttiderna.');
section('Dödens Zon','Välj år och upp till fem löpare. Den snabbaste i ditt val är jämförelsepunkt. Medianen gäller hela årets lista. Eftersom distansen är osäker jämförs bara sluttider.','+3 minuter mot snabbast innebär att löparen tog tre minuter längre tid än den snabbaste du valt.');
section('Din tidsplan','Ange två måltider med pauser inräknade. Paus per stopp gäller varje etappgräns före mål. Där höjddata finns får stigningarna extra tid. Starta uppspelningen för att jämföra planerna.','Fyra etapper ger tre stopp. Fem minuter per stopp tar alltså 15 minuter av måltiden.');
section('Min passage','Ange hur långt du har sprungit och tiden sedan start, inklusive stopp. Du får se hur du ligger till mot plan A och B på den platsen.','Om planen säger 2 timmar och du passerar efter 1 timme och 55 minuter ligger du fem minuter före.');
section('Passager för plan A','Läs varje rad som en punkt på vägen mot mål. Ankomst är före en eventuell paus. Välj en sträcka för att hoppa dit i uppspelningen. Etappgränserna kan vara egna beräkningspunkter.');
section('Årgångar och distanser','Välj år och distans för att byta underlag i planeringen. Kontrollera längden innan du jämför olika år. Använd länken till analysen om du vill söka efter en löpare.');
section('Fjället längs banan','Stigning summerar alla uppförsbackar. Topp anger den högsta höjden över havet. Trädtäckt visar hur stor del av spåret som går genom skog.','Två stigningar på 100 meter ger totalt 200 höjdmeter även om du kommer tillbaka till starthöjden.');
section('Höjd längs banan','Läs från start till mål. Höjden visas över havet. När flera år visas jämförs samma andel av banan.','Halvvägs på en bana på 40 km är vid 20 km. På en bana på 44 km är det vid 22 km. Punkterna kan ligga på olika platser.');
section('Spela upp egna tider','Ange din sluttid. Har du mellantider anger du tiden från start vid varje punkt. Fler kända tider gör att uppspelningen kan visa tempoväxlingar.','Om du når den första punkten efter 45 minuter och nästa 30 minuter senare anger du 0:45 och 1:15.');
section('Planera din tid längs spåret','Ange sluttid och total paustid. Med hänsyn till stigning räknas 100 höjdmeter uppför som en extra kilometer när löptiden fördelas. Den verkliga distansen ändras inte.');
section('Kartduell','Starta uppspelningen för att se hur avstånden ändras. Dra i reglaget för att hoppa i tiden och byt kamera för att följa en löpare eller se mer av banan. Positionerna är uppskattningar mellan registrerade tider.');
section('Årets profil och banversioner','Kontrollera vilket år spåret kommer från. En referensbana används för att visa loppet när årets spår saknas. Löptiderna gäller fortfarande den upplaga du har valt.');
section('Prova en annan banversion i 3D','Spela upp samma tider på ett annat spår. Läget flyttas efter hur stor andel av loppet som är avklarad. Kontrollernas verkliga platser kan därför skilja sig åt.');
section('Jämför två egna sluttider','Ange två tider för samma distans. Uppspelningen antar jämn fart mellan start och mål och visar hur luckan skulle växa. Den tar inte hänsyn till var löparna stannade eller bytte tempo.');
section('Höjd och skog längs spåret','Se hur höjd och trädtäckning skiftar längs banan. En öppen del kan vara mer utsatt för vind. Kartan visar terrängen, inte vädret på tävlingsdagen.');
section('Dina mellantider vid valfria punkter','Välj en punkt längs banan och fyll i tiden från start. Avstånden och tiderna måste öka i samma ordning. Använd den sammanlagda tiden, även om klockan visar varvtider.');
section('Banan i detalj','Banan visas när det finns ett användbart spår. Utan spår kan du fortfarande jämföra sluttider och eventuella mellantider.');
section('Tider och mellantider','En passering visar tiden från start. Välj en tid för att gå till det ögonblicket i uppspelningen. Saknas en tid går det inte att avgöra exakt när löparen passerade.');
section('Mittenhälftens spridning','Skillnaden mellan P75 och P25 visar hur tätt mitten av fältet ligger. En liten skillnad betyder jämna tider.','Om P25 är 50 minuter och P75 är 62 minuter är spridningen 12 minuter.');
section('Andel i mål','Det här är andelen av dem som fullföljde som hade gått i mål senast vid löparens sluttid. Vid olika år räknas varje andel i sitt eget fält.','Plats 10 av 100 utan delad placering ger 10 %. Plats 10 av 200 ger 5 %.');
section('Fartindex','Löparens hastighet på delsträckan delas med den egna hastigheten för hela loppet. 100 % betyder samma fart.','Vid 10 km/h på delsträckan och 8 km/h i snitt blir fartindex 125 %.');
section('Mot median','Löparens deltid minus mittenvärdet på samma sträcka. Ett minustecken visar att löparen var snabbare än medianen.','28 minuter jämfört med en median på 30 minuter ger −2 minuter.');
section('Vunna platser','Jämför positionen vid två kontroller inom samma grupp. Ett positivt värde betyder att löparen flyttade fram. Vid start finns ingen inbördes placering.');
add('timeRace','Tidsduell','Jämför dina två tidsplaner vid samma tidpunkt. Starta uppspelningen eller dra i reglaget. Du ser hur långt varje plan har kommit, inklusive pauser.','Om A är vid 12 km och B vid 10 km är skillnaden 2 km. En referenskarta visar uppskattade lägen på spåret.');
section('Kartkontroller','Välj följvy för att se banan bakom löparen eller helikopter för en större överblick. Med tidsreglaget kan du hoppa fram till ett särskilt avsnitt. Hastigheten ändrar bara hur snabbt loppet spelas upp.');
section('Löparfigurer','Färger och nummer hjälper dig att känna igen löparna. Du kan ändra hur figurerna visas utan att påverka tider, placeringar eller avstånd.');
section('Välj 2–4 löpare ur en resultatlista','Sök efter en tid eller ett radnummer. Välj löparna i den ordning du vill ge dem färger. Jämför samma bana för att kunna följa avstånden i kartan.');
section('Läs tidsfil från enheten','Välj först bana och år. Kontrollera att filens första rad matchar ditt val. Använd sedan tidsformatet i exemplet vid filväljaren.');
section('Egna tider och mellantider','Ange en löpare per rad. Sluttiden är hela tiden från start till mål. Om du lägger in mellantider ska även dessa räknas från start.');
const popup = document.createElement('dialog');
popup.id='raceGuide';
popup.setAttribute('aria-labelledby','guideHeading');
popup.innerHTML='<form method="dialog"><button autofocus type="submit">Stäng</button></form><h2 id="guideHeading"></h2><p></p><p class="guideExample"></p>';
document.body.append(popup);
document.addEventListener('click', event=>{
  const button=event.target.closest('button[data-help]');
  if(!button)return;
  const topic=topics.get(button.dataset.help);
  if(!topic)return;
  event.preventDefault();
  event.stopPropagation();
  popup.querySelector('h2').textContent=topic.title;
  popup.querySelector('p').textContent=topic.text;
  const extra=popup.querySelector('.guideExample');
  extra.hidden=!topic.example;
  extra.textContent=topic.example;
  popup.showModal();
  popup.scrollTop=0;
},true);
popup.addEventListener('click',event=>{
  if(event.target!==popup)return;
  const r=popup.getBoundingClientRect();
  if(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom)popup.close();
});
// Resultatvyerna skapas på nytt vid byte av klass, löpare, år och distans.
const selector='h2,h3,summary,.metric>span,th';
function attach(node){
  if(node.closest('dialog')||node.querySelector('button,a')||node.closest('.sectionTop')?.querySelector('[data-help]'))return;
  const name=node.textContent.trim();
  let key=node.id==='runnerTitle'?'profile':name;
  if(node.id==='mode')key='timeRace';
  if(name.startsWith('Följ loppet ·'))key='replay';
  for(const prefix of ['Dödens Zon','Pallplatser','Snabbast på sista delsträckan','Tider och mellantider'])
    if(name.startsWith(prefix))key=prefix;
  if(!topics.has(key))return;
  if(node.matches('th')&&!['Fartindex','Mot median','Vunna platser'].includes(key))return;
  if(node.matches('.metric>span')&&!['Andel i mål','Mittenhälftens spridning'].includes(key))return;
  const b=document.createElement('button');
  b.type='button';
  b.className='guideIcon';
  b.dataset.help=key;
  b.setAttribute('aria-label','Om '+topics.get(key).title);
  b.setAttribute('aria-haspopup','dialog');
  node.append(b);
}
function scan(root){
  if(root.nodeType!==1||root.matches('svg,button,dialog'))return;
  if(root.matches(selector))attach(root);
  root.querySelectorAll(selector).forEach(attach);
}
scan(document.body);
const observer=new MutationObserver(records=>{
  for(const record of records){
    if(record.target.matches('h2#mode,summary'))attach(record.target);
    for(const child of record.addedNodes)if(child.isConnected)scan(child);
  }
});
observer.observe(document.querySelector('main')||document.body,{childList:true,subtree:true});
