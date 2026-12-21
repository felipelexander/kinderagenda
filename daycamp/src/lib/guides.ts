import type { DcLang } from "./site";

interface Article {
  slug: string;
  title: string;
  intro: string;
  sections: [string, string][];
  tip: string;
}

export const guides: Record<DcLang, Article>[] = [
  {
    de: {
      slug: "was-ist-ein-daycamp",
      title: "Was ist ein Daycamp?",
      intro: "Im Daycamp verbringt dein Kind den Tag mit einer betreuten Gruppe und schläft zu Hause. In der Schweiz heissen solche Angebote auch Tageslager oder Ferienbetreuung. In der Romandie findest du sie unter «camp de jour».",
      sections: [
        ["Wie sieht ein Tag aus?", "Stell dir einen Mittwoch im Waldcamp vor. Am Morgen trifft sich die Gruppe am Bahnhof und fährt mit dem Bus zum Waldrand. Die Kinder bauen Hütten, machen Mittagspause und folgen am Nachmittag gemeinsam einer Fährte. Am Abend holst du dein Kind wieder am Bahnhof ab. Das Beispiel zeigt, warum der Treffpunkt für euren Alltag wichtiger sein kann als der eigentliche Camport."],
        ["Ein einzelner Tag oder die ganze Woche?", "Das Wort «Daycamp» sagt etwas über die Übernachtung aus. Wie viele Tage du buchst, entscheidet der Anbieter. Eine Sportwoche kann von Montag bis Freitag nur als Paket buchbar sein. Bei einer kommunalen Ferienbetreuung lassen sich manchmal einzelne Tage reservieren."],
        ["Passt das zu meinem Kind?", "Wer zum ersten Mal in eine neue Gruppe kommt, möchte oft wissen, wer morgens wartet und was in den Pausen passiert. Fragt gemeinsam nach einer festen Bezugsperson und einem ruhigen Platz. Bei einem mehrsprachigen Angebot lohnt sich die Frage, in welcher Sprache die Leitung Spiele und Regeln erklärt."],
        ["Und wenn mein Kind schon früh müde wird?", "Auch ein Tag ohne Übernachtung kann lang sein. Für den Einstieg kann ein halber Tag passen. Klärt vorher, ob die Abholung vor oder nach dem Mittagessen stattfindet und ob ihr diese Variante für die ganze Woche buchen müsst."]
      ],
      tip: "Frage dein Kind vor der Buchung, worauf es sich am meisten freut und was es am ersten Morgen gerne schon wissen würde."
    },
    fr: {
      slug: "camp-de-jour-definition",
      title: "Qu’est-ce qu’un camp de jour ?",
      intro: "Dans un camp de jour, votre enfant passe la journée avec un groupe encadré et rentre dormir à la maison. En Suisse alémanique, vous trouverez aussi ces offres sous les noms de « Tageslager » ou « Daycamp ».",
      sections: [
        ["À quoi ressemble une journée ?", "Imaginez un mercredi en forêt. Le groupe se retrouve à la gare et prend le bus jusqu’à la lisière du bois. Les enfants construisent des cabanes, partagent le repas de midi et suivent une piste ensemble. En fin de journée, vous retrouvez votre enfant à la gare. Dans cet exemple, c’est le point de rendez-vous qui compte pour organiser vos trajets."],
        ["Une journée ou toute la semaine ?", "Le terme « camp de jour » indique que les enfants rentrent chez eux le soir. La durée de l’inscription varie. Un camp sportif peut se réserver uniquement du lundi au vendredi. Certains accueils de vacances communaux permettent de choisir des journées séparées."],
        ["Est-ce adapté à mon enfant ?", "Avant de rejoindre un nouveau groupe, un enfant veut souvent savoir qui l’accueillera le matin et comment se passeront les pauses. Demandez ensemble qui sera sa personne de référence et où il pourra se reposer. Pour un camp bilingue, vérifiez dans quelle langue l’équipe explique les jeux et les consignes."],
        ["Et si mon enfant se fatigue vite ?", "Même en rentrant à la maison le soir, une journée de camp peut sembler longue. Une demi-journée peut être un bon début. Vérifiez si vous devez venir avant ou après le repas et si la formule vous engage pour toute la semaine."]
      ],
      tip: "Avant de réserver, demandez à votre enfant ce qui lui fait le plus envie et ce qu’il aimerait déjà savoir pour son premier matin."
    }
  },
  {
    de: {
      slug: "daycamps-vergleichen",
      title: "Welches Daycamp passt zu unserer Familie?",
      intro: "Zwei Camps liegen gleich weit entfernt und kosten fast gleich viel. Trotzdem kann eines davon für eure Ferien deutlich besser passen. Diese vier Fragen helfen beim Vergleich.",
      sections: [
        ["1. Wann übernimmt die Leitung die Betreuung?", "Ein Kurs beginnt um 9 Uhr. Du musst um 8.30 Uhr bei der Arbeit sein und brauchst vom Treffpunkt 20 Minuten dorthin. Dann brauchst du eine bestätigte Übergabe spätestens um 8.10 Uhr. Frag nach dem frühesten betreuten Eintreffen und dem spätesten Abholen, auch am letzten Tag."],
        ["2. Was kostet die Woche insgesamt?", "Ein Rechenbeispiel für fünf Tage. Camp A kostet CHF 290 plus CHF 15 pro Mittagessen, zusammen CHF 365. Camp B kostet CHF 340 inklusive Mittagessen. Unter diesen Annahmen spart ihr mit Camp B CHF 25. Rechnet auch Materialmiete, Fahrten und zusätzliche Betreuung ein."],
        ["3. Wie werden die Gruppen gebildet?", "Die Angabe «6 bis 12 Jahre» lässt offen, ob alle zusammen trainieren. Wenn dein Kind zum ersten Mal Fussball spielt oder schon länger programmiert, frag nach der Einteilung nach Erfahrung. Bei einer Altersgrenze zählt je nach Anbieter der Geburtstag oder der Jahrgang."],
        ["4. Was passiert, wenn sich etwas ändert?", "Prüfe vor der Zahlung die Regeln bei Krankheit und Absage. Bei einem Ausflug lohnt sich auch die Frage nach einem Ersatzprogramm bei Regen. Teile Allergien und besondere Bedürfnisse direkt der verantwortlichen Person mit und kläre, wie sie im Alltag berücksichtigt werden."]
      ],
      tip: "Markiere zwei bis vier Angebote mit «Vergleichen». Ein Strich in der Tabelle bedeutet, dass die Angabe fehlt. Kläre offene Punkte beim Anbieter, bevor du buchst."
    },
    fr: {
      slug: "comparer-les-camps",
      title: "Quel camp convient à notre famille ?",
      intro: "Deux camps sont à la même distance et affichent des prix très proches. Pourtant, un seul conviendra peut-être à votre semaine de vacances. Voici quatre questions pour les départager.",
      sections: [
        ["1. Quand commence la prise en charge ?", "Le cours commence à 9 h. Vous devez être au travail à 8 h 30 et le trajet depuis le rendez-vous prend 20 minutes. Il faut donc pouvoir confier votre enfant à l’équipe à 8 h 10 au plus tard. Vérifiez les horaires d’accueil et de départ, y compris le dernier jour."],
        ["2. Combien coûte la semaine complète ?", "Prenons un exemple sur cinq jours. Le camp A coûte CHF 290 plus CHF 15 par repas de midi, soit CHF 365. Le camp B revient à CHF 340, repas compris. Dans cet exemple, le camp B vous fait économiser CHF 25. Pensez aussi à la location du matériel, aux trajets et à l’accueil prolongé."],
        ["3. Comment les groupes sont-ils formés ?", "La mention « 6 à 12 ans » ne précise pas si tout le monde s’entraîne ensemble. Si votre enfant débute au football ou programme déjà depuis longtemps, demandez si les groupes tiennent compte de l’expérience. Vérifiez aussi si la limite d’âge dépend de la date ou de l’année de naissance."],
        ["4. Que se passe-t-il en cas d’imprévu ?", "Avant de payer, consultez les conditions en cas de maladie ou d’annulation. Pour une sortie, demandez quel programme est prévu en cas de pluie. Signalez les allergies et les besoins particuliers à la personne responsable et discutez des dispositions concrètes."]
      ],
      tip: "Cochez « Comparer » pour deux à quatre offres. Un tiret dans le tableau indique une information manquante. Vérifiez ces points auprès de l’équipe avant de réserver."
    }
  },
  {
    de: {
      slug:"erster-camptag", title:"Der erste Camptag ohne Bauchkribbeln?",
      intro:"Am Sonntagabend ist der Rucksack gepackt. Dann kommt die Frage «Was mache ich, wenn ich niemanden kenne?» Drei kleine Vorbereitungen helfen deinem Kind beim Ankommen.",
      sections:[
        ["Den Morgen einmal durchspielen","Schaut euch gemeinsam den Weg zum Treffpunkt an. Wer bringt dein Kind hin, wer holt es ab? Vereinbart einen gut sichtbaren Treffpunkt und klärt mit dem Team, wie die Übergabe läuft."],
        ["Gemeinsam packen","Legt die Packliste des Camps neben den Rucksack. Dein Kind kann Trinkflasche und Regenjacke selbst einpacken. Prüft, ob es ein Mittagessen gibt. Bei Allergien klärt vorher mit der Betreuung, was möglich ist."],
        ["Einen ersten Satz ausprobieren","«Darf ich mitbauen?» ist für viele Kinder leichter als «Willst du mein Freund sein?». Falls dein Kind lieber erst zuschaut, bitte die Betreuung beim Ankommen um eine kleine Aufgabe für den Einstieg."]
      ],
      tip:"Beim Abholen kannst du fragen «Was würdest du mir gerne zeigen?» So zählt auch der kleine Erfolg, den dein Kind heute erlebt hat."
    },
    fr: {
      slug:"premier-jour", title:"Un peu de trac avant le premier jour ?",
      intro:"Dimanche soir, le sac est prêt. Puis vient la question « Et si je ne connais personne ? » Voici trois gestes pour aider votre enfant à prendre ses repères.",
      sections:[
        ["Imaginer le matin ensemble","Repérez ensemble le trajet. Qui accompagne votre enfant et qui viendra le chercher ? Choisissez un point de rendez-vous facile à reconnaître et vérifiez les modalités d’accueil avec l’équipe."],
        ["Faire le sac à deux","Posez la liste du matériel à côté du sac. Laissez votre enfant y ranger sa gourde et sa veste de pluie. Vérifiez si le repas est compris et parlez des allergies avec l’équipe avant le premier jour."],
        ["Préparer une première phrase","« Je peux construire avec vous ? » est souvent plus facile à dire que « Tu veux être mon ami ? ». Si votre enfant préfère observer, demandez à l’équipe de lui confier une petite tâche à son arrivée."]
      ],
      tip:"Au retour, essayez cette question « Qu’est-ce que tu aimerais me montrer ? » Elle laisse de la place aux petites réussites de la journée."
    }
  }
];

export const guidePath = (guide: Record<DcLang, Article>, lang: DcLang) =>
  (lang === "fr" ? "/fr/conseils/" : "/ratgeber/") + guide[lang].slug;
