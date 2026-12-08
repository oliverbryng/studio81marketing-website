import '../../styles/showcase.css';

/*
 * Showcase visuals for "What we make", drawn in HTML/CSS (no stock photos, no client work).
 * Each one shows a format Studio81 designs, branded "your brand" so nobody mistakes it for a real client.
 * Everything scales with the tile through container query units.
 */

export type ArtKind = 'poster' | 'web' | 'shop' | 'identity';

function Poster() {
  return (
    <div className="art art--poster">
      <div className="pst pst--back">
        <span>81</span>
      </div>
      <div className="pst">
        <span className="pst__top">
          <i>New season</i>
          <i>01</i>
        </span>
        <span className="pst__big">
          Stop
          <br />
          the
          <br />
          scroll.
        </span>
        <span className="pst__row">
          <i>Now open</i>
          <i>yourbrand.com</i>
        </span>
      </div>
      <div className="art__floor" />
    </div>
  );
}

function Web() {
  return (
    <div className="art art--web">
      <div className="win">
        <div className="win__bar">
          <i />
          <i />
          <i />
          <span>yourbrand.com</span>
        </div>
        <div className="win__body">
          <div className="win__nav">
            <b>yourbrand</b>
            <span />
            <span />
            <span />
            <em>Shop now</em>
          </div>
          <div className="win__hero">
            <div>
              <h4>
                Built to
                <br />
                convert.
              </h4>
              <p>
                <span />
                <span />
              </p>
              <em>Get started</em>
            </div>
            <div className="win__img" />
          </div>
          <div className="win__row">
            <span />
            <span />
            <span />
          </div>
        </div>
      </div>
    </div>
  );
}

function Shop() {
  return (
    <div className="art art--shop">
      <div className="shp-grid">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="shp-grid__item">
            <span />
            <i />
          </div>
        ))}
      </div>
      <div className="shp-phone">
        <div className="shp-phone__img">
          <div className="shp-bottle" />
        </div>
        <b>Signature serum</b>
        <small>Hydrating · 30 ml</small>
        <div className="shp-chips">
          <i className="is-on">30 ml</i>
          <i>50 ml</i>
        </div>
        <div className="shp-btn">Add to bag</div>
      </div>
      <div className="shp-toast">
        <span>✓</span> Order confirmed
      </div>
    </div>
  );
}

function Identity() {
  return (
    <div className="art art--identity">
      <div className="idn-type">Aa</div>
      <div className="idn-card idn-card--dark">
        <span className="idn-mark">yb</span>
      </div>
      <div className="idn-card idn-card--light">
        <span className="idn-word">
          your<em>brand</em>
        </span>
        <small>hello@yourbrand.com</small>
      </div>
      <div className="idn-sw">
        <i />
        <i />
        <i />
        <i />
      </div>
    </div>
  );
}

export function ShowcaseArt({ kind }: { kind: ArtKind }) {
  if (kind === 'poster') return <Poster />;
  if (kind === 'web') return <Web />;
  if (kind === 'shop') return <Shop />;
  return <Identity />;
}
