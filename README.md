# Portfolio of Rahmatjon Boboqulov

**Live:** https://atomic2551.github.io/portfolio/ (Uzbek, [English](https://atomic2551.github.io/portfolio/en/), [Russian](https://atomic2551.github.io/portfolio/ru/))

The visitor says what is needed; hundreds of cursors, the AI crew, turn into it, draw the screen of a project that already does the job, line by line, and play a small scene beside it. Pictures further down are drawn the same way, and seven of the projects can be tried on the page. Plain HTML, CSS and JavaScript, no packages. Without JavaScript the page still shows all of its content.

## Saytni tahrirlash

1. Hamma matn `src/content.mjs` faylida. Uchtalik ro‘yxatlar tartibi: o‘zbekcha, inglizcha, ruscha.
2. Tahrirdan keyin shu buyruqni bering, u uchala sahifani qayta yig‘adi (paket o‘rnatish shart emas):

   ```
   node build.mjs
   ```

3. O‘zgarishni `main` tarmog‘iga push qiling. GitHub Pages bir-ikki daqiqada yangilanadi, brauzerda Ctrl+F5 bosing.

**Yangi rasm:** `python tools/img.py rasm.png nomi` (Pillow kerak). Keyin `nomi` ni `content.mjs` dagi `gallery` ga yozing.

**Yangi loyiha:** kichigi `content.mjs` dagi `more.items` ga, xavfsizlik yo‘nalishidagisi `block.cards` ga qo‘shiladi. `fresh: true` yozilsa, "yangi" belgisi chiqadi. Loyihalar soni `ui.description` va `facts.rows` da ham yozilgan.

**Claude skill’lari:** ro‘yxati `content.mjs` dagi `skills` da, rasmi `sk-<nomi>`.

**CV:** `cv/Rahmatjon_Boboqulov_CV.pdf` faylini shu nom bilan almashtiring.

**Istaklar (bosh ekran):** `content.mjs` dagi `ask.list`. Har qatorda loyiha, tugma matni, namunaviy so‘rov, topiladigan so‘z bo‘laklari (`words`), rang (`paint`) va sahna (`shape`) bor. Birinchi sakkiztasi tugma bo‘lib chiqadi.

**Sahnalar:** `src/scenes.js`. Har sahna qatlamlardan iborat: qora rasm, rang va harakat.

**Yakun (RAHMAT → RAHMATJON):** `src/app.js` dagi "the farewell" qismi, matni `content.mjs` dagi `thanks` da.

| Joy | Nima |
|---|---|
| `src/content.mjs` | matnlar, raqamlar, havolalar |
| `src/style.css`, `src/app.js` | ko‘rinish va harakat |
| `src/drawings.mjs` | kod bilan chizilgan reja, daftar, muqovalar |
| `src/ask.js` | bosh ekran: so‘rov, sichqonchalar, loyiha |
| `src/draw.js` | rasmni chiziqlarga ajratib chizadi va bo‘yaydi |
| `src/scenes.js` | loyihalar sahnalari |
| `assets/` | tayyor rasm, video, ovoz |
| `index.html`, `en/`, `ru/` | `build.mjs` yasaydi, qo‘lda tahrirlanmaydi |

Avvalgi ko‘rinishlar teglarda saqlangan: `v1` eski dizayn, `v2` kran va animatsiyalardan oldingi bino, `v3` xavfsizlik blokidan oldingi bino, `v4` brigada chizgan bino.
