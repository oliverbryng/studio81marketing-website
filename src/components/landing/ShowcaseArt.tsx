import '../../styles/showcase.css';

/*
 * Visuals for "What we do": one per Studio81 service, drawn in HTML/CSS (no stock photos, no client work).
 * Everything is branded "your brand" so nobody mistakes it for a real client.
 * Each composition scales with its tile through container query units.
 */

export type ArtKind = 'web' | 'identity' | 'mail' | 'social' | 'content' | 'poster';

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
      <div className="srch">
        <span className="srch__q">
          <i>⌕</i> your brand
        </span>
        <span className="srch__hit">
          <b>Your Brand</b>
          <small>yourbrand.com</small>
        </span>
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

function Mail() {
  return (
    <div className="art art--mail">
      <div className="inbox">
        {['Welcome to the list', 'New in: the spring edit', 'Your guide is ready'].map((t, i) => (
          <div key={t} className={`inbox__row${i === 1 ? ' is-new' : ''}`}>
            <span className="inbox__dot" />
            <b>Your Brand</b>
            <span>{t}</span>
          </div>
        ))}
      </div>
      <div className="sign">
        <h4>
          Join the
          <br />
          list.
        </h4>
        <span className="sign__field">your@email.com</span>
        <span className="sign__btn">Subscribe</span>
      </div>
    </div>
  );
}

function Social() {
  return (
    <div className="art art--social">
      <div className="soc-phone">
        <div className="soc-head">
          <span className="soc-av">yb</span>
          <b>yourbrand</b>
          <em>Follow</em>
        </div>
        <div className="soc-img">
          <span>
            Out
            <br />
            now.
          </span>
        </div>
        <div className="soc-bar">
          <i>♥</i>
          <i>◌</i>
          <i>➤</i>
        </div>
        <span className="soc-line" />
        <span className="soc-line soc-line--short" />
      </div>
      <div className="soc-chip soc-chip--a">♥ New likes</div>
      <div className="soc-chip soc-chip--b">+ New followers</div>
    </div>
  );
}

function Content() {
  return (
    <div className="art art--content">
      <div className="cam">
        <div className="cam__scene">
          <div className="cam__obj" />
        </div>
        <span className="cam__c cam__c--tl" />
        <span className="cam__c cam__c--tr" />
        <span className="cam__c cam__c--bl" />
        <span className="cam__c cam__c--br" />
        <span className="cam__rec">
          <i /> REC
        </span>
        <span className="cam__tc">00:00:12:08</span>
        <span className="cam__fmt">4K · 24 fps</span>
        <span className="cam__focus" />
      </div>
    </div>
  );
}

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

const ART: Record<ArtKind, () => React.JSX.Element> = { web: Web, identity: Identity, mail: Mail, social: Social, content: Content, poster: Poster };

export function ShowcaseArt({ kind }: { kind: ArtKind }) {
  const A = ART[kind];
  return <A />;
}
