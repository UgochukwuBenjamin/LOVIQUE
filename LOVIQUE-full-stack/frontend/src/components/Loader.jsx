
import "./Loader.css";

export default function Loader() {
  return (
    <div className="lovique-loader">
      <div className="loader-glow glow-one"></div>
      <div className="loader-glow glow-two"></div>

      <div className="love-loader-content">

        <div className="love-animation">

          <div className="love-orbit orbit-one"></div>
          <div className="love-orbit orbit-two"></div>
          <div className="love-orbit orbit-three"></div>

          <span className="floating-heart heart-one">♥</span>
          <span className="floating-heart heart-two">♥</span>
          <span className="floating-heart heart-three">♥</span>
          <span className="floating-heart heart-four">♥</span>

          <div className="main-love-heart">
            <span>♥</span>
          </div>

        </div>

        <h1 className="love-loader-logo">
          LOVIQUE<span>.</span>
        </h1>

        <p className="love-loader-message">
          Something beautiful is coming...
        </p>

        <div className="love-loading-line">
          <div className="love-loading-progress"></div>
        </div>

        <p className="love-loader-caption">
          CREATING YOUR EXPERIENCE
        </p>

      </div>

      <div className="loader-bottom-text">
        MADE WITH <span>♥</span> FOR CONNECTION
      </div>
    </div>
  );
}
