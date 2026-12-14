// Trusted static markup for the accommodation page.
export const accommodationMarkup = `<div class="sky"></div><div class="rays" aria-hidden="true"></div><div class="mist" aria-hidden="true"></div><div class="shade"></div><div class="moonpulse"></div><canvas id="fx" aria-hidden="true"></canvas><div class="cursor-glow" aria-hidden="true"></div>


<div class="acc-main">
  <section class="hero">
    <h1>Accommodation</h1>
    <div class="rule in" style="--d:4"><i></i></div>
    <p class="tag in" style="--d:5">Your sanctuary between the shows. A roof, a bed and a short walk to every stage.</p>
    <ul class="chips in" style="--d:6">
      <li><b>22–25</b><span>January 2026</span></li>
      <li><b>4</b><span>nights of fest</span></li>
      <li><b>Campus</b><span>halls of residence</span></li>
    </ul>
  </section>

  <div class="grid">
    <nav class="tabs in" style="--d:6" role="tablist" aria-orientation="vertical" aria-label="Accommodation sections">
      <button class="tab" type="button" role="tab" id="t-contingent" aria-controls="p-contingent" aria-selected="false" tabindex="-1"><span class="thumb" style="--pos:52% 18%;--z:auto 280%" aria-hidden="true"></span><span class="lbl">Contingent<small>Travel as a group</small></span></button>
      <button class="tab" type="button" role="tab" id="t-info" aria-controls="p-info" aria-selected="true"><span class="thumb" style="--pos:62% 30%;--z:auto 200%" aria-hidden="true"></span><span class="lbl">Info<small>About &amp; location</small></span></button>
      <button class="tab" type="button" role="tab" id="t-faq" aria-controls="p-faq" aria-selected="false" tabindex="-1"><span class="thumb" style="--pos:78% 45%;--z:auto 340%" aria-hidden="true"></span><span class="lbl">FAQ<small>Questions answered</small></span></button>
      <button class="tab" type="button" role="tab" id="t-rules" aria-controls="p-rules" aria-selected="false" tabindex="-1"><span class="thumb" style="--pos:45% 80%;--z:auto 300%" aria-hidden="true"></span><span class="lbl">Rules<small>Keep the peace</small></span></button>
      <button class="tab" type="button" role="tab" id="t-map" aria-controls="p-map" aria-selected="false" tabindex="-1"><span class="thumb" style="--pos:92% 70%;--z:auto 240%" aria-hidden="true"></span><span class="lbl">Map<small>Find your way</small></span></button>
    </nav>

    <section class="panel" id="p-contingent" role="tabpanel" tabindex="0" aria-labelledby="t-contingent" hidden>
      <article class="card">
        <div class="kicker">GROUP STAYS</div>
        <h2>Planning a contingent visit?</h2>
        <p>Agree on your group size and arrival time before travelling. Check the <a href="/maps">campus map</a> together so everyone knows where to meet when you arrive.</p>
      </article>
    </section>

    <section class="panel in" style="--d:7" id="p-info" role="tabpanel" tabindex="0" aria-labelledby="t-info">
      <div class="facts">
        <div class="fact"><b>1960</b><span>first edition</span></div>
        <div class="fact"><b>67th</b><span>edition this year</span></div>
        <div class="fact"><b>140 km</b><span>west of Kolkata</span></div>
      </div>
      <article class="card">
        <div class="kicker">ABOUT US</div>
        <h2>Six decades of art and culture</h2>
        <p>Spring Fest, since its inception in 1960, has stood as a shining example of cultural excellence, growing exponentially in scale, participation and grandeur. Renowned for its world-class performances, diverse events and a vibrant atmosphere, the fest draws massive crowds, creating an unparalleled celebration of art and culture.</p>
      </article>
      <article class="card">
        <div class="kicker">LOCATION OVERVIEW</div>
        <h2>Getting to Kharagpur</h2>
        <p>Kharagpur is about 140 km west of Kolkata and well connected by road and rail. It can be reached in about 2 hours by train or 3 hours by car from Howrah Railway Station, and direct trains link it to most of the country's major cities. The institute is a short ride from Kharagpur station.</p>
      </article>
    </section>

    <section class="panel" id="p-faq" role="tabpanel" tabindex="0" aria-labelledby="t-faq" hidden>
      <details open><summary>What are the dates of Spring Fest 2026?</summary><p>The 67th edition of Spring Fest will be organised from 22nd to 25th January 2026.</p></details>
      <details><summary>How far is the campus from Kolkata?</summary><p>About 140 km: roughly 2 hours by train or 3 hours by car from Howrah.</p></details>
    </section>

    <section class="panel" id="p-rules" role="tabpanel" tabindex="0" aria-labelledby="t-rules" hidden>
      <article class="card">
        <div class="kicker">HOUSE RULES</div>
        <h2>Leave only good memories</h2>
        <p>We care about our campus as much as you care about enjoying it to the fullest in Spring Fest. Follow these simple rules to make this SF a memorable one, not a dreadful one.</p>
      </article>
    </section>

    <section class="panel" id="p-map" role="tabpanel" tabindex="0" aria-labelledby="t-map" hidden>
      <div class="map"><iframe title="Map of IIT Kharagpur" loading="lazy" src="https://www.openstreetmap.org/export/embed.html?bbox=87.296%2C22.304%2C87.326%2C22.326&layer=mapnik"></iframe></div>
      <p class="map-link"><a href="/maps">Explore the campus map</a></p>
    </section>
  </div>
</div>`;
