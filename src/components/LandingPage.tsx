import { useEffect, useRef, useState } from 'react';
import { ArrowRight, Bot, Boxes, Check, ClipboardList, CreditCard, MessageCircle, MessageSquareText, PackageCheck, RefreshCw, ShieldCheck, Sparkles } from 'lucide-react';
import { ProcessLottie } from './ProcessLottie';
import './LandingPage.css';

const asset = (name: string) => import.meta.env.BASE_URL + name;

const features = [
  { icon: MessageSquareText, title: 'Répondez à vos clients', description: 'Retrouvez les messages privés Facebook et Instagram dans une boîte de réception et laissez votre assistant IA répondre aux demandes.', tone: 'mint' },
  { icon: MessageCircle, title: 'Transformez les commentaires', description: 'Suivez les commentaires de vos publications et les réponses automatiques de votre assistant.', tone: 'blue' },
  { icon: Sparkles, title: 'Importez vos publications', description: 'AutoWorker analyse les publications Meta et détecte les produits, les prix et les descriptions.', tone: 'lilac' },
  { icon: Boxes, title: 'Maîtrisez votre stock', description: 'Organisez votre catalogue, actualisez vos références et suivez les produits disponibles.', tone: 'sand' },
  { icon: ClipboardList, title: 'Gérez vos commandes', description: 'Centralisez les commandes, les adresses de livraison et le suivi des statuts dans votre espace boutique.', tone: 'blue' },
  { icon: CreditCard, title: 'Suivez vos paiements', description: 'Configurez les moyens de paiement de votre boutique et suivez les confirmations selon votre prestataire.', tone: 'mint' },
] as const;

const steps = [
  { number: '01', title: 'Créez votre boutique', description: 'Inscrivez-vous et configurez votre espace AutoWorker.' },
  { number: '02', title: 'Connectez vos comptes Meta', description: 'Associez votre Page Facebook ou votre compte Instagram professionnel.' },
  { number: '03', title: 'Laissez votre assistant travailler', description: 'Retrouvez les échanges, les produits détectés et les commandes dans le tableau de bord.' },
];

const questions = [
  { question: 'À qui s’adresse AutoWorker ?', answer: 'Aux commerçants qui vendent via Facebook ou Instagram et souhaitent centraliser leurs échanges, leur catalogue et leurs commandes.' },
  { question: 'Puis-je conserver la main sur mes conversations ?', answer: 'Oui. Vous pouvez suivre les conversations et transférer leur traitement à un conseiller depuis votre espace boutique.' },
  { question: 'Comment les paiements sont-ils confirmés ?', answer: 'La confirmation automatique dépend de la connexion à un prestataire compatible et de la vérification réelle de la transaction. Une capture seule ne prouve pas un paiement.' },
  { question: 'Comment consulter les offres d’abonnement ?', answer: 'Créez votre compte ou connectez-vous, puis ouvrez la rubrique Abonnement pour consulter les offres disponibles pour votre boutique.' },
];

function Wordmark() {
  return (
    <span className="awlp-wordmark">
      <img src={asset('file_00000000c8f08211a259ee75b05a806e.png')} alt="AutoWorker" width={1254} height={1254} />
    </span>
  );
}

