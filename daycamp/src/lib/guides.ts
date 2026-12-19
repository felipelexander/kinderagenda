// Ratgeber (19.12.2026): eigene Texte von daycamp.ch, Deutsch und Französisch.
// Keine erfundenen Zahlen: Preise nur als Beispiele aus den eigenen Einträgen (Stand Dezember 2026), sonst allgemein.
import type { DcLang } from "./site";
import { PATHS } from "./site";

export type Block = { h?: string; p?: string; ul?: string[] };
export interface Guide {
  key: string;
  date: string; // erstmals veröffentlicht
  slug: Record<DcLang, string>;
  title: Record<DcLang, string>;
  desc: Record<DcLang, string>;
  body: Record<DcLang, Block[]>;
}

export const guidePath = (lang: DcLang, g: Guide) => `${PATHS[lang].guides}/${g.slug[lang]}`;

export const GUIDES: Guide[] = [
  {
    key: "what",
    date: "2026-12-19",
    slug: { de: "was-ist-ein-tagescamp", fr: "qu-est-ce-qu-un-camp-de-jour" },
    title: { de: "Was ist ein Tagescamp?", fr: "Qu'est-ce qu'un camp de jour ?" },
    desc: {
      de: "Tagescamp, Daycamp, Ferienhort, Ferienpass: was hinter den Begriffen steckt und wie sich ein Tagescamp von einem Ferienlager unterscheidet.",
      fr: "Camp de jour, centre aéré, accueil vacances, passeport vacances : ce que recouvrent ces termes et en quoi un camp de jour diffère d'une colonie.",
    },
    body: {
      de: [
        { p: "Ein Tagescamp ist eine betreute Ferienwoche ohne Übernachtung. Die Kinder werden am Morgen gebracht, verbringen den Tag mit einer Gruppe und einem Programm und werden am Nachmittag oder Abend wieder abgeholt. Geschlafen wird zu Hause." },
        { h: "Die Begriffe", ul: [
          "Tagescamp oder Daycamp: meist eine Woche von Montag bis Freitag mit einem Thema, zum Beispiel Fussball, Polysport, Robotik, Zirkus, Natur oder eine Sprache.",
          "Ferienbetreuung, Ferienhort, Tagesferien oder Ferieninsel: Angebote von Gemeinden, Schulen oder Tagesstrukturen. Im Vordergrund steht die Betreuung während der Arbeitszeit der Eltern, oft mit Ausflügen und Spiel statt einem festen Thema. Die Tarife hängen häufig vom Einkommen ab.",
          "Ferienpass: einzelne Kurse und Ausflüge von wenigen Stunden, die man sich selbst zusammenstellt. Das ist keine ganztägige Betreuung.",
          "Ferienlager oder Camp mit Übernachtung: die Kinder sind die ganze Woche weg. Das ist ein eigenes Erlebnis, aber kein Tagescamp.",
        ] },
        { h: "Wie ein typischer Tag aussieht", p: "Viele Camps beginnen zwischen 8 und 9.30 Uhr und enden zwischen 16 und 17.30 Uhr. Einige bieten gegen Aufpreis eine Frühbetreuung oder eine spätere Abholung an. Das Mittagessen ist je nach Camp inbegriffen oder die Kinder bringen einen Lunch mit. Manche Camps kann man auch halbtags buchen." },
        { h: "Für welches Alter", p: "Die meisten Tagescamps richten sich an Kinder im Kindergarten- und Primarschulalter. Einige nehmen schon Vierjährige, andere sind für Jugendliche bis 14 oder 16 Jahre. Das Alter steht bei jedem Camp auf daycamp.ch, sofern der Anbieter es angibt." },
        { h: "Was es kostet", p: "Die Preise sind sehr verschieden. In unseren Einträgen kosten Sportcamps grosser Anbieter rund 300 bis 350 Franken pro Woche, Technik- und Sprachcamps eher 700 bis 900 Franken. Die Ferienbetreuung von Gemeinden wird oft pro Tag verrechnet und ist für tiefere Einkommen günstiger. Stand Dezember 2026, die aktuellen Preise stehen immer beim Anbieter." },
      ],
      fr: [
        { p: "Un camp de jour est une semaine de vacances encadrée, sans nuitée. On dépose l'enfant le matin, il passe la journée avec un groupe et un programme, et on le récupère l'après-midi ou le soir. La nuit, il dort à la maison." },
        { h: "Les termes", ul: [
          "Camp de jour ou day camp : le plus souvent une semaine du lundi au vendredi autour d'un thème, par exemple le football, le multisport, la robotique, le cirque, la nature ou une langue.",
          "Centre aéré, accueil vacances ou accueil parascolaire pendant les vacances : des offres de communes, d'écoles ou d'associations. L'accent est mis sur l'accueil pendant que les parents travaillent, souvent avec des sorties et des jeux plutôt qu'un thème fixe. Les tarifs dépendent souvent du revenu.",
          "Passeport vacances : des activités de quelques heures que l'on choisit à la carte. Ce n'est pas un accueil à la journée.",
          "Colonie ou camp avec nuitées : l'enfant part toute la semaine. C'est une autre expérience, pas un camp de jour.",
        ] },
        { h: "Une journée type", p: "Beaucoup de camps commencent entre 8 h et 9 h 30 et se terminent entre 16 h et 17 h 30. Certains proposent un accueil plus tôt le matin ou plus tard le soir, contre supplément. Selon le camp, le repas de midi est compris ou l'enfant apporte son pique-nique. Certains camps se réservent aussi à la demi-journée." },
        { h: "Pour quel âge", p: "La plupart des camps de jour s'adressent aux enfants de l'école enfantine et primaire. Certains accueillent dès 4 ans, d'autres sont pensés pour les jeunes jusqu'à 14 ou 16 ans. L'âge figure pour chaque camp sur daycamp.ch, lorsque l'organisateur l'indique." },
        { h: "Combien ça coûte", p: "Les prix varient beaucoup. Dans nos annonces, les camps sportifs des grands organisateurs coûtent environ 300 à 350 francs par semaine, les camps de technique et de langues plutôt 700 à 900 francs. L'accueil vacances des communes est souvent facturé à la journée et moins cher pour les revenus modestes. État décembre 2026 ; les prix actuels sont toujours chez l'organisateur." },
      ],
    },
  },
  {
    key: "why",
    date: "2026-12-19",
    slug: { de: "warum-ein-tagescamp", fr: "pourquoi-un-camp-de-jour" },
    title: { de: "Warum ein Tagescamp? Fünf gute Gründe", fr: "Pourquoi un camp de jour ? Cinq bonnes raisons" },
    desc: {
      de: "Betreuung während der Arbeit, neue Freunde, ein Hobby ausprobieren: wann ein Tagescamp für Kinder und Eltern passt und wann eher nicht.",
      fr: "Un accueil pendant le travail, de nouveaux amis, un loisir à découvrir : quand un camp de jour convient aux enfants et aux parents, et quand moins.",
    },
    body: {
      de: [
        { p: "Die Schulferien sind in der Schweiz deutlich länger als die Ferien der meisten Eltern. Ein Tagescamp füllt diese Lücke und ist für viele Kinder ein Höhepunkt der Ferien." },
        { h: "1. Betreuung, wenn die Eltern arbeiten", p: "Ein Tagescamp deckt einen ganzen Arbeitstag ab, oft mit Früh- oder Spätbetreuung. Für berufstätige Eltern ist das planbarer als einzelne Kurse oder die Hilfe der Grosseltern." },
        { h: "2. Am Abend wieder zu Hause", p: "Gerade jüngere Kinder sind noch nicht bereit für ein Lager mit Übernachtung. Im Tagescamp erleben sie eine Woche in einer Gruppe und schlafen trotzdem im eigenen Bett. Für viele ist das ein guter erster Schritt." },
        { h: "3. Etwas Neues ausprobieren", p: "Eine Woche Klettern, Programmieren, Zirkus oder Theater zeigt, ob ein Kind Freude daran hat, bevor man sich für einen Jahreskurs oder einen Verein entscheidet." },
        { h: "4. Neue Freundschaften", p: "Im Camp treffen die Kinder andere Kinder ausserhalb der eigenen Klasse. Viele Camps finden in der Nähe statt, so dass man sich danach wieder sehen kann." },
        { h: "5. Bewegung statt Bildschirm", p: "Viele Camps sind draussen oder in der Turnhalle. Auch Technikcamps arbeiten meist mit den Händen: bauen, testen, verbessern." },
        { h: "Wann es weniger passt", p: "Manche Kinder brauchen in den Ferien vor allem Ruhe. Ein volles Programm von morgens bis abends kann für sie anstrengend sein. Dann helfen eine kürzere Woche, ein Halbtagsangebot oder ein Camp mit einer Freundin oder einem Freund. Fragen Sie Ihr Kind, worauf es Lust hat." },
      ],
      fr: [
        { p: "En Suisse, les vacances scolaires sont nettement plus longues que les vacances de la plupart des parents. Un camp de jour comble ce manque et devient pour beaucoup d'enfants un moment fort des vacances." },
        { h: "1. Un accueil pendant le travail", p: "Un camp de jour couvre une journée de travail complète, souvent avec un accueil tôt le matin ou tard le soir. Pour les parents qui travaillent, c'est plus facile à planifier que des cours isolés ou l'aide des grands-parents." },
        { h: "2. Le soir à la maison", p: "Les plus jeunes ne sont pas toujours prêts pour une colonie avec nuitées. Au camp de jour, ils vivent une semaine en groupe et dorment quand même dans leur lit. Pour beaucoup, c'est une bonne première étape." },
        { h: "3. Découvrir quelque chose de nouveau", p: "Une semaine d'escalade, de programmation, de cirque ou de théâtre montre si l'enfant y prend goût, avant de s'engager dans un cours à l'année ou un club." },
        { h: "4. De nouveaux amis", p: "Au camp, les enfants rencontrent d'autres enfants que ceux de leur classe. Beaucoup de camps ont lieu près de chez soi, on peut donc se revoir ensuite." },
        { h: "5. Bouger plutôt que les écrans", p: "Beaucoup de camps se passent dehors ou en salle de sport. Même les camps de technique font surtout travailler les mains : construire, tester, améliorer." },
        { h: "Quand c'est moins adapté", p: "Certains enfants ont surtout besoin de calme pendant les vacances. Un programme chargé du matin au soir peut les fatiguer. Une semaine plus courte, une offre à la demi-journée ou un camp avec un copain ou une copine peuvent aider. Demandez à votre enfant ce qui lui ferait envie." },
      ],
    },
  },
  {
    key: "choose",
    date: "2026-12-19",
    slug: { de: "tagescamp-auswaehlen-checkliste", fr: "choisir-un-camp-de-jour" },
    title: { de: "Das richtige Tagescamp finden: Checkliste für Eltern", fr: "Bien choisir un camp de jour : la liste des parents" },
    desc: {
      de: "Zeiten, Weg, Leitung, Gruppengrösse, Essen, Kosten und Annullation: diese Fragen helfen bei der Wahl eines Tagescamps.",
      fr: "Horaires, trajet, encadrement, taille des groupes, repas, prix et annulation : les questions qui aident à choisir un camp de jour.",
    },
    body: {
      de: [
        { p: "Viele Camps sehen auf den ersten Blick ähnlich aus. Diese Fragen helfen, das passende zu finden. Die meisten Antworten stehen beim Anbieter, sonst lohnt sich eine kurze Nachfrage." },
        { h: "Passt es zum Alltag?", ul: [
          "Betreuungszeiten: Wann beginnt und endet der Tag? Gibt es eine Früh- oder Spätbetreuung und was kostet sie?",
          "Weg: Wie kommt das Kind hin? Liegt das Camp auf dem Arbeitsweg oder ist es mit dem öffentlichen Verkehr erreichbar?",
          "Daten: Die Schulferien sind je Kanton verschieden. Prüfen Sie, ob die Campwoche wirklich in Ihre Ferien fällt.",
          "Halbtags oder ganztags: Für jüngere Kinder kann ein halber Tag reichen.",
        ] },
        { h: "Passt es zum Kind?", ul: [
          "Alter: Ist Ihr Kind im angegebenen Alter? Camps für eine grosse Altersspanne teilen die Kinder oft in Gruppen.",
          "Thema und Programm: Gibt es einen Tagesablauf? Wie viel ist drinnen, wie viel draussen?",
          "Sprache: Welche Sprache wird im Camp gesprochen? Für ein Sprachcamp ist das der Sinn, sonst sollte Ihr Kind sich verständigen können.",
          "Freunde: Ein Camp mit einem bekannten Kind erleichtert den Einstieg.",
        ] },
        { h: "Wer betreut?", ul: [
          "Leitung: Wer leitet das Camp und welche Ausbildung haben die Leiterinnen und Leiter? Bei Sportcamps ist eine J+S-Ausbildung ein gutes Zeichen.",
          "Gruppengrösse: Wie viele Kinder kommen auf eine Betreuungsperson?",
          "Notfall: Wie erreicht man das Camp während des Tages? Wer ist für Erste Hilfe zuständig?",
        ] },
        { h: "Essen und Gesundheit", ul: [
          "Mittagessen: Ist es inbegriffen oder bringt das Kind einen Lunch mit? Gibt es Znüni und Zvieri?",
          "Allergien und Medikamente: Kann das Camp darauf Rücksicht nehmen? Melden Sie das bei der Anmeldung.",
          "Versicherung: Unfall- und Haftpflichtversicherung sind meist Sache der Eltern. Fragen Sie nach, wenn Sie unsicher sind.",
        ] },
        { h: "Kosten und Anmeldung", ul: [
          "Was ist im Preis enthalten: Material, Essen, Eintritte, T-Shirt, Ausflüge?",
          "Gibt es Ermässigungen für Geschwister oder tiefere Einkommen? Gemeinden haben oft einkommensabhängige Tarife.",
          "Annullation: Was passiert bei Krankheit? Gibt es eine Rückerstattung?",
          "Anmeldeschluss: Beliebte Camps sind früh voll. Melden Sie sich rechtzeitig an.",
        ] },
        { p: "Auf daycamp.ch stehen bei jedem Camp Alter, Preis, Zeiten und Mittagessen, sofern der Anbieter sie nennt. Was fehlt, lassen wir leer statt zu raten. Jeder Eintrag führt direkt zur Anmeldung beim Anbieter." },
      ],
      fr: [
        { p: "Au premier regard, beaucoup de camps se ressemblent. Ces questions aident à trouver celui qui convient. La plupart des réponses figurent chez l'organisateur ; sinon, une courte question suffit." },
        { h: "Est-ce compatible avec le quotidien ?", ul: [
          "Horaires : à quelle heure commence et finit la journée ? Y a-t-il un accueil tôt le matin ou tard le soir, et combien coûte-t-il ?",
          "Trajet : comment l'enfant s'y rend-il ? Le camp est-il sur le chemin du travail ou accessible en transports publics ?",
          "Dates : les vacances scolaires varient selon le canton. Vérifiez que la semaine du camp tombe bien pendant vos vacances.",
          "Demi-journée ou journée : pour les plus petits, une demi-journée peut suffire.",
        ] },
        { h: "Est-ce adapté à l'enfant ?", ul: [
          "Âge : votre enfant a-t-il l'âge indiqué ? Les camps qui accueillent une large tranche d'âge forment souvent des groupes.",
          "Thème et programme : y a-t-il un déroulement de la journée ? Quelle part à l'intérieur, quelle part dehors ?",
          "Langue : quelle langue parle-t-on au camp ? Pour un camp de langue, c'est le but ; sinon, votre enfant doit pouvoir se faire comprendre.",
          "Amis : un camp avec un enfant connu facilite le début.",
        ] },
        { h: "Qui encadre ?", ul: [
          "Encadrement : qui dirige le camp et quelle formation ont les moniteurs et monitrices ? Pour les camps sportifs, une formation J+S est un bon signe.",
          "Taille des groupes : combien d'enfants par adulte ?",
          "Urgences : comment joindre le camp pendant la journée ? Qui s'occupe des premiers secours ?",
        ] },
        { h: "Repas et santé", ul: [
          "Repas de midi : est-il compris ou l'enfant apporte-t-il son pique-nique ? Y a-t-il des collations le matin et l'après-midi ?",
          "Allergies et médicaments : le camp peut-il en tenir compte ? Signalez-le à l'inscription.",
          "Assurance : l'assurance accidents et responsabilité civile relève en général des parents. Renseignez-vous en cas de doute.",
        ] },
        { h: "Prix et inscription", ul: [
          "Qu'est-ce qui est compris : matériel, repas, entrées, t-shirt, sorties ?",
          "Y a-t-il des réductions pour les frères et sœurs ou les revenus modestes ? Les communes ont souvent des tarifs selon le revenu.",
          "Annulation : que se passe-t-il en cas de maladie ? Y a-t-il un remboursement ?",
          "Délai d'inscription : les camps appréciés sont vite complets. Inscrivez-vous à temps.",
        ] },
        { p: "Sur daycamp.ch, chaque camp indique l'âge, le prix, les horaires et le repas, lorsque l'organisateur les donne. Ce qui manque reste vide plutôt que d'être deviné. Chaque annonce mène directement à l'inscription chez l'organisateur." },
      ],
    },
  },
  {
    key: "pack",
    date: "2026-12-19",
    slug: { de: "packliste-tagescamp", fr: "que-mettre-dans-le-sac-camp-de-jour" },
    title: { de: "Packliste: Was braucht ein Kind im Tagescamp?", fr: "Que mettre dans le sac pour un camp de jour ?" },
    desc: {
      de: "Rucksack, Kleider, Essen, Trinkflasche und was zu Hause bleibt: die Packliste für eine Woche Tagescamp, je nach Jahreszeit und Thema.",
      fr: "Sac à dos, habits, repas, gourde et ce qui reste à la maison : la liste pour une semaine de camp de jour, selon la saison et le thème.",
    },
    body: {
      de: [
        { p: "Für ein Tagescamp braucht es viel weniger als für ein Lager. Trotzdem lohnt es sich, am Sonntagabend den Rucksack zu packen. Die Liste des Anbieters geht immer vor." },
        { h: "Jeden Tag", ul: [
          "Kleiner Rucksack, den das Kind selbst tragen kann",
          "Trinkflasche, gefüllt",
          "Lunch, falls das Mittagessen nicht inbegriffen ist, und ein Znüni",
          "Bequeme Kleider, die schmutzig werden dürfen, und Ersatzkleider für Jüngere",
          "Feste Schuhe, für Sportcamps Hallenschuhe mit hellen Sohlen",
          "Notfallnummer der Eltern, zum Beispiel auf einem Zettel im Rucksack",
        ] },
        { h: "Im Sommer", ul: ["Sonnencreme, Sonnenhut oder Mütze, eventuell Badesachen und Tuch", "Zeckenschutz, wenn das Camp im Wald ist"] },
        { h: "Im Winter und bei Regen", ul: ["Regenjacke oder warme Jacke, Mütze und Handschuhe", "Für Schneetage: Skihose, Ersatzsocken"] },
        { h: "Je nach Thema", ul: [
          "Sport: Sportkleider, Hallenschuhe, eventuell Schienbeinschoner im Fussballcamp",
          "Natur: Kleider für draussen, Gummistiefel, Taschenmesser nur wenn das Camp es erlaubt",
          "Technik und Kreativ: meist stellt das Camp das Material. Fragen Sie, ob ein eigener Laptop nötig ist.",
        ] },
        { h: "Besser zu Hause lassen", p: "Wertsachen, teure Spielsachen und Süssigkeiten zum Verteilen. Ob Handys erlaubt sind, regelt jedes Camp anders. Beschriften Sie Trinkflasche, Jacke und Schuhe mit dem Namen." },
        { h: "Am ersten Tag", p: "Planen Sie am Montag etwas mehr Zeit ein. Oft gibt es eine kurze Begrüssung und die Leitung fragt nach Allergien, Medikamenten und wer das Kind abholen darf." },
      ],
      fr: [
        { p: "Un camp de jour demande beaucoup moins de bagages qu'une colonie. Il vaut quand même la peine de préparer le sac le dimanche soir. La liste de l'organisateur prime toujours." },
        { h: "Chaque jour", ul: [
          "Un petit sac à dos que l'enfant peut porter seul",
          "Une gourde remplie",
          "Un pique-nique si le repas n'est pas compris, et une collation",
          "Des habits confortables qui peuvent se salir, et des habits de rechange pour les plus petits",
          "De bonnes chaussures ; pour les camps sportifs, des chaussures de salle à semelles claires",
          "Le numéro d'urgence des parents, par exemple sur un papier dans le sac",
        ] },
        { h: "En été", ul: ["Crème solaire, chapeau ou casquette, éventuellement maillot et linge", "Protection contre les tiques si le camp se passe en forêt"] },
        { h: "En hiver et par temps de pluie", ul: ["Veste de pluie ou veste chaude, bonnet et gants", "Pour les jours de neige : pantalon de ski, chaussettes de rechange"] },
        { h: "Selon le thème", ul: [
          "Sport : habits de sport, chaussures de salle, éventuellement protège-tibias au camp de football",
          "Nature : habits d'extérieur, bottes en caoutchouc, couteau de poche seulement si le camp l'autorise",
          "Technique et créatif : le camp fournit en général le matériel. Demandez si un ordinateur personnel est nécessaire.",
        ] },
        { h: "Mieux vaut laisser à la maison", p: "Les objets de valeur, les jouets chers et les bonbons à distribuer. Chaque camp a ses règles pour les téléphones. Marquez la gourde, la veste et les chaussures au nom de l'enfant." },
        { h: "Le premier jour", p: "Prévoyez un peu plus de temps le lundi. Il y a souvent un court accueil, et l'équipe demande les allergies, les médicaments et qui peut venir chercher l'enfant." },
      ],
    },
  },
];
