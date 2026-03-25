import { Link } from "react-router-dom"
import styles from "./LandingPage.module.css"
import { MdVerified, MdArrowForward, MdCheckCircle, MdSpeed, MdSecurity, MdAutoAwesome, MdBarChart, MdPeople, MdShield } from "react-icons/md"

export function LandingPage() {
  return (
    <div className={styles.page}>

      <nav className={styles.nav}>
        <div className={styles.navBrand}>
          <div className={styles.navLogo}><MdVerified size={22} /></div>
          <span className={styles.navName}>SenVerify</span>
        </div>
        <div className={styles.navLinks}>
          <a href="#features">Fonctionnalites</a>
          <a href="#documents">Documents</a>
          <a href="#stats">Statistiques</a>
        </div>
        <div className={styles.navActions}>
          <Link to="/login" className={styles.navLogin}>Se connecter</Link>
          <Link to="/register" className={styles.navRegister}>Commencer <MdArrowForward size={16} /></Link>
        </div>
      </nav>

      <section className={styles.hero}>
        <div className={styles.heroBadge}><MdVerified size={14} /><span>Plateforme officielle · Senegal 🇸🇳</span></div>
        <h1 className={styles.heroTitle}>
          Verifiez vos documents<br />
          <span className={styles.heroGradient}>administratifs</span><br />
          en 30 secondes
        </h1>
        <p className={styles.heroDesc}>
          SenVerify utilise l intelligence artificielle pour analyser, classifier et valider
          automatiquement vos documents officiels senegalais. CNI, Passeport, NINA, SENELEC et plus encore.
        </p>
        <div className={styles.heroActions}>
          <Link to="/register" className={styles.heroCta}>
            Commencer gratuitement <MdArrowForward size={18} />
          </Link>
          <Link to="/login" className={styles.heroSecondary}>Se connecter</Link>
        </div>
        <div className={styles.heroStats}>
          {[
            {value:"30s",label:"Temps de verification"},
            {value:"99%",label:"Precision IA"},
            {value:"6",label:"Types de documents"},
            {value:"SHA-256",label:"Securite des donnees"},
          ].map(s=>(
            <div key={s.label} className={styles.heroStat}>
              <span className={styles.heroStatVal}>{s.value}</span>
              <span className={styles.heroStatLabel}>{s.label}</span>
            </div>
          ))}
        </div>
      </section>

      <section className={styles.logoBand}>
        <span>Concu pour</span>
        {["Banques","Administrations","Employeurs","Assurances","Telecoms","Notaires"].map(l=>(
          <div key={l} className={styles.logoBandItem}>{l}</div>
        ))}
      </section>

      <section className={styles.features} id="features">
        <div className={styles.sectionHeader}>
          <span className={styles.sectionTag}>Pourquoi SenVerify</span>
          <h2>La plateforme la plus avancee<br />pour la verification documentaire</h2>
          <p>Combine intelligence artificielle, OCR et regles metier pour une precision maximale</p>
        </div>
        <div className={styles.featuresGrid}>
          {[
            {icon:MdSpeed,title:"Ultra rapide",desc:"Resultat en moins de 30 secondes grace au pipeline IA optimise et au traitement parallele.",color:"green"},
            {icon:MdAutoAwesome,title:"IA de pointe",desc:"YOLO, EfficientNet, PaddleOCR et LayoutLMv3 travaillent ensemble pour une precision de 99%.",color:"purple"},
            {icon:MdSecurity,title:"Securite maximale",desc:"Chiffrement SHA-256, authentification JWT, controle des acces par roles et audit complet.",color:"gold"},
            {icon:MdBarChart,title:"Tableau de bord",desc:"Suivez toute votre activite, exportez vos rapports en PDF/Excel et analysez vos statistiques.",color:"blue"},
            {icon:MdPeople,title:"Multi-utilisateurs",desc:"Gestion des roles : Admin, Agent bancaire, Employeur, Lecteur. Chaque role a ses permissions.",color:"orange"},
            {icon:MdShield,title:"Anti-fraude",desc:"Detection automatique des anomalies, documents expires, falsifications et incoherences.",color:"red"},
          ].map(f=>(
            <div key={f.title} className={styles.featureCard}>
              <div className={styles.featureIconWrap+" "+styles["fi_"+f.color]}>
                <f.icon size={22} />
              </div>
              <h3>{f.title}</h3>
              <p>{f.desc}</p>
            </div>
          ))}
        </div>
      </section>

      <section className={styles.documents} id="documents">
        <div className={styles.sectionHeader}>
          <span className={styles.sectionTag}>Documents supportes</span>
          <h2>6 types de documents officiels</h2>
          <p>Tous les documents administratifs senegalais pris en charge</p>
        </div>
        <div className={styles.docsGrid}>
          {[
            {emoji:"🪪",name:"CNI",desc:"Carte Nationale d Identite",fields:["Nom & Prenom","Date de naissance","Numero CNI","Date expiration"]},
            {emoji:"📘",name:"Passeport",desc:"Passeport biometrique",fields:["Informations MRZ","Numero passeport","Nationalite","Date expiration"]},
            {emoji:"🔢",name:"NINA",desc:"N. Identification Nationale",fields:["Numero NINA","Nom complet","Date delivrance","Validite"]},
            {emoji:"⚡",name:"SENELEC",desc:"Facture electricite",fields:["Reference client","N. compteur","Consommation kWh","Montant FCFA"]},
            {emoji:"💧",name:"SONES",desc:"Facture eau potable",fields:["Reference client","Consommation m3","Montant FCFA","Date echeance"]},
            {emoji:"📄",name:"Attestation",desc:"Attestations diverses",fields:["Signataire","Date emission","Lieu","Validite"]},
          ].map(d=>(
            <div key={d.name} className={styles.docCard}>
              <div className={styles.docEmoji}>{d.emoji}</div>
              <div className={styles.docInfo}>
                <h3>{d.name}</h3>
                <p>{d.desc}</p>
                <ul className={styles.docFields}>
                  {d.fields.map(f=>(
                    <li key={f}><MdCheckCircle size={13} />{f}</li>
                  ))}
                </ul>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className={styles.howItWorks}>
        <div className={styles.sectionHeader}>
          <span className={styles.sectionTag}>Comment ca marche</span>
          <h2>Verification en 3 etapes simples</h2>
        </div>
        <div className={styles.stepsGrid}>
          {[
            {num:"01",title:"Uploadez votre document",desc:"Glissez-deposez ou selectionnez votre fichier. JPG, PNG, PDF acceptes jusqu a 10 Mo."},
            {num:"02",title:"L IA analyse",desc:"Notre pipeline IA classe le document, extrait les donnees et verifie la coherence en temps reel."},
            {num:"03",title:"Recevez le resultat",desc:"Score de confiance, donnees extraites, anomalies detectees et rapport SHA-256 en quelques secondes."},
          ].map(s=>(
            <div key={s.num} className={styles.step}>
              <div className={styles.stepNum}>{s.num}</div>
              <h3>{s.title}</h3>
              <p>{s.desc}</p>
            </div>
          ))}
        </div>
      </section>

      <section className={styles.cta}>
        <div className={styles.ctaCard}>
          <h2>Pret a commencer ?</h2>
          <p>Rejoignez les organisations qui font confiance a SenVerify pour securiser leurs processus documentaires.</p>
          <div className={styles.ctaActions}>
            <Link to="/register" className={styles.heroCta}>Creer un compte gratuit <MdArrowForward size={18} /></Link>
            <Link to="/login" className={styles.heroSecondary}>Se connecter</Link>
          </div>
        </div>
      </section>

      <footer className={styles.footer}>
        <div className={styles.footerBrand}>
          <div className={styles.navLogo}><MdVerified size={18} /></div>
          <span>SenVerify</span>
        </div>
        <p>Plateforme de verification automatique des documents administratifs senegalais</p>
        <p className={styles.footerCopy}>2025 SenVerify. Tous droits reserves.</p>
      </footer>

    </div>
  )
}