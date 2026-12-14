// Match the former native 160-point image canvas, including its transparent padding.
export const splashImageSize = 160;
export const vineArt = { left: 79, top: 75, width: 918, height: 873 };
const staticImage = { size: 512, left: 41, top: 52, inkWidth: 430 };
export function splashGeometry(width: number, height: number) {
  const size = Math.min(splashImageSize, width, height);
  const scale = size * (staticImage.inkWidth / staticImage.size) / vineArt.width;
  return {
    size,
    scale,
    left: size * staticImage.left / staticImage.size,
    top: size * staticImage.top / staticImage.size,
    width: vineArt.width * scale,
    height: vineArt.height * scale,
  };
}
