const fs = require("fs");
const path = require("path");

exports.default = async function afterPack(context) {
  const outDir = context.appOutDir;
  const removable = [
    "dxcompiler.dll",
    "vk_swiftshader.dll",
    "vk_swiftshader_icd.json",
    "vulkan-1.dll",
    "LICENSES.chromium.html",
  ];
  for (const file of removable) {
    const target = path.join(outDir, file);
    if (fs.existsSync(target)) {
      fs.unlinkSync(target);
    }
  }
};
