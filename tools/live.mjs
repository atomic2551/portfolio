// Takes the moving pictures of the GitHub profile (repository atomic2551/atomic2551) for this site: node tools/live.mjs <folder of that repository>
import fs from "node:fs";
const from = process.argv[2]; if (!from) throw new Error("the folder of the profile repository is missing");
/** leaves only the part of the picture that is needed here; the site writes the names and texts itself */
const crop = (svg, x, w, h) => svg.replace(/viewBox="0 0 [\d.]+ [\d.]+" width="[\d.]+" height="[\d.]+"/, `viewBox="${x} 0 ${w} ${h}" width="${w}" height="${h}"`).replace(/ clip-path="url\(#panel\)"/, "");
for (const lang of ["uz", "en", "ru"]) {
  const read = (name) => fs.readFileSync(`${from}/assets/${lang}/${name}.svg`, "utf8"), put = (name, svg) => fs.writeFileSync(`assets/live/${lang}/${name}.svg`, svg); fs.mkdirSync(`assets/live/${lang}`, { recursive: true });
  put("building", crop(read("archivision"), 346, 500, 352).replace(/<path d="M0 0h846v352H0z" fill="#0e3440"\/>/, "")); put("pulim-ketdi", crop(read("pulim-ketdi"), 0, 418, 214));
  for (const name of ["tests", "tests-phone"]) put(name, read(name));
}
