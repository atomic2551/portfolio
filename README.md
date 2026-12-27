# Portfolio of Rahmatjon Boboqulov

**Live:** https://atomic2551.github.io/portfolio/ (Uzbek, [English](https://atomic2551.github.io/portfolio/en/), [Russian](https://atomic2551.github.io/portfolio/ru/))

The site is an 8-storey building with a 5-storey security block next to it. The plan of the main building is real: ArchiVision read it from a CAD drawing. Every floor is a drawer with a project inside, and seven of the projects can be tried on the page. The page is plain HTML, CSS and JavaScript; Three.js is loaded only for the building. Without WebGL or JavaScript the page still shows all of its content.

## Saytni tahrirlash

1. Hamma matn `src/content.mjs` faylida. Uchtalik ro‘yxatlar tartibi: o‘zbekcha, inglizcha, ruscha.
2. Tahrirdan keyin shu buyruqni bering, u uchala sahifani qayta yig‘adi (paket o‘rnatish shart emas):

   ```
   node build.mjs
   ```

3. O‘zgarishni `main` tarmog‘iga push qiling. GitHub Pages bir-ikki daqiqada yangilanadi, brauzerda Ctrl+F5 bosing.

**Yangi rasm:** `python tools/img.py rasm.png nomi` (Pillow kerak). Keyin `nomi` ni `content.mjs` dagi `gallery` ga yozing.

**Yangi loyiha:** kichigi `content.mjs` dagi `more.items` ga, xavfsizlik yo‘nalishidagisi `block.cards` ga qo‘shiladi. `fresh: true` yozilsa, "yangi" belgisi chiqadi. Loyihalar soni `ui.description`, `ui.sheet` va `facts.rows` da ham yozilgan.

**Claude skill’lari:** ro‘yxati `content.mjs` dagi `skills` da, rasmi `sk-<nomi>`.

**CV:** `cv/Rahmatjon_Boboqulov_CV.pdf` faylini shu nom bilan almashtiring.

**3D bino va kran:** kodi `src/tower/` da. O‘zgartirilsa, `npm install` va `npm run tower`, keyin `node build.mjs`.

**Kirish animatsiyasi:** `src/intro.js`, matni `content.mjs` dagi `intro` da. Har bir brauzerda bir marta ko‘rinadi; sahifa oxiridagi "Ochilishini qayta ko‘rish" tugmasi uni takrorlaydi.

**Yakun (RAHMAT → RAHMATJON):** `src/app.js` dagi "the farewell" qismi, matni `content.mjs` dagi `thanks` da.

**Yangi yil bezagi** (qor, chiroqlar, archa) har yili 18-dekabrdan 14-yanvargacha o‘zi yoqiladi. Sanalar `src/app.js` dagi `festive` qatorida.

| Joy | Nima |
|---|---|
| `src/content.mjs` | matnlar, raqamlar, havolalar |
| `src/style.css`, `src/app.js` | ko‘rinish va harakat |
| `src/drawings.mjs` | kod bilan chizilgan reja, daftar, muqovalar |
| `src/tower/` | 3D bino; `plan.json` ArchiVision’dagi haqiqiy reja, `block.js` xavfsizlik bloki |
| `assets/` | tayyor rasm, video, ovoz |
| `index.html`, `en/`, `ru/` | `build.mjs` yasaydi, qo‘lda tahrirlanmaydi |

Avvalgi ko‘rinishlar teglarda saqlangan: `v1` eski dizayn, `v2` kran va animatsiyalardan oldingi bino, `v3` xavfsizlik blokidan oldingi bino.
