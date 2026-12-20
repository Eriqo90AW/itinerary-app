import { LottieLight as Lottie } from "lottie-react";
const animation = {
  v: "5.9.0",
  fr: 30,
  ip: 0,
  op: 45,
  w: 300,
  h: 160,
  assets: [],
  layers: Array.from({ length: 16 }, (_, i) => {
    const angle = (i * Math.PI) / 8;
    return {
      ty: 4,
      ind: i + 1,
      ip: 0,
      op: 45,
      st: 0,
      sr: 1,
      ks: {
        o: {
          a: 1,
          k: [
            { t: 0, s: [100], h: 1 },
            {
              t: 22,
              s: [100],
              o: { x: [0.4], y: [0] },
              i: { x: [0.8], y: [1] },
            },
            { t: 44, s: [0] },
          ],
        },
        r: { a: 0, k: 22.5 * i },
        a: { a: 0, k: [0, 0, 0] },
        s: { a: 0, k: [100, 100, 100] },
        p: {
          a: 1,
          k: [
            {
              t: 0,
              s: [150, 80, 0],
              o: { x: 0.2, y: 0.8 },
              i: { x: 0.4, y: 1 },
            },
            {
              t: 44,
              s: [150 + 140 * Math.cos(angle), 80 + 75 * Math.sin(angle), 0],
            },
          ],
        },
      },
      shapes: [
        {
          ty: "rc",
          p: { a: 0, k: [0, 0] },
          s: { a: 0, k: [6, 12] },
          r: { a: 0, k: 3 },
        },
        {
          ty: "fl",
          c: { a: 0, k: i % 2 ? [1, 0.43, 0.1, 1] : [0.2, 0.7, 0.4, 1] },
          o: { a: 0, k: 100 },
          r: 1,
        },
      ],
    };
  }),
};
export default function Sparkles() {
  return <Lottie className="burst" src={animation} autoplay loop={false} />;
}
