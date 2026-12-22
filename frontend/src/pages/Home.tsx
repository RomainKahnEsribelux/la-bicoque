import { Link } from 'react-router-dom'
import houseArchivePhoto from '../assets/bicoque-summer-2019.jpg'
import painterlyHousePhoto from '../assets/bicoque-2019-painterly.jpg'
import houseWorksPhoto from '../assets/bicoque-works-2008.jpg'
import winterViewPhoto from '../assets/bicoque-winter.png'
import winterPathPhoto from '../assets/20240120_090417.jpg'

export default function Home() {
  return (
    <section className="house-page">
      <div className="house-intro">
        <div className="house-intro-copy">
          <p className="house-eyebrow">Maison des Bicoquins · Stavelot</p>
          <h1>La Bicoque</h1>
          <p className="house-lead">Une maison de famille où l’on se retrouve et où l’on prend soin des lieux.</p>
          <Link to="/reservation" className="house-button">Préparer un séjour <span aria-hidden="true">→</span></Link>
        </div>
        <figure className="house-photo-figure">
          <img
            src={houseArchivePhoto}
            alt="La façade de la Bicoque vue depuis le jardin, en été 2019"
            className="house-photo"
          />
          <figcaption>La Bicoque en été 2019 · Le Bicoque illustré n° 33, juin 2021, p. 1.</figcaption>
        </figure>
      </div>

      <section className="house-gallery">
        <div className="house-gallery-intro">
          <p className="house-eyebrow">La maison, au fil des années</p>
          <h2>Quelques vues de la Bicoque</h2>
        </div>
        <div className="house-gallery-images">
          <figure className="house-gallery-figure">
            <img src={painterlyHousePhoto} alt="Vue de la Bicoque réinterprétée comme une peinture" loading="lazy" />
            <figcaption>Une vue d’été réinterprétée en peinture · LBI n° 29, février 2020, p. 1.</figcaption>
          </figure>
          <figure className="house-gallery-figure">
            <img src={houseWorksPhoto} alt="La Bicoque entourée d’échafaudages pendant des travaux" loading="lazy" />
            <figcaption>La maison pendant les travaux de 2008 · LBI n° 33, juin 2021, p. 8.</figcaption>
          </figure>
          <figure className="house-gallery-figure">
            <img src={winterPathPhoto} alt="Chemin enneigé dans le parc de La Bicoque" loading="lazy" />
            <figcaption>Le chemin du parc après la neige.</figcaption>
          </figure>
          <figure className="house-gallery-figure">
            <img src={winterViewPhoto} alt="Le soleil se couche sur le paysage enneigé autour de La Bicoque" loading="lazy" />
            <figcaption>La lumière du soir sur le paysage.</figcaption>
          </figure>
        </div>
      </section>
    </section>
  )
}
