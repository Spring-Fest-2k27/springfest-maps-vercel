import EventsCarousel from "./EventsCarousel";
import "./theme.css";

// Linked here because the build drops a font @import that ends up below other styles.
const FONTS = "https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,500;0,600;0,700;1,500;1,600&family=EB+Garamond:wght@400;500;600&display=swap";

export default function Page() {
  return (
    <>
      <link rel="stylesheet" href={FONTS} precedence="default" />
      <EventsCarousel />
    </>
  );
}
