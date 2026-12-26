
export default function ComingSoon({ title }: { title: string }) {
  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        backgroundColor: "#000",
        overflow: "hidden",
      }}
    >
      <picture>
        <source
          media="(orientation: portrait)"
          srcSet="/coming-soon/mobile.png"
        />

        <img
          src="/coming-soon/desktop.png"
          alt={`${title} coming soon`}
          style={{
            width: "100%",
            height: "100%",
            objectFit: "cover",
            display: "block",
          }}
        />
      </picture>
    </div>
  );
}
