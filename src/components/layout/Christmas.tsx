import santa from "@/assets/christmas/santa.webp";
import tree from "@/assets/christmas/tree.webp";
import gift from "@/assets/christmas/gift.webp";
import snowman from "@/assets/christmas/snowman.webp";

/** Falling snow for the Christmas theme. Decorative only: hidden for reduced motion. */
const FLAKES = Array.from({ length: 36 }, (_, i) => ({
  left: (i * 37) % 100,
  delay: (i * 0.7) % 9,
  duration: 8 + ((i * 13) % 8),
  size: 3 + ((i * 7) % 5),
}));

export function Snowfall() {
  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
      {FLAKES.map((f, i) => (
        <span
          key={i}
          className="snowflake"
          style={{
            left: `${String(f.left)}%`,
            width: f.size,
            height: f.size,
            animationDuration: `${String(f.duration)}s`,
            animationDelay: `-${String(f.delay)}s`,
          }}
        />
      ))}
    </div>
  );
}

/** Holiday artwork along the bottom edge. Purely decorative; it never covers controls. */
export function ChristmasArt() {
  return (
    <div
      aria-hidden="true"
      className="decor pointer-events-none fixed inset-x-0 bottom-0 z-0 flex items-end justify-between px-4 opacity-60"
    >
      <img src={gift} alt="" draggable={false} className="h-12 w-auto" />
      <img src={snowman} alt="" draggable={false} className="h-20 w-auto" />
      <img src={tree} alt="" draggable={false} className="h-36 w-auto" />
      <img src={santa} alt="" draggable={false} className="h-24 w-auto" />
    </div>
  );
}
