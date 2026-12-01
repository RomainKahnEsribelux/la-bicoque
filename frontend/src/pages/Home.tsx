import { Link } from 'react-router-dom'
import housePhoto from '../assets/bicoque-winter.png'
import winterPathPhoto from '../assets/20240120_090417.jpg'
import { directionsUrl } from '../lib/memberWorkflows'

export default function Home() {
  return (
    <section className="house-page">
      <div className="house-intro">
        <div className="house-intro-copy">
          <p className="house-eyebrow">Stavelot · Ardennes belges</p>
          <h1>La Bicoque</h1>
          <p className="house-lead">Une maison de famille, un lieu à partager et une histoire à poursuivre ensemble.</p>
          <p>La Bicoque appartient en indivision à la Société des Bicoquins. Retrouvez ici les informations utiles pour profiter de la maison et suivre sa vie.</p>
          <Link to="/reservation" className="house-button">Préparer un séjour <span aria-hidden="true">→</span></Link>
        </div>
        <img src={housePhoto} alt="Paysage enneigé au coucher du soleil, autour de La Bicoque" className="house-photo" />
      </div>

      <div className="house-details">
        <article>
          <p className="house-eyebrow">Nous trouver</p>
          <h2>Au cœur de Stavelot</h2>
          <p>54, rue de Spa<br />4970 Stavelot, Belgique</p>
          <a href={directionsUrl} target="_blank" rel="noreferrer">Voir l’itinéraire ↗</a>
        </article>
        <article>
          <p className="house-eyebrow">La vie de la maison</p>
          <h2>Ensemble</h2>
          <p>Suivez les travaux et partagez vos idées pour la prochaine assemblée.</p>
          <div className="house-links"><Link to="/travaux">Travaux en cours</Link><Link to="/propositions">Propositions pour l’AG</Link></div>
        </article>
      </div>

      <section className="house-gallery">
        <div>
          <p className="house-eyebrow">En images</p>
          <h2>Un aperçu en hiver</h2>
        </div>
        <img src={winterPathPhoto} alt="Chemin enneigé bordé d’arbres sous un ciel bleu" loading="lazy" />
      </section>
    </section>
  )
}
