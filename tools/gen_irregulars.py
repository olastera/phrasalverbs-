"""Genera contingut/irregulars.json i en valida la coherència.

Ús: python3 tools/gen_irregulars.py contingut/irregulars.json

Cada verb: (infinitiu, passat, participi, significat, nivell,
            exemple passat, traducció, exemple participi, traducció, confusions, nota)
- passat i participi: formes vàlides separades per "/" (la primera és la principal).
- Els exemples contenen la forma EXACTAMENT un cop (el script hi posa el forat).
- confusions: infinitius d'altres verbs de la llista que es confonen amb aquest.
- Els distractors es generen sols (forma regularitzada, l'altra forma, verbs confusibles...)
  i el script comprova que cap distractor sigui una forma vàlida del verb.
"""
import json, re, sys
from collections import Counter

V = [
# ── NIVELL 1: els imprescindibles ──
("be","was/were","been","ser, estar",1,
 "I was very tired after the match.","Estava molt cansat després del partit.",
 "Have you ever been to London?","Has estat mai a Londres?",[],
 "*was* amb I/he/she/it; *were* amb you/we/they."),
("have","had","had","tenir, haver",1,
 "We had a great time at the party.","Ens ho vam passar molt bé a la festa.",
 "She has had the same phone for five years.","Fa cinc anys que té el mateix mòbil.",[],""),
("do","did","done","fer",1,
 "I did my homework before dinner.","Vaig fer els deures abans de sopar.",
 "Have you done the exercises yet?","Ja has fet els exercicis?",["make"],""),
("go","went","gone/been","anar",1,
 "We went to the beach last Sunday.","Diumenge passat vam anar a la platja.",
 "Mum has gone to the supermarket.","La mare ha anat al súper.",[],
 "*has gone*: hi ha anat i encara hi és; *has been*: hi ha anat i ja ha tornat."),
("get","got","got/gotten","aconseguir, rebre, arribar",1,
 "I got a new bike for my birthday.","Pel meu aniversari em van regalar una bici nova.",
 "Your English has got much better.","El teu anglès ha millorat molt.",[],
 "*gotten* és la forma americana."),
("make","made","made","fer, fabricar",1,
 "My grandmother made a chocolate cake.","La meva àvia va fer un pastís de xocolata.",
 "This table is made of wood.","Aquesta taula és feta de fusta.",["do"],""),
("say","said","said","dir",1,
 "She said that she was busy.","Va dir que estava enfeinada.",
 "Nobody has said anything about the exam.","Ningú no ha dit res de l'examen.",["tell"],
 "*say something*, però *tell somebody something*."),
("tell","told","told","dir, explicar",1,
 "He told me a funny story.","Em va explicar una història divertida.",
 "I have told you a hundred times!","T'ho he dit cent vegades!",["say"],""),
("see","saw","seen","veure",1,
 "We saw a great film last night.","Ahir a la nit vam veure una pel·lícula molt bona.",
 "I have never seen snow.","No he vist mai la neu.",[],""),
("come","came","come","venir",1,
 "My cousins came to visit us in August.","Els meus cosins van venir a veure'ns a l'agost.",
 "Winter has come early this year.","Aquest any l'hivern ha arribat aviat.",[],""),
("take","took","taken","agafar, portar",1,
 "I took a lot of photos on holiday.","Vaig fer moltes fotos de vacances.",
 "Someone has taken my pen!","Algú m'ha agafat el boli!",[],""),
("know","knew","known","saber, conèixer",1,
 "I knew the answer, but I forgot it.","Sabia la resposta, però me la vaig descuidar.",
 "We have known each other since primary school.","Ens coneixem des de primària.",[],""),
("think","thought","thought","pensar, creure",1,
 "I thought the test was easy.","Vaig pensar que l'examen era fàcil.",
 "Have you thought about your future?","Has pensat en el teu futur?",["teach"],
 "No el confonguis amb *taught* (de *teach*)."),
("give","gave","given","donar",1,
 "My uncle gave me fifty euros.","El meu oncle em va donar cinquanta euros.",
 "They have given us a lot of homework.","Ens han posat molts deures.",[],""),
("find","found","found","trobar",1,
 "I found my keys under the sofa.","Vaig trobar les claus sota el sofà.",
 "Scientists have found water on Mars.","Els científics han trobat aigua a Mart.",[],
 "Compte: *to found* (regular: founded) vol dir fundar."),
("become","became","become","esdevenir, tornar-se",1,
 "She became a doctor in 2020.","Es va fer metgessa el 2020.",
 "Mobile phones have become essential.","Els mòbils s'han tornat imprescindibles.",[],""),
("leave","left","left","marxar, deixar",1,
 "The train left at six o'clock.","El tren va sortir a les sis.",
 "I have left my book at home.","M'he deixat el llibre a casa.",[],""),
("feel","felt","felt","sentir-se, sentir",1,
 "I felt nervous before the exam.","Em vaig sentir nerviós abans de l'examen.",
 "I have never felt so happy.","No m'he sentit mai tan feliç.",["fall"],
 "No el confonguis amb *fell* (de *fall*)."),
("put","put","put","posar",1,
 "She put the milk in the fridge.","Va posar la llet a la nevera.",
 "Who has put my shoes here?","Qui m'ha posat les sabates aquí?",[],""),
("bring","brought","brought","portar (cap aquí)",1,
 "Our teacher brought cakes to class.","La professora va portar pastissos a classe.",
 "Have you brought your passport?","Has portat el passaport?",["buy"],
 "*brought* (bring) i *bought* (buy) s'assemblen molt: compte amb la r!"),
("buy","bought","bought","comprar",1,
 "I bought these trainers online.","Vaig comprar aquestes bambes per internet.",
 "We have just bought a new car.","Acabem de comprar un cotxe nou.",["bring"],""),
("begin","began","begun","començar",1,
 "The concert began at nine.","El concert va començar a les nou.",
 "Has the film begun yet?","Ja ha començat la pel·lícula?",[],""),
("keep","kept","kept","guardar, mantenir",1,
 "He kept all his old letters.","Va guardar totes les seves cartes antigues.",
 "She has kept her promise.","Ha complert la seva promesa.",[],""),
("write","wrote","written","escriure",1,
 "Shakespeare wrote Romeo and Juliet.","Shakespeare va escriure Romeu i Julieta.",
 "I have written three essays this week.","Aquesta setmana he escrit tres redaccions.",[],""),
("hear","heard","heard","sentir, escoltar",1,
 "I heard a strange noise last night.","Ahir a la nit vaig sentir un soroll estrany.",
 "Have you heard the news?","Has sentit la notícia?",[],""),
("let","let","let","deixar, permetre",1,
 "My parents let me go to the party.","Els meus pares em van deixar anar a la festa.",
 "They have never let us use our phones in class.","No ens han deixat mai fer servir el mòbil a classe.",[],""),
("meet","met","met","trobar-se, conèixer (algú)",1,
 "I met my best friend at summer camp.","Vaig conèixer la meva millor amiga al casal d'estiu.",
 "Have you met our new neighbour?","Ja coneixes el nostre veí nou?",[],""),
("run","ran","run","córrer",1,
 "He ran ten kilometres on Sunday.","Diumenge va córrer deu quilòmetres.",
 "I have never run a marathon.","No he corregut mai una marató.",[],""),
("pay","paid","paid","pagar",1,
 "Dad paid for the tickets.","El pare va pagar les entrades.",
 "Have you paid the bill?","Has pagat la factura?",[],"Compte: s'escriu *paid*, no ~~payed~~."),
("sit","sat","sat","seure",1,
 "We sat in the front row.","Vam seure a la primera fila.",
 "Have you ever sat in the front row?","T'has assegut mai a la primera fila?",["set"],""),
("speak","spoke","spoken","parlar",1,
 "She spoke to the headteacher.","Va parlar amb la directora.",
 "English is spoken all over the world.","L'anglès es parla arreu del món.",[],""),
("read","read","read","llegir",1,
 "I read that book last summer.","Vaig llegir aquest llibre l'estiu passat.",
 "Have you read the instructions?","Has llegit les instruccions?",[],
 "S'escriu igual, però el passat i el participi es pronuncien /red/."),
("grow","grew","grown","créixer, cultivar",1,
 "My little brother grew a lot last year.","El meu germà petit va créixer molt l'any passat.",
 "The town has grown very fast.","El poble ha crescut molt de pressa.",[],""),
("lose","lost","lost","perdre",1,
 "Our team lost the final.","El nostre equip va perdre la final.",
 "I have lost my wallet.","He perdut la cartera.",[],"No el confonguis amb l'adjectiu *loose* (fluix)."),
("fall","fell","fallen","caure",1,
 "She fell off her bike.","Va caure de la bici.",
 "Prices have fallen this month.","Els preus han baixat aquest mes.",["feel"],
 "*fell* (fall) i *felt* (feel) es confonen molt."),
("send","sent","sent","enviar",1,
 "I sent you a message yesterday.","Ahir et vaig enviar un missatge.",
 "Have you sent the email?","Has enviat el correu?",["spend"],""),
("build","built","built","construir",1,
 "They built a new hospital in 2019.","El 2019 van construir un hospital nou.",
 "This bridge was built by the Romans.","Aquest pont el van construir els romans.",[],""),
("understand","understood","understood","entendre",1,
 "I understood everything the teacher said.","Vaig entendre tot el que va dir la professora.",
 "Have you understood the question?","Has entès la pregunta?",[],""),
("eat","ate","eaten","menjar",1,
 "We ate pizza on Friday.","Divendres vam menjar pizza.",
 "Have you ever eaten sushi?","Has menjat mai sushi?",[],""),
("drink","drank","drunk","beure",1,
 "He drank a glass of orange juice.","Es va beure un got de suc de taronja.",
 "I have drunk too much coffee today.","Avui he begut massa cafè.",[],""),
("sleep","slept","slept","dormir",1,
 "I slept nine hours last night.","Ahir a la nit vaig dormir nou hores.",
 "The baby hasn't slept well.","El nadó no ha dormit bé.",[],""),
("sing","sang","sung","cantar",1,
 "She sang a beautiful song.","Va cantar una cançó preciosa.",
 "This song has been sung by many artists.","Aquesta cançó l'han cantat molts artistes.",[],""),
("swim","swam","swum","nedar",1,
 "We swam in the sea every day.","Cada dia nedàvem al mar.",
 "I have never swum in a lake.","No he nedat mai en un llac.",[],""),
("win","won","won","guanyar",1,
 "Barça won the match 3-0.","El Barça va guanyar el partit 3 a 0.",
 "She has won three gold medals.","Ha guanyat tres medalles d'or.",[],""),
("teach","taught","taught","ensenyar",1,
 "My father taught me to ride a bike.","El meu pare em va ensenyar a anar en bici.",
 "She has taught English for twenty years.","Fa vint anys que ensenya anglès.",["think"],
 "*taught* (teach) i *thought* (think) sonen semblant."),
("sell","sold","sold","vendre",1,
 "They sold their old house.","Van vendre la casa vella.",
 "All the tickets have been sold.","S'han venut totes les entrades.",[],""),
("drive","drove","driven","conduir",1,
 "My mum drove us to school.","La mare ens va portar a l'escola amb cotxe.",
 "Have you ever driven a car?","Has conduït mai un cotxe?",[],""),
("wear","wore","worn","portar posat",1,
 "She wore a red dress to the wedding.","Va portar un vestit vermell al casament.",
 "I have never worn a suit.","No he portat mai vestit i corbata.",[],""),
("choose","chose","chosen","triar",1,
 "I chose the blue one.","Vaig triar el blau.",
 "Have you chosen your university yet?","Ja has triat la universitat?",[],
 "*chose* es pronuncia /tʃəʊz/ i *choose* /tʃuːz/."),
("forget","forgot","forgotten","oblidar",1,
 "I forgot my umbrella.","Em vaig descuidar el paraigua.",
 "Have you forgotten my birthday?","T'has oblidat del meu aniversari?",[],""),
("cut","cut","cut","tallar",1,
 "I cut my finger while I was cooking.","Em vaig tallar el dit mentre cuinava.",
 "Have you cut your hair?","T'has tallat el cabell?",[],""),
("catch","caught","caught","agafar, atrapar",1,
 "The police caught the thief.","La policia va atrapar el lladre.",
 "I have caught a cold.","M'he refredat.",[],""),
("fly","flew","flown","volar",1,
 "We flew to Paris last spring.","La primavera passada vam volar a París.",
 "Have you ever flown in a helicopter?","Has volat mai en helicòpter?",[],""),
("break","broke","broken","trencar",1,
 "He broke his arm playing football.","Es va trencar el braç jugant a futbol.",
 "Someone has broken the window.","Algú ha trencat la finestra.",[],""),
("wake","woke","woken","despertar(-se)",1,
 "I woke up at seven.","Em vaig despertar a les set.",
 "The noise has woken the baby.","El soroll ha despertat el nadó.",[],""),
("stand","stood","stood","estar dret, suportar",1,
 "We stood in the queue for an hour.","Vam estar fent cua una hora.",
 "The castle has stood here for 800 years.","El castell fa 800 anys que és aquí.",["understand"],""),
("hold","held","held","aguantar, celebrar",1,
 "She held the baby in her arms.","Va agafar el nadó en braços.",
 "The Olympic Games were held in Barcelona in 1992.","Els Jocs Olímpics es van celebrar a Barcelona el 1992.",[],""),
("mean","meant","meant","voler dir",1,
 "I didn't understand what he meant.","No vaig entendre què volia dir.",
 "Her words were meant as a joke.","Les seves paraules eren una broma.",[],"Es pronuncia /ment/."),
("spend","spent","spent","gastar, passar (temps)",1,
 "We spent the summer in Menorca.","Vam passar l'estiu a Menorca.",
 "I have spent all my money.","M'he gastat tots els diners.",["send"],""),
# ── NIVELL 2 ──
("lead","led","led","dirigir, portar",2,
 "She led the team to victory.","Va portar l'equip a la victòria.",
 "Bad habits have led to health problems.","Els mals hàbits han portat problemes de salut.",[],""),
("set","set","set","posar, establir",2,
 "The athlete set a new world record.","L'atleta va establir un nou rècord mundial.",
 "Have you set the alarm?","Has posat l'alarma?",["sit"],""),
("draw","drew","drawn","dibuixar",2,
 "The child drew a picture of his family.","El nen va dibuixar la seva família.",
 "This map was drawn by hand.","Aquest mapa es va dibuixar a mà.",[],""),
("rise","rose","risen","pujar, alçar-se",2,
 "The sun rose at seven.","El sol va sortir a les set.",
 "Prices have risen a lot.","Els preus han pujat molt.",["arise"],
 "*rise* no porta complement (*prices rise*). *Raise* és regular i sí que en porta (*raise your hand*)."),
("hit","hit","hit","colpejar, xocar",2,
 "The ball hit the window.","La pilota va picar contra la finestra.",
 "The storm has hit the coast.","La tempesta ha arribat a la costa.",[],""),
("lie","lay","lain","estirar-se, jeure",3,
 "He lay on the sofa all afternoon.","Es va estar estirat al sofà tota la tarda.",
 "The letter has lain on the table for days.","Fa dies que la carta és sobre la taula.",["lay"],
 "*lie* (mentir) és regular: lied, lied. I *lay* (posar) fa laid, laid."),
("lay","laid","laid","posar, estendre; pondre",3,
 "She laid the baby on the bed.","Va posar el nadó al llit.",
 "The hens have laid ten eggs.","Les gallines han post deu ous.",["lie"],
 "Compte: el passat de *lie* (estirar-se) és *lay*!"),
("show","showed","shown/showed","mostrar, ensenyar",2,
 "He showed me his new phone.","Em va ensenyar el seu mòbil nou.",
 "The study has shown that sleep is important.","L'estudi ha demostrat que dormir és important.",[],""),
("hide","hid","hidden","amagar(-se)",2,
 "The children hid behind the door.","Els nens es van amagar darrere la porta.",
 "Where have you hidden the presents?","On has amagat els regals?",[],""),
("shoot","shot","shot","disparar, rodar (una pel·lícula)",2,
 "He shot the ball into the net.","Va xutar la pilota a la xarxa.",
 "The film was shot in Iceland.","La pel·lícula es va rodar a Islàndia.",[],""),
("steal","stole","stolen","robar",2,
 "Someone stole my bike.","Algú em va robar la bici.",
 "My wallet has been stolen.","M'han robat la cartera.",[],""),
("throw","threw","thrown","llençar, tirar",2,
 "He threw the ball to his dog.","Va tirar la pilota al seu gos.",
 "Don't eat that, I have thrown it away.","No et mengis això, ho he llençat.",[],""),
("ride","rode","ridden","muntar, anar (en bici, a cavall)",2,
 "I rode my bike to school.","Vaig anar a l'escola amb bici.",
 "Have you ever ridden a horse?","Has muntat mai a cavall?",[],""),
("ring","rang","rung","sonar, trucar",2,
 "The phone rang in the middle of the night.","El telèfon va sonar a mitjanit.",
 "Has the bell rung yet?","Ja ha sonat el timbre?",[],""),
("shake","shook","shaken","sacsejar, tremolar",2,
 "They shook hands after the game.","Es van donar la mà després del partit.",
 "The earthquake has shaken the whole city.","El terratrèmol ha sacsejat tota la ciutat.",[],""),
("bite","bit","bitten","mossegar",2,
 "The dog bit the postman.","El gos va mossegar el carter.",
 "I have been bitten by mosquitoes.","M'han picat els mosquits.",[],""),
("blow","blew","blown","bufar",2,
 "The wind blew all night.","El vent va bufar tota la nit.",
 "The storm has blown the roof off.","La tempesta s'ha endut la teulada.",[],""),
("burn","burnt/burned","burnt/burned","cremar",2,
 "I burnt the toast.","Vaig cremar les torrades.",
 "The fire has burnt the whole forest.","El foc ha cremat tot el bosc.",[],
 "*burnt* (britànic) i *burned* (americà): totes dues són correctes."),
("dream","dreamt/dreamed","dreamt/dreamed","somiar",2,
 "I dreamt about you last night.","Ahir a la nit vaig somiar amb tu.",
 "I have always dreamt of visiting Japan.","Sempre he somiat visitar el Japó.",[],""),
("learn","learnt/learned","learnt/learned","aprendre",2,
 "I learnt to swim when I was five.","Vaig aprendre a nedar als cinc anys.",
 "What have you learnt today?","Què has après avui?",[],""),
("smell","smelt/smelled","smelt/smelled","fer olor, olorar",2,
 "The kitchen smelt of fresh bread.","La cuina feia olor de pa acabat de fer.",
 "Have you ever smelt anything so bad?","Has olorat mai res tan dolent?",[],""),
("spell","spelt/spelled","spelt/spelled","lletrejar, escriure",2,
 "He spelt my name wrong.","Va escriure malament el meu nom.",
 "You have spelt this word wrong.","Has escrit malament aquesta paraula.",[],""),
("light","lit/lighted","lit/lighted","encendre",2,
 "She lit the candles on the cake.","Va encendre les espelmes del pastís.",
 "Have you lit the fire?","Has encès el foc?",[],""),
("lend","lent","lent","deixar (prestar)",2,
 "My friend lent me her notes.","La meva amiga em va deixar els apunts.",
 "I have lent my charger to Marc.","He deixat el carregador a en Marc.",[],
 "*lend* = deixar a algú; *borrow* (regular) = demanar prestat."),
("feed","fed","fed","donar de menjar, alimentar",2,
 "I fed the cat before leaving.","Vaig donar de menjar al gat abans de marxar.",
 "Have you fed the dog?","Has donat menjar al gos?",[],""),
("fight","fought","fought","lluitar, barallar-se",2,
 "The two brothers fought over the remote.","Els dos germans es van barallar pel comandament.",
 "Many people have fought for women's rights.","Molta gent ha lluitat pels drets de les dones.",[],""),
("forgive","forgave","forgiven","perdonar",2,
 "She forgave him for lying.","Li va perdonar que hagués mentit.",
 "Have you forgiven me?","M'has perdonat?",[],""),
("freeze","froze","frozen","glaçar(-se), congelar",2,
 "The lake froze last winter.","El llac es va glaçar l'hivern passat.",
 "The meat has been frozen.","La carn s'ha congelat.",[],""),
("hang","hung","hung","penjar",2,
 "We hung the pictures on the wall.","Vam penjar els quadres a la paret.",
 "Who has hung this poster here?","Qui ha penjat aquest pòster aquí?",[],
 "Quan vol dir executar algú, és regular: *hanged*."),
("hurt","hurt","hurt","fer mal, ferir",2,
 "I hurt my knee playing basketball.","Em vaig fer mal al genoll jugant a bàsquet.",
 "Nobody has been hurt in the accident.","Ningú no ha resultat ferit en l'accident.",[],""),
("cost","cost","cost","costar",2,
 "The tickets cost thirty euros.","Les entrades van costar trenta euros.",
 "The new stadium has cost millions.","El nou estadi ha costat milions.",[],""),
("shut","shut","shut","tancar",2,
 "She shut the door behind her.","Va tancar la porta darrere seu.",
 "The shop has shut for the holidays.","La botiga ha tancat per vacances.",[],""),
("quit","quit","quit","deixar (de fer), plegar",2,
 "He quit his job in May.","Va deixar la feina al maig.",
 "My dad has quit smoking.","El meu pare ha deixat de fumar.",[],""),
("shine","shone","shone","brillar",2,
 "The sun shone all day.","El sol va brillar tot el dia.",
 "The stars have shone brightly tonight.","Aquesta nit les estrelles han brillat molt.",[],""),
("spread","spread","spread","escampar(-se), estendre(-se)",2,
 "The news spread quickly.","La notícia es va escampar ràpidament.",
 "The virus has spread all over the world.","El virus s'ha escampat per tot el món.",[],""),
("stick","stuck","stuck","enganxar, quedar encallat",2,
 "We got stuck in a traffic jam.","Ens vam quedar encallats en un embús.",
 "Someone has stuck chewing gum under the desk.","Algú ha enganxat un xiclet sota la taula.",[],""),
("swear","swore","sworn","jurar, dir paraulotes",2,
 "He swore to tell the truth.","Va jurar dir la veritat.",
 "I have never sworn at a teacher.","No he dit mai una paraulota a un professor.",[],""),
("tear","tore","torn","estripar",2,
 "She tore the letter into pieces.","Va estripar la carta a trossos.",
 "My jeans are torn.","Els meus texans estan estripats.",[],""),
("bet","bet","bet","apostar",2,
 "I bet you ten euros that they will win.","T'aposto deu euros que guanyaran.",
 "He has bet all his money on that horse.","Ha apostat tots els diners per aquell cavall.",[],""),
("beat","beat","beaten","vèncer, colpejar",2,
 "We beat them 4-1.","Els vam guanyar 4 a 1.",
 "Our team has never been beaten at home.","El nostre equip no ha perdut mai a casa.",[],""),
("deal","dealt","dealt","tractar, ocupar-se",2,
 "She dealt with the problem very well.","Va gestionar el problema molt bé.",
 "Have you dealt with the complaint?","T'has ocupat de la queixa?",[],"Es pronuncia /delt/."),
("dig","dug","dug","cavar",2,
 "The dog dug a hole in the garden.","El gos va fer un forat al jardí.",
 "They have dug a tunnel under the river.","Han excavat un túnel sota el riu.",[],""),
("flee","fled","fled","fugir",3,
 "Thousands of people fled the war.","Milers de persones van fugir de la guerra.",
 "Many families have fled their homes.","Moltes famílies han fugit de casa seva.",[],""),
("forbid","forbade","forbidden","prohibir",3,
 "My parents forbade me to go out.","Els meus pares em van prohibir sortir.",
 "Smoking is forbidden here.","Aquí està prohibit fumar.",[],""),
("mistake","mistook","mistaken","confondre",3,
 "I mistook him for his brother.","El vaig confondre amb el seu germà.",
 "If I'm not mistaken, the exam is on Monday.","Si no m'equivoco, l'examen és dilluns.",[],""),
("overcome","overcame","overcome","superar",3,
 "She overcame her fear of flying.","Va superar la por de volar.",
 "He has overcome many difficulties.","Ha superat moltes dificultats.",[],""),
("seek","sought","sought","buscar",3,
 "They sought help from the police.","Van demanar ajuda a la policia.",
 "The company has sought new investors.","L'empresa ha buscat nous inversors.",[],"És més formal que *look for*."),
("arise","arose","arisen","sorgir",3,
 "A problem arose during the trip.","Va sorgir un problema durant el viatge.",
 "Several questions have arisen.","Han sorgit diverses preguntes.",["rise"],""),
("bear","bore","born/borne","suportar; néixer (to be born)",3,
 "She bore the pain without complaining.","Va suportar el dolor sense queixar-se.",
 "I was born in Girona.","Vaig néixer a Girona.",[],
 "*to be born* = néixer; *borne* = suportat."),
("bleed","bled","bled","sagnar",2,
 "His nose bled after the hit.","Li va sagnar el nas després del cop.",
 "The cut has bled a lot.","El tall ha sagnat molt.",[],""),
("bend","bent","bent","doblegar, inclinar-se",2,
 "He bent down to tie his shoes.","Es va ajupir per lligar-se les sabates.",
 "Someone has bent my ruler.","Algú m'ha doblegat el regle.",[],""),
("strike","struck","struck","colpejar, vaga",3,
 "Lightning struck the tree.","Un llamp va tocar l'arbre.",
 "The town has been struck by a storm.","Una tempesta ha colpejat el poble.",[],""),
("sink","sank","sunk","enfonsar(-se)",2,
 "The Titanic sank in 1912.","El Titanic es va enfonsar el 1912.",
 "Many ships have sunk in this sea.","En aquest mar s'han enfonsat molts vaixells.",[],""),
("split","split","split","dividir, separar",2,
 "We split the bill between four.","Vam dividir el compte entre quatre.",
 "The band has split up.","El grup s'ha separat.",[],""),
("sting","stung","stung","picar (un insecte)",2,
 "A bee stung me on the arm.","Una abella em va picar al braç.",
 "I have been stung by a wasp.","M'ha picat una vespa.",[],""),
("upset","upset","upset","molestar, disgustar",2,
 "His comments upset her.","Els seus comentaris la van disgustar.",
 "I hope I haven't upset you.","Espero no haver-te molestat.",[],""),
("withdraw","withdrew","withdrawn","retirar",3,
 "She withdrew 100 euros from the cash machine.","Va treure 100 euros del caixer.",
 "The product has been withdrawn from the market.","El producte s'ha retirat del mercat.",[],""),
("spill","spilt/spilled","spilt/spilled","vessar",2,
 "I spilt coffee on my laptop.","Vaig vessar cafè a l'ordinador.",
 "Who has spilt the milk?","Qui ha vessat la llet?",[],""),
("spoil","spoilt/spoiled","spoilt/spoiled","espatllar, consentir",2,
 "The rain spoilt our picnic.","La pluja ens va espatllar el pícnic.",
 "That child has been spoilt by his grandparents.","Els avis han consentit massa aquell nen.",[],""),
("dive","dived/dove","dived","capbussar-se",2,
 "She dived into the pool.","Es va tirar de cap a la piscina.",
 "I have never dived from so high.","No m'he tirat mai de tan amunt.",[],"*dove* és la forma americana del passat."),
("sweep","swept","swept","escombrar",2,
 "I swept the floor after dinner.","Vaig escombrar el terra després de sopar.",
 "The storm has swept across the country.","La tempesta ha escombrat tot el país.",[],""),
]

