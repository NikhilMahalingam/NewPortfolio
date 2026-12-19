import { lazy, Suspense, useEffect, useState } from "react";
import { motion, useScroll, useSpring } from "framer-motion";
import "./thermal-portfolio.css";

const contact = {
  name: "Nikhil Mahalingam",
  email: "mahalingamnikhil@gmail.com",
  github: "https://github.com/NikhilMahalingam",
  linkedin: "https://www.linkedin.com/in/nikhil-mahalingam/",
};

const education = [
  {
    school: "Columbia University",
    logo: "/logos/columbia.png",
    degree: "M.S. Computer Engineering",
    meta: "Graduate Student",
    location: "New York, NY",
    timeframe: "Starting Fall 2026",
    details: "Graduate study focused on computer engineering, systems, and applied machine learning.",
  },
  {
    school: "Rutgers University — New Brunswick",
    logo: "/logos/rutgers.png",
    degree: "B.S. Electrical/Computer Engineering",
    meta: "Minor: Mathematics",
    location: "New Brunswick, NJ",
    timeframe: "Sep 2022 — May 2026",
    details: "4.00 ECE GPA",
  },
];

const experiences = [
  {
    year: "2025",
    organization: "Washington State University — Vancouver REU",
    logo: "/logos/wsu.png",
    role: "Undergraduate Researcher",
    detail: "Physics-informed neural networks for Navier–Stokes flow in deterministic lateral displacement microfluidic chips.",
    tags: ["PINNs", "PyTorch", "Scientific ML"],
  },
  {
    year: "2024–25",
    organization: "University of Delaware",
    logo: "/logos/uDel.png",
    role: "AI / Hardware Security Research Assistant",
    detail: "LLM- and agent-based workflows for hardware Trojan insertion, detection, and benchmarking.",
    tags: ["AI Agents", "Python", "Hardware Security"],
  },
  {
    year: "2024",
    organization: "Major League Baseball",
    logo: "/logos/mlb.jpg",
    role: "Software Engineer Intern",
    detail: "React and Redux product work across MLB.com experiences, accessibility improvements, routing, and CI/CD.",
    tags: ["React", "Redux", "GitHub Actions"],
  },
  {
    year: "2023–24",
    organization: "Rutgers Aresty Research Program",
    logo: "/logos/rutgers.png",
    role: "ML / AI Research Assistant",
    detail: "Multitask computer vision for NJ Transit safety, plus large-scale MySQL and InfluxDB backend work.",
    tags: ["Computer Vision", "DeepLabV3", "Databases"],
  },
  {
    year: "2023",
    organization: "Major League Baseball",
    logo: "/logos/mlb.jpg",
    role: "Software Engineer Intern",
    detail: "Built Creator Studio, centralizing more than 100,000 automated visualizations for internal teams.",
    tags: ["Remix", "PostgreSQL", "GCP"],
  },
];

const Blog = lazy(() => import("./Blog"));

const projects = [
  {
    number: "01",
    title: "PINN Microfluidics",
    label: "RESEARCH",
    description: "A differentiable surrogate for fluid flow around DLD post arrays, trained through physical residuals rather than labeled CFD data.",
    tech: "PyTorch · Navier–Stokes · Scientific Computing",
  },
  {
    number: "02",
    title: "Fencing Match Engine",
    label: "ALGORITHMS",
    description: "A tournament pairing and optimization system built around graph algorithms, shortest paths, and constrained matching.",
    tech: "Python · Graphs · Optimization",
  },
  {
    number: "03",
    title: "Rail Safety Vision",
    label: "COMPUTER VISION",
    description: "A multitask perception pipeline for segmentation, object detection, and risk classification on railway imagery.",
    tech: "PyTorch · DeepLabV3 · MySQL",
  },
];

const skills = {
  Languages: ["Python", "Java", "JavaScript", "TypeScript", "SQL", "Verilog", "MATLAB"],
  Systems: ["React", "Node.js", "Express", "PostgreSQL", "Docker", "GCP", "AWS"],
  Intelligence: ["PyTorch", "TensorFlow", "Computer Vision", "PINNs", "AI Agents"],
};

