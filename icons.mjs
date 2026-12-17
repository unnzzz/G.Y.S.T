import sharp from "sharp";
import fs from "node:fs";
const root = "ios/App/App/Assets.xcassets/";
for (const size of [1024, 2732, 180]) {
  const logo = await sharp("public/logo.svg", { density: 1200 })
    .resize(size === 2732 ? 560 : Math.round(size * 0.8))
    .png()
    .toBuffer();
  const png = await sharp({
    create: { width: size, height: size, channels: 3, background: "#fafaf7" },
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