def formes(text):
    return [f.strip() for f in text.split("/") if f.strip()]

def regularitza(inf):
    """Forma regular errònia (go → goed, stop → stopped, cry → cried)."""
    if inf.endswith("e"): return inf + "d"
    if re.search(r"[^aeiou]y$", inf): return inf[:-1] + "ied"
    if re.search(r"[^aeiou][aeiou][bdgmnprt]$", inf) and len(inf) <= 4: return inf + inf[-1] + "ed"
    return inf + "ed"

# Errors d'ortografia típics de la forma correcta.
def variants(forma):
    res = []
    if "ough" in forma: res.append(forma.replace("ough", "augh"))
    if "augh" in forma: res.append(forma.replace("augh", "ough"))
    m = re.search(r"([bdgmnprt])\1en$", forma)
    if m: res.append(forma[:m.start()] + m.group(1) + "en")
    return res

# Verbs massa irregulars per a la generació automàtica: (passat, participi).
MANUALS = {
    "be": (["been", "is", "be"], ["was", "be", "being"]),
    "have": (["haved", "have", "has"], ["haved", "have", "has"]),
    "do": (["doed", "done", "made"], ["did", "doed", "made"]),
    "hang": (["hang", "hunged", "hanging"], ["hang", "hunged", "hanging"]),
    # AAA (cut, cut, cut): la regularitzada i formes inventades típiques.
    "put": (['putted', 'pat', 'putten'], ['putted', 'pat', 'putten']),
    "let": (['letted', 'lat', 'letten'], ['letted', 'lat', 'letten']),
    "cut": (['cutted', 'cat', 'cutten'], ['cutted', 'cat', 'cutten']),
    "read": (['readed', 'rode', 'readen'], ['readed', 'rode', 'readen']),
    "set": (['setted', 'sat', 'setten'], ['setted', 'sat', 'setten']),
    "hit": (['hitted', 'hat', 'hitten'], ['hitted', 'hat', 'hitten']),
    "hurt": (['hurted', 'hort', 'hurten'], ['hurted', 'hort', 'hurten']),
    "cost": (['costed', 'cast', 'costen'], ['costed', 'cast', 'costen']),
    "shut": (['shutted', 'shot', 'shutten'], ['shutted', 'shot', 'shutten']),
    "quit": (['quat', 'quitten', 'quited'], ['quat', 'quitten', 'quited']),
    "spread": (['spreaded', 'sprod', 'spreaden'], ['spreaded', 'sprod', 'spreaden']),
    "bet": (['bat', 'betten', 'beted'], ['bat', 'betten', 'beted']),
    "split": (['splitted', 'splat', 'splitten'], ['splitted', 'splat', 'splitten']),
    "upset": (['upsetted', 'upsat', 'upsetten'], ['upsetted', 'upsat', 'upsetten']),
}