const lifeMoments = [
  {
    id: "01",
    src: "/life/graduation-climb.jpeg",
    alt: "Climbing indoors while wearing graduation regalia",
    title: "Graduation, but make it climbing",
    category: "CLIMBING",
    caption: "One chapter closed. Another route opened.",
    position: "center 42%",
  },
  {
    id: "02",
    src: "/life/pottery.jpeg",
    alt: "Friends taking a cooking class together in Italy",
    title: "Cooking in Italy",
    category: "ITALY",
    caption: "Gnocchi, ravioli, and tiramisu made from scratch with friends.",
    position: "center 48%",
  },
  {
    id: "03",
    src: "/life/night-climbing.jpeg",
    alt: "Bouldering outdoors between rocks at night",
    title: "After dark",
    category: "BOULDERING",
    caption: "The best problems rarely have obvious solutions.",
    position: "center 43%",
  },
  {
    id: "04",
    src: "/life/fencing.jpeg",
    alt: "Competing in an épée fencing bout",
    title: "Fast-paced chess",
    category: "FENCING",
    caption: "Competition, discipline, and split-second decisions.",
    position: "center 54%",
  },
  {
    id: "05",
    src: "/life/graduate-cat.jpeg",
    alt: "A cat wearing a graduation cap and gown",
    title: "The real graduate",
    category: "HOME",
    caption: "A highly qualified supervisor with questionable attendance.",
    position: "center 38%",
  },
  {
    id: "06",
    src: "/life/climbing-trip.jpeg",
    alt: "Friends hiking through the woods carrying climbing pads",
    title: "The approach",
    category: "OUTDOORS",
    caption: "Good people, heavy crash pads, and somewhere worth going.",
    position: "center 50%",
  },
];

function setHeatPosition(event) {
  const rect = event.currentTarget.getBoundingClientRect();
  event.currentTarget.style.setProperty("--heat-x", `${event.clientX - rect.left}px`);
  event.currentTarget.style.setProperty("--heat-y", `${event.clientY - rect.top}px`);
}


function WordReveal({ text }) {
  return text.split(" ").map((word, index) => (
    <span className="word-mask" key={`${word}-${index}`}>
      <motion.span
        className="word-reveal"
        initial={{ y: "115%" }}
        animate={{ y: 0 }}
        transition={{ duration: 0.72, delay: 0.12 + index * 0.055, ease: [0.22, 1, 0.36, 1] }}
      >
        {word}
      </motion.span>
    </span>
  ));
}

function ThermalText({ children }) {
  return <span>{children}</span>;
}

function ThermalLogo({ src, alt, className = "" }) {
  return (
    <div className={`thermal-logo ${className}`}>
      <img src={src} alt={alt} />
    </div>
  );
}

function Scribble({ className = "" }) {
  return (
    <svg className={`scribble ${className}`} viewBox="0 0 240 70" aria-hidden="true">
      <path d="M5 43c28-33 49 25 72-11 20-30 42 24 65-9 24-34 45 22 92-13" />
      <path d="M8 51c28-32 54 20 78-12 22-29 44 21 68-7 24-28 49 18 79-5" />
    </svg>
  );
}

function AppNav() {
  return (
    <nav className="topbar" aria-label="Primary navigation">
      <a className="signature" href="#top" aria-label="Home"><ThermalText>NM.</ThermalText></a>
      <div className="nav-links">
        <a href="#life"><ThermalText>Life</ThermalText></a>
        <a href="#experience"><ThermalText>Experience</ThermalText></a>
        <a href="#education"><ThermalText>Education</ThermalText></a>
        <a href="#research">Research / Projects</a>
        <a href="#blog">Blog</a>
        <a href="#about"><ThermalText>About</ThermalText></a>
      </div>
      <a className="contact-chip" href={`mailto:${contact.email}`}><ThermalText>Contact ↗</ThermalText></a>
    </nav>
  );
}

function Hero() {
  return (
    <header className="hero">
      <div className="hero-copy">
        <motion.p className="eyebrow" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
          <ThermalText>ENGINEER · RESEARCHER · CLIMBER · FENCER · ALWAYS LEARNING</ThermalText>
        </motion.p>
        <h1 className="hero-title" aria-label="Hey! I'm Nikhil Mahalingam.">
          <WordReveal text="Hey! I'm" />{` `}
          <em><WordReveal text="Nikhil Mahalingam." /></em>{` `}
        </h1>
        <motion.p className="hero-intro" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.18 }}>
          Software, research, and a little bit of adventure.
        </motion.p>
        <motion.div className="hero-actions" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.25 }}>
          <a className="thermal-button" href="#life"><span>See a slice of my life</span></a>
          {/* <a className="text-link" href="/resume.pdf" target="_blank" rel="noreferrer"><ThermalText>Resume ↗</ThermalText></a> */}
        </motion.div>
      </div>

      <motion.div className="portrait-stage" initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.8 }}>
        <div className="portrait-frame thermal-reveal" onPointerMove={setHeatPosition}>
          <img src="/portrait-sketch.webp" fetchPriority="high" alt="Hand-drawn portrait of Nikhil Mahalingam" />
          <span className="portrait-thermal" aria-hidden="true" />
          <span className="portrait-thermal-contours" aria-hidden="true" />
          <span className="portrait-thermal-noise" aria-hidden="true" />
          <span className="portrait-thermal-rim" aria-hidden="true" />
        </div>
        <div className="portrait-note note-one">hover to reveal heat</div>
        <div className="portrait-note note-two">NYC · 2026</div>
        <Scribble className="portrait-scribble" />
        <motion.div className="scroll-cue" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1.25 }}>
          <span>SCROLL</span><i />
        </motion.div>
      </motion.div>
    </header>
  );
}

