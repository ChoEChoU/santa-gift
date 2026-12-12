// 화면 위로 천천히 내리는 눈송이. 위치와 속도는 순서로 정해서 서버와 브라우저가 같게 그린다.
const FLAKES = Array.from({ length: 22 }, (_, i) => ({
  left: (i * 37) % 100,
  size: 8 + ((i * 7) % 10),
  duration: 9 + ((i * 5) % 9),
  delay: -((i * 13) % 17),
  drift: ((i % 5) - 2) * 18,
}));

export function Snow() {
  return (
    <div aria-hidden>
      {FLAKES.map((f, i) => (
        <span
          key={i}
          className="flake"
          style={
            {
              left: `${f.left}%`,
              fontSize: f.size,
              animationDuration: `${f.duration}s`,
              animationDelay: `${f.delay}s`,
              "--drift": `${f.drift}px`,
            } as React.CSSProperties
          }
        >
          ❄
        </span>
      ))}
    </div>
  );
}