function PhoneDemo() {
  return (
    <div className="awlp-phone" aria-hidden="true">
      <div className="awlp-phone-screen">
        <div className="awlp-phone-status"><span>9:41</span><span>● ● ▰</span></div>
        <div className="awlp-phone-brand"><span className="awlp-phone-mark">AW</span><strong>AutoWorker</strong><span className="awlp-phone-live" /></div>
        <div className="awlp-phone-greeting"><small>ESPACE BOUTIQUE</small><h3>Bonjour !</h3><p>Voici l’activité de votre boutique.</p></div>
        <div className="awlp-phone-metrics">
          <div><ClipboardList size={15} /><small>Commandes</small><strong>12</strong></div>
          <div><MessageCircle size={15} /><small>Messages</small><strong>24</strong></div>
        </div>
        <div className="awlp-phone-section"><strong>Conversation</strong><span>Assistant IA</span></div>
        <div className="awlp-phone-chat">
          <div className="awlp-chat-contact"><img src={asset('facebook-icon.svg')} alt="" /><span>Client Messenger</span></div>
          <div className="awlp-chat-client">Bonjour, ce produit est disponible ?</div>
          <div className="awlp-chat-assistant">Bonjour ! Oui, il est en stock. Je peux vous aider à commander.</div>
          <div className="awlp-chat-client">Super, je souhaite commander.</div>
          <div className="awlp-phone-order"><span><PackageCheck size={17} /></span><div><strong>Nouvelle commande</strong><small>À traiter</small></div><Check size={14} /></div>
        </div>
        <div className="awlp-phone-tabs"><ClipboardList size={19} /><Boxes size={19} /><MessageCircle size={19} /><Sparkles size={19} /></div>
      </div>
    </div>
  );
}

