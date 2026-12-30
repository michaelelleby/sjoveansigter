# Sjove ansigter

Live masker til kameraet på iPad, lavet til børn omkring 4 år. Gratis, open source, uden reklamer og uden sporing.

![Seks af maskerne på et tegnet barn](eksempel.png)

- Otte fotorealistiske: kartoffel i jorden, kartoffelchips, nugget ved en drive-in, pomfrit i ketchup, regnbue ud af munden, dansende kylling, kanindragt og rensdyr i sneen
- Et farvekridt-hus med regnbue, hvor vinduerne er øjnene og døren er munden
- En børnetegning, hvor den sorte plet er et hul til ansigtet
- Burger der gaber, dinosaur i junglen, tre plyskatte i et legeværelse og en slush ice, der drikkes med sugerør
- En sut, der hopper i munden, når man sutter (spidset mund eller kinder i rytme), og et hus, hvor man kigger ud ad vinduerne. Suttens følsomhed står i `KINDER` i `masks.js`
- En tændstikæske, der åbner, når der er et ansigt, og lukker, når det forsvinder
- Vores egen klodsfigur: et klodshoved med barnets øjne og mund, og en hel figur, der danser efter kroppen på kameraet
- 14 tegnede: bæger med sugerør, kat, enhjørning, drage, hund, løve, klovn, monster, pirat, kaninører og fire tryllespejle (kæmpe øjne, kæmpe mund, ballonhoved, bittelille ansigt)
- Åbn munden, og der kommer regnbue, ild eller tunge ud
- Bægeret tømmes langsomt, mens man drikker (åben eller spidset mund), og fyldes selv igen. Farten står i `DRIKKETID` i `masks.js`
- Op til tre ansigter på én gang, både med forreste og bageste kamera
- Ingen tekst at læse for barnet. Tryk på en figur eller midt på skærmen
- Virker uden internet, når den er lagt på hjemmeskærmen

## Læg den på nettet med GitHub Pages

Kameraet virker kun over https, så filerne skal ligge på en webadresse. GitHub Pages er gratis for offentlige projekter.

1. Lav et nyt offentligt repository på GitHub.
2. Læg indholdet af denne mappe i det, så `index.html` ligger øverst.
3. Gå til Settings, Pages. Vælg "Deploy from a branch", `main` og `/ (root)`.
4. Efter et par minutter ligger appen på `https://<brugernavn>.github.io/<repository>/`.

## Læg den på iPad'en

1. Åbn adressen i Safari, tryk på start og tillad kameraet.
2. Tryk på Del og vælg "Føj til hjemmeskærm".
3. Åbn appen fra hjemmeskærmen én gang med internet. Derefter virker den offline.

## Kør den på din computer

```
python -m http.server 8000
```

Åbn `http://localhost:8000`. Med `http://localhost:8000/?demo` vises et tegnet barn i stedet for kameraet.

## Privatliv

- Kameraets billeder behandles i browserens hukommelse på iPad'en. De gemmes ikke og sendes ikke.
- `index.html` har en Content-Security-Policy, hvor `connect-src` kun er `'self'`. Browseren afviser derfor, at appen kontakter andre servere.
- Appen bruger ingen cookies, konti eller statistik. Den gemmer kun sine egne filer, så den virker offline.
- Den, der hoster siden (fx GitHub), kan se en IP-adresse, når appens filer hentes.

### Hvorfor en ældre udgave af MediaPipe?

Den nyere pakke `@mediapipe/tasks-vision` sender ifølge sin egen README målinger om brug og ydelse til Google. Derfor bruges `@mediapipe/face_mesh` 0.4.1633559619, som ikke gør det. Ulempen er, at Google ikke længere vedligeholder den. Skift ikke til den nye pakke uden at tage stilling til det.

## Lav din egen maske

Maskerne tegnes i `masks.js`. Ansigtet er altid 100 enheder bredt, så en maske passer til alle.

```js
const naese = (ctx, f, t) => {
  paa(ctx, f, 4, [0, 0, 9], c => rund(c, 0, 0, 17, 17, 'red')); // 4 = næsetippen
};
```

Tilføj `{ id: 'naese', navn: 'Rød næse', farve: '#fff', tegn: naese }` til `MASKER`. Knappen laves automatisk. Hæv nummeret i `sw.js`, når du udgiver en ændring.

| Fil | Indhold |
| --- | --- |
| `app.js` | Kamera, ansigtsfinder, knapper |
| `masks.js` | Alle masker |
| `scener.js` | De fotorealistiske scener |
| `billeder/` | Billeder til scenerne, se `billeder/KILDER.md` |
| `spejl.js` | Tegner billedet og trækker det skævt |
| `sw.js` | Gør appen klar til offline brug |
| `klodser.js` | Den dansende klodsfigur |
| `krop.html`, `krop.js` | Finder arme og ben. Starter først, når figuren vælges |
| `vendor/pose/` | MediaPipe Pose 0.5.1675469404 (lite), uændret |
| `vendor/face_mesh/` | MediaPipe Face Mesh, uændret |

## Licens

Koden er MIT, se `LICENSE`. Billedernes licenser står i `billeder/KILDER.md`. MediaPipe Face Mesh og MediaPipe Pose er Apache 2.0, se `LICENSE` i deres mapper.