function RecordRow({ item }) {
  return (
    <details className="record">
      <summary>
        <ThermalLogo src={item.logo} alt="" />
        <span><strong>{item.organization || item.school}</strong>{item.role || item.degree}</span>
        <time>{item.year || item.timeframe}</time>
      </summary>
      <p>{item.detail || item.details}</p>
      <small>{item.tags?.join(" · ") || item.meta + " · " + item.location}</small>
    </details>
  );
}

function Life() {
  const [start, setStart] = useState(0);
  const move = step => setStart(i => (i + step + lifeMoments.length) % lifeMoments.length);
  return <section id="life">
    <div className="gallery-head">
      <h2>A slice of <em>my life.</em></h2>
      <button aria-label="Previous photo" onClick={() => move(-1)}>←</button>
      <button aria-label="Next photo" onClick={() => move(1)}>→</button>
    </div>
    <div className="strip" aria-live="polite">
      {[0,1,2].map(offset => {
        const m = lifeMoments[(start + offset) % lifeMoments.length];
        return <figure key={m.id}>
          <img loading="lazy" src={m.src} alt={m.alt} style={{objectPosition:m.position}} />
          <figcaption><b>{m.id} / {m.category}</b>{m.caption}</figcaption>
        </figure>;
      })}
    </div>
  </section>;
}

function Research() {
  return <section className="reading">
    <span className="kicker">Selected work / 01–03</span>
    <h1>Research <em>& projects.</em></h1>
    {projects.map(project => <article key={project.number}>
      <span className="kicker">{project.number} / {project.label}</span>
      <h2>{project.title}</h2>
      <p>{project.description}</p>
      <small>{project.tech}</small>
    </article>)}
  </section>;
}

export default function Portfolio() {
  const [route, setRoute] = useState(location.hash);
  useEffect(() => {
    const change = () => setRoute(location.hash);
    window.addEventListener("hashchange", change);
    return () => window.removeEventListener("hashchange", change);
  }, []);
  useEffect(() => {
    const section = document.getElementById(route.slice(1));
    if (section) section.scrollIntoView();
    else window.scrollTo({top:0, behavior:"instant"});
  }, [route]);
  const { scrollYProgress } = useScroll();
  const progress = useSpring(scrollYProgress, { stiffness: 130, damping: 24, mass: 0.22 });

  return (
    <div id="top" className="portfolio-shell">

      <motion.div className="scroll-progress" style={{ scaleX: progress }} aria-hidden="true" />
      <div className="paper-grain" aria-hidden="true" />
      <AppNav />
      <main>
        {route === "#research" ? <Research /> : route.split("/")[0] === "#blog" ?
          <Suspense fallback={<p className="reading">Loading…</p>}><Blog route={route} /></Suspense> :
          <>
            <Hero />
            <div className="spread">
              <section id="experience">
                <span className="kicker">01 / Field notes</span>
                <h2>Experience</h2>
                {experiences.map(item => <RecordRow key={item.organization + item.year} item={item} />)}
              </section>
              <div>
                <section id="education">
                  <span className="kicker">02 / Studies</span>
                  <h2>Education</h2>
                  {education.map(item => <RecordRow key={item.school} item={item} />)}
                </section>
                <Life />
              </div>
            </div>
            <section id="about" className="spread">
              <div>
                <span className="kicker">03 / About</span>
                <h2>Precise by training.<br /><em>Playful by default.</em></h2>
                <p>I’m an engineer and researcher interested in machine learning, systems, algorithms, and mathematical structure. Outside the terminal, you can usually find me fencing, climbing, folding origami, or finding another problem to overthink.</p>
              </div>
              <div>{Object.entries(skills).map(([name, list]) =>
                <p key={name}><strong>{name}</strong>{list.join(" · ")}</p>)}</div>
            </section>
          </>}
        <section className="contact-section">
          <span className="kicker"><ThermalText>LET’S BUILD SOMETHING</ThermalText></span>
          <h2>Have a difficult problem<br />worth obsessing over?</h2>
          <a href={`mailto:${contact.email}`}><ThermalText>{contact.email}</ThermalText></a>
          <div className="contact-links">
            <a href={contact.github}><ThermalText>GitHub ↗</ThermalText></a>
            <a href={contact.linkedin}><ThermalText>LinkedIn ↗</ThermalText></a>
          </div>
        </section>
      </main>
      <footer className="site-footer"><span>© {new Date().getFullYear()} Nikhil Mahalingam</span><span>Drawn in ink · revealed in heat</span></footer>
    </div>
  );
}
