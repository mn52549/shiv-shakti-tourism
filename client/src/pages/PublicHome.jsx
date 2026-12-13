
import { Link } from "react-router-dom";
import {
  ArrowRight,
  MapPin,
  ShieldCheck,
  CarFront,
  Compass,
} from "lucide-react";

export default function PublicHome() {
  return (
    <div className="public-home">

      {/* HERO SECTION */}
      <section className="public-hero">
        <div className="public-hero-overlay" />

        <div className="public-hero-content">
          <span className="public-eyebrow">
            <span className="public-eyebrow-line" />
            YOUR JOURNEY, OUR COMMITMENT
          </span>

          <h1>
            Every Journey
            <br />
            <span>Deserves a Better</span>
            <br />
            Experience.
          </h1>

          <p>
            Discover comfortable, driver-operated travel
            with Shiv Shakti Tourism. From the first mile
            to your destination, make every journey count.
          </p>

          <div className="public-hero-actions">
            <Link to="/trips" className="public-button-gold">
              Explore River Trips
              <ArrowRight size={18} />
            </Link>

            <Link to="/contact" className="public-button-outline">
              Contact Us
            </Link>
          </div>

          <div className="public-hero-note">
            <MapPin size={17} />
            <span>Based in Surat, Gujarat, India</span>
          </div>
        </div>

        <div className="public-hero-bottom">
          <span>SHIV SHAKTI TOURISM</span>
          <span>TRAVEL • EXPLORE • EXPERIENCE</span>
        </div>
      </section>

      {/* INTRODUCTION */}
      <section className="public-intro">
        <div className="public-section-label">
          <span>01</span>
          <span>ABOUT OUR JOURNEYS</span>
        </div>

        <div className="public-intro-grid">
          <div>
            <h2>
              Travel should be
              <br />
              <span>about the experience.</span>
            </h2>
          </div>

          <div className="public-intro-text">
            <p>
              At Shiv Shakti Tourism, we believe every
              journey deserves thoughtful planning and
              dependable travel arrangements.
            </p>

            <p>
              Our driver-operated travel service is designed
              to help you focus on the destination while
              we take care of the drive.
            </p>

            <Link to="/contact" className="public-text-link">
              Get in touch <ArrowRight size={17} />
            </Link>
          </div>
        </div>
      </section>

      {/* FEATURES */}
      <section className="public-features">
        <div className="public-section-label">
          <span>02</span>
          <span>THE SHIV SHAKTI DIFFERENCE</span>
        </div>

        <div className="public-features-heading">
          <h2>
            Made for the
            <span> journey ahead.</span>
          </h2>
          <p>
            A travel experience built around your journey,
            your destination and your comfort.
          </p>
        </div>

        <div className="public-feature-grid">
          <article className="public-feature-card">
            <div className="public-feature-icon">
              <CarFront size={25} />
            </div>
            <h3>Driver-Operated Travel</h3>
            <p>
              Travel with a driver so you can focus on
              enjoying the journey.
            </p>
          </article>

          <article className="public-feature-card">
            <div className="public-feature-icon">
              <Compass size={25} />
            </div>
            <h3>Journey Planning</h3>
            <p>
              Discuss your destination and travel
              requirements with our team.
            </p>
          </article>

          <article className="public-feature-card">
            <div className="public-feature-icon">
              <ShieldCheck size={25} />
            </div>
            <h3>Personal Assistance</h3>
            <p>
              Get in touch with us to discuss your trip
              and travel arrangements.
            </p>
          </article>
        </div>
      </section>

      {/* CALL TO ACTION */}
      <section className="public-cta">
        <div>
          <span className="public-eyebrow">
            LET'S PLAN YOUR NEXT JOURNEY
          </span>

          <h2>
            Your next destination
            <br />
            is waiting.
          </h2>

          <p>
            Tell us where you want to go.
            Let's discuss your travel plans.
          </p>
        </div>

        <Link to="/contact" className="public-button-gold">
          Start Planning
          <ArrowRight size={18} />
        </Link>
      </section>

    </div>
  );
}
