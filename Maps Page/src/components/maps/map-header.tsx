export function MapHeader() {
  return (
    <header className="map-header">
      <div className="map-brand">
        <span className="lantern-mark" aria-hidden="true">灯</span>
        <div><span className="eyebrow">IIT Kharagpur</span><strong>SPRING FEST <em>2026</em></strong></div>
      </div>
      <div className="map-title"><span>Crimson Coruscation</span><b>Maps</b></div>
      <nav className="map-nav" aria-label="Primary navigation">
        <a href="#schedule">Schedule</a><a href="#discover">Discover</a><a href="#about">About</a>
        <button className="profile-button" aria-label="Open profile">◎</button>
      </nav>
    </header>
  );
}
