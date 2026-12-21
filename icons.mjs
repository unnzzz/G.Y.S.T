import sharp from "sharp";
import fs from "node:fs";
const root = "ios/App/App/Assets.xcassets/";
for (const size of [1024, 2732, 180]) {
  // The web mark is transparent. Render the standalone device icon on lavender.
  const svg = fs.readFileSync("public/logo.svg", "utf8");
  const logo = await sharp(Buffer.from(svg), { density: 420 })
    .resize(Math.round(size === 2732 ? 490 : size * 0.86))
    .png()
    .toBuffer();
  const png = await sharp({
    create: {
      width: size,
      height: size,
      channels: 3,
      background: size === 2732 ? "#faf8fc" : "#d7baff",
    },
  })
    .composite([{ input: logo }])
    .removeAlpha()
    .png()
    .toBuffer();
  const result = await sharp(png)
    .removeAlpha()
    .png({ palette: true })
    .toBuffer();
  if (size === 2732) {
    for (let f of fs.readdirSync(root + "Splash.imageset"))
      if (f.endsWith("png"))
        fs.writeFileSync(root + "Splash.imageset/" + f, result);
  } else
    fs.writeFileSync(
      size === 180
        ? "public/apple-touch-icon.png"
        : root + "AppIcon.appiconset/AppIcon-512@2x.png",
      result,
    );
}