export function LandingPage() {
  const rootRef = useRef<HTMLDivElement>(null);
  const [logosPaused, setLogosPaused] = useState(false);

  useEffect(() => {
    const root = rootRef.current;
    if (!root || typeof IntersectionObserver === 'undefined' || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const elements = Array.from(root.querySelectorAll<HTMLElement>('[data-awlp-reveal]'));
    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          entry.target.classList.add('awlp-revealed');
          observer.unobserve(entry.target);
        }
      }
    }, { threshold: 0.12 });
    for (const element of elements) {
      element.classList.add('awlp-reveal-ready');
      observer.observe(element);
    }
    return () => {
      observer.disconnect();
      for (const element of elements) element.classList.remove('awlp-reveal-ready', 'awlp-revealed');
    };
  }, []);

  // Scroll-linked layers use the independent translate property, so existing
  // entrance, hover and Lottie transforms remain untouched.
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const mobile = window.matchMedia('(max-width: 850px)');
    const parallaxGroups = [
      { anchor: '.awlp-hero', layers: [{ selector: '.awlp-hero-glow', distance: 55 }] },
      { anchor: '.awlp-stage', layers: [
        { selector: '.awlp-stage-orbit', distance: 48 },
        { selector: '.awlp-float-left', distance: -22 },
        { selector: '.awlp-phone-wrap', distance: 30 },
        { selector: '.awlp-float-right', distance: -30 },
      ] },
      { anchor: '.awlp-features', layers: [{ selector: '.awlp-feature-icon', distance: 10 }] },
      { anchor: '.awlp-process', layers: [{ selector: '.awlp-process-lottie', distance: 16 }] },
    ].flatMap(({ anchor, layers }) => {
      const section = root.querySelector<HTMLElement>(anchor);
      if (!section) return [];
      return [{
        section,
        layers: layers.flatMap(({ selector, distance }) =>
          Array.from(section.querySelectorAll<HTMLElement>(selector), element => ({ element, distance })),
        ),
      }];
    });
    let frame: number | null = null;

    const reset = () => {
      for (const group of parallaxGroups) {
        for (const { element } of group.layers) element.style.removeProperty('translate');
      }
    };

    const update = () => {
      frame = null;
      if (motion.matches) { reset(); return; }
      const viewport = window.innerHeight;
      if (!viewport) return;
      const strength = mobile.matches ? 0.25 : 1;
      // Read unshifted section geometry before writing any visual offsets.
      const positions = parallaxGroups.map(({ section, layers }) => {
        const rect = section.getBoundingClientRect();
        const progress = Math.max(-1, Math.min(1, (viewport / 2 - rect.top - rect.height / 2) / (viewport / 2 + rect.height / 2)));
        return { layers, progress };
      });
      for (const { layers, progress } of positions) {
        for (const { element, distance } of layers) {
          element.style.translate = '0 ' + (progress * distance * strength).toFixed(2) + 'px';
        }
      }
    };

    const schedule = () => {
      if (frame === null) frame = window.requestAnimationFrame(update);
    };
    const onMotionChange = () => {
      if (motion.matches) {
        if (frame !== null) window.cancelAnimationFrame(frame);
        frame = null;
        reset();
      } else schedule();
    };

    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule, { passive: true });
    motion.addEventListener('change', onMotionChange);
    schedule();

    return () => {
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
      motion.removeEventListener('change', onMotionChange);
      if (frame !== null) window.cancelAnimationFrame(frame);
      reset();
    };
  }, []);

  return (
    <div className="awlp" ref={rootRef}>
      <a href="#accueil" className="awlp-skip">Aller au contenu</a>
      <header className="awlp-header">
        <nav className="awlp-nav" aria-label="Navigation principale">
          <a href="/" className="awlp-brand" aria-label="AutoWorker, accueil"><Wordmark /></a>
          <div className="awlp-nav-links">
            <a href="#fonctionnalites">Fonctionnalités</a>
            <a href="#comment-ca-marche">Comment ça marche</a>
            <a href="#faq">FAQ</a>
          </div>
          <div className="awlp-nav-actions"><a href="/login" className="awlp-login-link">Connexion</a><a href="/register" className="awlp-button awlp-button-dark awlp-nav-cta">Commencer <ArrowRight size={15} aria-hidden="true" /></a></div>
        </nav>
      </header>

      <main id="accueil">
        <section className="awlp-hero" aria-labelledby="awlp-title">
          <div className="awlp-hero-glow" aria-hidden="true" />
          <div className="awlp-hero-copy">
            <p className="awlp-eyebrow awlp-enter awlp-enter-1"><span><Sparkles size={13} aria-hidden="true" /> IA</span> Votre assistant e-commerce intelligent</p>
            <h1 id="awlp-title" aria-label="Vendez plus simplement. Automatisez votre boutique.">
              <span className="awlp-title-line" aria-hidden="true">
                {['Vendez', 'plus', 'simplement.'].map((word, index) => (
                  <span key={word} className={`awlp-title-word awlp-title-word-${index + 1}`}>{word}{' '}</span>
                ))}
              </span>
              <br className="awlp-desktop-break" />
              {' '}
              <span className="awlp-title-line awlp-title-accent" aria-hidden="true">
                {['Automatisez', 'votre', 'boutique.'].map((word, index) => (
                  <span key={word} className={`awlp-title-word awlp-title-word-${index + 4}`}>{word}{' '}</span>
                ))}
              </span>
            </h1>
            <p className="awlp-intro awlp-enter awlp-enter-3">AutoWorker réunit Facebook, Instagram, votre catalogue et vos commandes dans un seul espace. Votre assistant IA s’occupe des échanges pour vous aider à vous concentrer sur votre activité.</p>
            <div className="awlp-actions awlp-enter awlp-enter-4">
              <a className="awlp-button awlp-button-dark" href="/register">Créer ma boutique <span className="awlp-arrow"><ArrowRight size={16} aria-hidden="true" /></span></a>
              <a className="awlp-button awlp-button-outline" href="#fonctionnalites">Découvrir les fonctionnalités</a>
            </div>
          </div>
          <div className="awlp-stage awlp-enter awlp-enter-5">
            <div className="awlp-stage-orbit" aria-hidden="true" />
            <div className="awlp-float awlp-float-left">
              <span className="awlp-float-icon awlp-float-icon-green"><Bot size={21} aria-hidden="true" /></span>
              <h2>Un assistant qui vous accompagne</h2>
              <p>Des réponses automatiques aux messages et aux commentaires de vos clients.</p>
              <div className="awlp-float-integrations">
                <img src={asset('facebook-icon.svg')} alt="Facebook" />
                <img src={asset('instagram-icon.svg')} alt="Instagram" />
                <span>Une seule interface</span>
              </div>
            </div>
            <div className="awlp-phone-wrap"><PhoneDemo /></div>
            <div className="awlp-float awlp-float-right awlp-order-feature">
              <div className="awlp-order-art">
                <div className="awlp-order-art-backdrop" aria-hidden="true">
                  <div className="awlp-order-art-glow" />
                  <svg className="awlp-order-art-package" viewBox="0 0 160 160" fill="none" aria-hidden="true">
                    <defs>
                      <linearGradient id="awlp-box-front" x1="30" y1="48" x2="82" y2="136" gradientUnits="userSpaceOnUse">
                        <stop stopColor="#d6fc64" /><stop offset="1" stopColor="#8cbb09" />
                      </linearGradient>
                      <linearGradient id="awlp-box-side" x1="80" y1="82" x2="132" y2="116" gradientUnits="userSpaceOnUse">
                        <stop stopColor="#8ebc17" /><stop offset="1" stopColor="#527509" />
                      </linearGradient>
                    </defs>
                    <ellipse cx="80" cy="139" rx="55" ry="10" fill="#080b06" opacity=".65" />
                    <path d="M22 54 80 24 138 54 80 85Z" fill="#e4ff9c" stroke="#1f2c13" strokeWidth="2.2" strokeLinejoin="round" />
                    <path d="M22 54 80 85 80 142 22 111Z" fill="url(#awlp-box-front)" stroke="#1f2c13" strokeWidth="2.2" strokeLinejoin="round" />
                    <path d="M80 85 138 54 138 111 80 142Z" fill="url(#awlp-box-side)" stroke="#1f2c13" strokeWidth="2.2" strokeLinejoin="round" />
                    <path d="M45 42 103 72 117 65 59 35Z" fill="#fafee8" opacity=".92" />
                    <path d="M103 72 117 65 117 88 103 96Z" fill="#d4e4ab" />
                    <rect x="33" y="87" width="29" height="17" rx="3" transform="rotate(28 33 87)" fill="#f5f9e9" />
                    <path d="m37 94 13 7m-13-1 9 5" stroke="#516534" strokeWidth="1.6" strokeLinecap="round" />
                  </svg>
                  <span className="awlp-order-art-sparkle"><Sparkles size={20} /></span>
                </div>
                <div className="awlp-order-art-message" aria-hidden="true">
                  <span className="awlp-order-art-icon"><img src={asset('messenger.svg')} alt="" width={20} height={20} /></span>
                  <div><small>MESSENGER</small><strong>Message reçu</strong></div>
                </div>
                <div className="awlp-order-art-payment" aria-hidden="true"><CreditCard size={15} /> Paiements</div>
                <div className="awlp-order-art-confirm">
                  <span><Check size={16} aria-hidden="true" /></span>
                  <div><small>COMMANDES</small><strong>Commande enregistrée</strong></div>
                </div>
              </div>
              <h2>De la conversation à la commande</h2>
              <p>Gardez le suivi des produits, des commandes et des paiements de votre boutique.</p>
            </div>
          </div>
          <p className="awlp-demo-caption">Aperçu illustratif de l’espace boutique</p>
          <div className="awlp-integrations" role="group" aria-label="Intégrations : Meta, Facebook et Instagram">
            <p>Connectez les canaux où vos clients vous retrouvent</p>
            <div className="awlp-logo-marquee">
              <div className={`awlp-logo-track${logosPaused ? ' awlp-logo-paused' : ''}`} aria-hidden="true">
                {[0, 1].map((group) => (
                  <div key={group} className="awlp-logo-group">
                    {[0, 1, 2].map((copy) => (
                      <div key={copy} className="awlp-logo-set">
                        <span className="awlp-meta"><img src={asset('meta.svg')} alt="" /> <strong>Meta</strong></span>
                        <img className="awlp-social-wordmark" src={asset('facebook-wordmark.svg')} alt="" />
                        <img className="awlp-social-wordmark" src={asset('instagram-wordmark.svg')} alt="" />
                      </div>
                    ))}
                  </div>
                ))}
              </div>
            </div>
            <button type="button" className="awlp-logo-pause" onClick={() => setLogosPaused((paused) => !paused)}>
              {logosPaused ? '▶ Reprendre' : 'Ⅱ Pause'}
            </button>
          </div>
        </section>

        <section id="fonctionnalites" className="awlp-section awlp-features">
          <div className="awlp-section-heading" data-awlp-reveal>
            <p className="awlp-kicker"><Sparkles size={14} aria-hidden="true" /> Tout au même endroit</p>
            <h2>Votre commerce mérite<br className="awlp-desktop-break" /> un espace qui lui simplifie la vie.</h2>
            <p>De la première question du client à la préparation de sa commande, gardez le contrôle de votre activité.</p>
          </div>
          <div className="awlp-feature-grid">
            {features.map(({ icon: Icon, title, description, tone }) => (
              <article key={title} className="awlp-feature" data-awlp-reveal>
                <span className={'awlp-feature-icon awlp-tone-' + tone}><Icon size={25} aria-hidden="true" /></span>
                <h3>{title}</h3><p>{description}</p>
              </article>
            ))}
          </div>
        </section>

        <section id="comment-ca-marche" className="awlp-section awlp-process">
          <div className="awlp-section-heading" data-awlp-reveal>
            <p className="awlp-kicker"><RefreshCw size={14} aria-hidden="true" /> Mise en route</p>
            <h2>Trois étapes pour démarrer.</h2>
            <p>Créez votre espace, connectez vos réseaux et organisez votre activité.</p>
          </div>
          <ProcessLottie />
          <div className="awlp-step-grid">
            {steps.map(({ number, title, description }) => (
              <article className="awlp-step" key={number} data-awlp-reveal>
                <span>{number}</span><h3>{title}</h3><p>{description}</p>
              </article>
            ))}
          </div>
          <div className="awlp-process-action" data-awlp-reveal><a href="/register" className="awlp-button awlp-button-dark">Commencer maintenant <ArrowRight size={17} aria-hidden="true" /></a></div>
        </section>

        <section id="faq" className="awlp-section awlp-faq">
          <div className="awlp-section-heading awlp-faq-heading" data-awlp-reveal>
            <p className="awlp-kicker"><MessageCircle size={14} aria-hidden="true" /> Questions fréquentes</p>
            <h2>Tout savoir<br /> sur AutoWorker.</h2>
            <p>Les réponses aux questions essentielles avant de créer votre boutique.</p>
          </div>
          <div className="awlp-faq-list" data-awlp-reveal>
            {questions.map(({ question, answer }) => (
              <details key={question}><summary>{question}<span aria-hidden="true">+</span></summary><p>{answer}</p></details>
            ))}
          </div>
        </section>

        <section className="awlp-final" data-awlp-reveal>
          <p className="awlp-kicker"><ShieldCheck size={16} aria-hidden="true" /> Votre espace boutique</p>
          <h2>Prêt à faire évoluer votre commerce ?</h2>
          <p>Retrouvez vos clients, vos produits et vos commandes dans AutoWorker.</p>
          <a href="/register" className="awlp-button awlp-button-lime">Créer mon compte <ArrowRight size={18} aria-hidden="true" /></a>
          <a href="/login" className="awlp-final-login">J’ai déjà un compte</a>
        </section>
      </main>

      <footer className="awlp-footer">
        <a href="/" aria-label="AutoWorker, accueil"><Wordmark /></a>
        <span>© {new Date().getFullYear()} AutoWorker</span>
        <div><a href="#fonctionnalites">Fonctionnalités</a><a href="/login">Connexion</a><a href="/register">Inscription</a></div>
      </footer>
    </div>
  );
}