def amb_ed(forma):
    return forma + ("d" if forma.endswith("e") else "ed")

def amb_ing(inf):
    if inf.endswith("ie"): return inf[:-2] + "ying"
    if inf.endswith("e") and not inf.endswith("ee"): return inf[:-1] + "ing"
    if re.search(r"^[^aeiou]*[aeiou][bdgmnprt]$", inf): return inf + inf[-1] + "ing"
    return inf + "ing"

def patro(inf, pas, part):
    if inf == pas == part: return "AAA"
    if pas == part: return "ABB"
    if inf == part: return "ABA"
    return "ABC"

def marca(exemple, forma):
    pat = r"\b" + r"\s+".join(map(re.escape, forma.split())) + r"\b"
    hits = list(re.finditer(pat, exemple, flags=re.I))
    return hits

per_inf = {}
for v in V:
    per_inf[v[0].replace("-", " ") if "-" in v[0] else v[0]] = v

out, errs, ids = [], [], set()
for (inf_id, pas_t, part_t, sig, niv, exP, trP, exPP, trPP, conf, nota) in V:
    inf = inf_id.replace("-", " ")
    pas, part = formes(pas_t), formes(part_t)
    if inf_id in ids: errs.append(f"{inf_id}: repetit"); continue
    ids.add(inf_id)
    if niv not in (1, 2, 3): errs.append(f"{inf_id}: nivell {niv}")
    valides = {inf.lower(), *[f.lower() for f in pas], *[f.lower() for f in part]}

    # Exemples: cal trobar UNA forma vàlida exactament un cop.
    def forat(ex, llista, quin):
        trobades = [(f, marca(ex, f)) for f in llista]
        trobades = [(f, h) for f, h in trobades if h]
        if len(trobades) == 0 or len(trobades[0][1]) != 1:
            errs.append(f"{inf_id}: l'exemple de {quin} «{ex}» ha de contenir {llista} un sol cop")
            return None, None, None
        f, h = trobades[0]
        m = h[0]
        return f, ex[:m.start()] + "**" + m.group() + "**" + ex[m.end():], ex[:m.start()] + "___" + ex[m.end():]
    fP, marcP, foratP = forat(exP, pas, "passat")
    fPP, marcPP, foratPP = forat(exPP, part, "participi")

    # Distractors (ordre de preferència). Mai una forma correcta per a aquell temps verbal.
    def distractors(correctes, altres, conf_index):
        if inf_id in MANUALS: return MANUALS[inf_id][0 if conf_index == 1 else 1]
        bons = {c.lower() for c in correctes}
        reg = regularitza(inf)
        # Si la forma regular també és correcta (learnt/learned), no serveix de distractor:
        # s'hi posen altres temps del verb.
        candidats = [] if reg in bons else [reg]
        candidats += altres
        for c in conf:
            cv = per_inf.get(c)
            if cv: candidats += formes(cv[conf_index])
        candidats += [inf] + variants(correctes[0])
        if reg not in bons: candidats += [amb_ed(correctes[0])]
        candidats += [amb_ing(inf), inf + "s"]
        res = []
        for c in candidats:
            c = c.lower()
            if not c or c in bons or c in res: continue
            res.append(c)
        return res[:3]
    disP = distractors(pas, part, 1)
    disPP = distractors(part, pas, 2)
    if len(disP) < 3 or len(disPP) < 3: errs.append(f"{inf_id}: no surten 3 distractors")

    for c in conf:
        if c not in per_inf and c.replace("-", " ") not in per_inf:
            errs.append(f"{inf_id}: la confusió «{c}» no és a la llista")

    out.append({
        "id": inf_id, "infinitiu": inf, "passat": pas, "participi": part,
        "significat": sig, "patro": patro(inf, pas[0], part[0]), "nivell": niv,
        "exemplePassat": exP, "exempleMarcatPassat": marcP, "foratPassat": foratP, "traduccioPassat": trP,
        "exempleParticipi": exPP, "exempleMarcatParticipi": marcPP, "foratParticipi": foratPP,
        "traduccioParticipi": trPP,
        "distractorsPassat": disP, "distractorsParticipi": disPP,
        "confusions": conf, "nota": nota
    })

# confusions simètriques
per_id = {o["id"]: o for o in out}
for o in out:
    for c in o["confusions"]:
        if c in per_id and o["id"] not in per_id[c]["confusions"]:
            per_id[c]["confusions"].append(o["id"])

if "--revisa" in sys.argv:
    for o in out:
        print(f"{o['id']:11} {o['patro']} {o['nivell']}  P:{o['distractorsPassat']}  PP:{o['distractorsParticipi']}")
if errs:
    print("\n".join(errs)); sys.exit(1)
json.dump({"versio": 1, "irregulars": out}, open(sys.argv[1], "w", encoding="utf-8"), ensure_ascii=False, indent=1)
print(len(out), "verbs |", dict(sorted(Counter(o["nivell"] for o in out).items())), "|",
      dict(Counter(o["patro"] for o in out)))
