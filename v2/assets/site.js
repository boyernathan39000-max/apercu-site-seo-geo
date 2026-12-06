// Animations reprises de la page d'origine : mots qui apparaissent un par un, apparitions,
// maquettes qui s'inclinent au défilement, horloges, menu téléphone.

// Mots : chaque mot apparaît 75 ms après le précédent, 300 ms après l'entrée à l'écran.
// Les mots gardent leurs balises (mot clé en orange, partie légère) et leurs espaces d'origine.
document.querySelectorAll('[data-mots]').forEach(bloc => {
  if (bloc.parentElement.closest('[data-mots]')) return;
  let i = 0;
  const textes = [], w = document.createTreeWalker(bloc, NodeFilter.SHOW_TEXT);
  while (w.nextNode()) textes.push(w.currentNode);
  textes.forEach(t => {
    const morceaux = t.nodeValue.split(/(\s+)/), f = document.createDocumentFragment();
    morceaux.forEach(m => {
      if (!m) return;
      if (/^\s+$/.test(m)) { f.append(' '); return; }
      const s = document.createElement('span');
      s.className = 'mot'; s.style.transitionDelay = `${300 + i++ * 75}ms`; s.textContent = m;
      f.append(s);
    });
    t.replaceWith(f);
  });
});
document.querySelectorAll('[data-mots] [data-mots]').forEach(el => el.removeAttribute('data-mots'));

// Suites de sections : des sections collées de même fond (foncé ou clair) ne font qu'un seul fond.
// Le dégradé des foncés est calculé sur toute la suite et une seule paire de bandes la traverse
// de haut en bas, jusqu'au premier fond d'une autre couleur (la section d'appel est claire : la paire passe
// derrière la case d'appel, qui n'a jamais de bandes à elle).
const SOMBRE = '.fonce, .realisations, .sombre-projets, .equipe-sombre, .heros-fonce, .haut-fonce';
const suites = () => {
  const runs = []; let cur = null;
  for (const b of document.querySelectorAll('main > *')) {
    if (!b.offsetHeight) continue;
    const s = b.matches(SOMBRE);
    if (cur && cur.s === s) cur.m.push(b); else runs.push(cur = { s, m: [b] });
  }
  // une seule paire par écran : la paire d'une suite trop proche de la précédente est masquée (la première est gardée)
  let dernierBas = -Infinity;
  runs.forEach((r, n) => {
    const haut = r.m[0].getBoundingClientRect().top, bas = r.m[r.m.length - 1].getBoundingClientRect().bottom, h = bas - haut;
    const modele = r.m.map(m => m.querySelector(':scope > div.bandes, :scope > .heros > div.bandes')).find(Boolean);
    const garde = !!modele && haut - dernierBas >= innerHeight * .9;
    if (garde) dernierBas = bas;
    r.m.forEach(m => {
      const y = m.getBoundingClientRect().top - haut;
      m.style.setProperty('--suite-y', y + 'px'); m.style.setProperty('--suite-bas', bas - m.getBoundingClientRect().bottom + 'px');
      m.querySelectorAll(':scope > div.bandes, :scope > .heros > div.bandes').forEach(x => { if (x !== modele && !x.dataset.suite) x.remove(); });
      if (!modele) return;
      let bd = m.querySelector(':scope > div.bandes[data-suite]');
      if (!bd) { bd = modele.cloneNode(true); bd.dataset.suite = n; m.prepend(bd); }
      Object.assign(bd.style, { top: -y + 'px', height: h + 'px', bottom: 'auto', visibility: '' });
      bd.hidden = !garde;
    });
    if (modele && !modele.dataset.suite) modele.remove();
  });
  // Bandes posées dans un cadre plus petit (carte) : masquées si elles ne tiennent pas entières.
  document.querySelectorAll('div.bandes:not([data-suite])').forEach(b => {
    const p = b.parentElement, i = b.querySelector('i'); if (!i) return;
    b.style.visibility = '';
    const L = i.offsetWidth, h = p.clientHeight, w = p.clientWidth, marge = (b.classList.contains('gauche') ? .06 : .18) * w;
    b.style.visibility = marge + 3.111 * L + .364 * h + 4 <= w ? '' : 'hidden';
  });
};
suites();
addEventListener('resize', suites);
addEventListener('load', suites);
if (window.ResizeObserver) { let t; const ro = new ResizeObserver(() => { clearTimeout(t); t = setTimeout(suites, 60); }); document.querySelectorAll('main > *').forEach(x => ro.observe(x)); }

const vu = new IntersectionObserver(entrees => entrees.forEach(e => {
  if (!e.isIntersecting) return;
  e.target.classList.add(e.target.hasAttribute('data-mots') ? 'mot-vu' : 'vu');
  vu.unobserve(e.target);
}), { threshold: .15 });
document.querySelectorAll('[data-mots], [data-apparait]').forEach(el => vu.observe(el));
// Le héros s'anime dès le chargement, sans attendre le défilement.
setTimeout(() => document.querySelectorAll('.heros [data-mots], .heros [data-apparait]').forEach(el => {
  el.classList.add(el.hasAttribute('data-mots') ? 'mot-vu' : 'vu'); vu.unobserve(el);
}), 60);

// Maquettes du héros : elles rétrécissent et pivotent légèrement quand on descend.
const groupe = document.querySelector('[data-incline]');
const incline = () => {
  if (!groupe) return;
  const p = Math.min(Math.max(scrollY / 1600, 0), 1);
  groupe.style.transform = `scale(${1-p*.05}) rotate(${-p*2}deg)`;
};
addEventListener('scroll', incline, { passive: true });
incline();

// Horloges du pied de page, à l'heure de chaque pays.
const horloges = document.querySelectorAll('[data-heure]');
const tic = () => horloges.forEach(h => {
  h.textContent = new Intl.DateTimeFormat('fr-FR', { hour: '2-digit', minute: '2-digit', timeZone: h.dataset.heure }).format(new Date());
});
tic();
setInterval(tic, 15000);

document.querySelectorAll('[data-annee]').forEach(el => el.textContent = new Date().getFullYear());

// Menu téléphone
const burger = document.querySelector('.burger');
const nav = document.querySelector('.menu nav');
burger?.addEventListener('click', () => burger.setAttribute('aria-expanded', nav.classList.toggle('ouvert')));
nav?.querySelectorAll('a').forEach(a => a.addEventListener('click', () => nav.classList.remove('ouvert')));

// Avant / après : la poignée suit le curseur ou le doigt.
document.querySelectorAll('.avant-apres').forEach(aa => {
  const curseur = aa.querySelector('input');
  curseur.addEventListener('input', () => aa.style.setProperty('--pos', curseur.value + '%'));
});

// Formulaire en trois étapes (démonstration : il n'envoie rien).
document.querySelectorAll('[data-etapes]').forEach(form => {
  const etapes = [...form.querySelectorAll('fieldset')];
  const suivant = form.querySelector('[data-suivant]');
  const compteur = form.querySelector('.etape-compteur span');
  let n = 0;
  suivant.addEventListener('click', () => {
    const champs = [...etapes[n].querySelectorAll('[required]')];
    const vide = champs.find(c => !c.checkValidity() || (c.type !== 'radio' && c.type !== 'checkbox' && !c.value.trim()));
    if (vide) { vide.focus(); return; }
    if (n === etapes.length - 1) {
      etapes[n].classList.remove('active'); suivant.hidden = true;
      // Filtre d'Offbound : chiffre d'affaires trop bas, refus d'investir ou refus de l'audit, pas d'appel.
      const r = Object.fromEntries(new FormData(form));
      const hors = r.ca === 'moins-1-5' || r.investir === 'non' || r.audit === 'non';
      form.querySelector('.mention-demo').hidden = true; form.querySelector(hors ? '.hors-cible' : '.merci').hidden = false;
      return;
    }
    etapes[n].classList.remove('active'); n++; etapes[n].classList.add('active');
    compteur.textContent = n + 1;
    if (n === etapes.length - 1) suivant.querySelector('.lettres').textContent = 'Envoyer';
  });
});

// Filtres des résultats : secteur, solution, recherche libre.
document.querySelectorAll('[data-filtres]').forEach(form => {
  const cartes = [...document.querySelectorAll('.projet[data-secteur]')];
  const aucun = document.querySelector('.aucun');
  const filtre = () => {
    const { secteur, solution, q } = Object.fromEntries(new FormData(form));
    let visibles = 0;
    cartes.forEach(c => {
      const ok = (!secteur || c.dataset.secteur === secteur) && (!solution || c.dataset.solution === solution) && (!q || c.textContent.toLowerCase().includes(q.toLowerCase()));
      c.hidden = !ok; if (ok) visibles++;
    });
    aucun.hidden = visibles > 0;
  };
  form.addEventListener('input', filtre);
  form.addEventListener('submit', e => e.preventDefault());
});

// Logos des IA à droite de « Google » : chacun glisse vers la gauche en s'effaçant, le suivant arrive.
document.querySelectorAll('[data-logos-ia]').forEach(bloc => {
  const logos = [...bloc.querySelectorAll('svg')];
  let n = 0;
  logos[0].classList.add('actif'); bloc.classList.add('anime');
  setInterval(() => {
    const sortant = logos[n]; n = (n + 1) % logos.length;
    sortant.classList.replace('actif', 'sort');
    logos[n].classList.remove('sort'); logos[n].classList.add('actif');
    setTimeout(() => sortant.classList.remove('sort'), 750);
  }, 2200);
});

// Boutons : chaque lettre dans sa boîte pour le roulement au survol.
document.querySelectorAll('.bouton .lettres').forEach(l => {
  const texte = l.textContent;
  l.setAttribute('aria-label', texte);
  l.innerHTML = [...texte].map((c, i) => `<span aria-hidden="true" style="--i:${i}">${c}</span>`).join('');
});

// Diagnostic : calendrier de démonstration (jours ouvrés après aujourd'hui, puis créneaux, puis coordonnées)
document.querySelectorAll('[data-calendrier]').forEach(cal => {
  const grille = cal.querySelector('[data-grille]'), titre = cal.querySelector('[data-titre-mois]');
  const jours = cal.querySelector('.cal-jours'), blocCreneaux = cal.querySelector('.cal-creneaux'), form = cal.querySelector('.cal-form');
  const HEURES = ['9 h 00', '10 h 00', '11 h 00', '14 h 00', '15 h 00', '16 h 00'];
  const auj = new Date(); auj.setHours(0, 0, 0, 0);
  const debut = new Date(auj.getFullYear(), auj.getMonth(), 1);
  let mois = new Date(debut), jour = null;
  const fmt = (d, o) => d.toLocaleDateString('fr-FR', o);
  const dessine = () => {
    titre.textContent = fmt(mois, { month: 'long', year: 'numeric' });
    cal.querySelector('[data-mois="-1"]').disabled = mois <= debut;
    const vide = (new Date(mois.getFullYear(), mois.getMonth(), 1).getDay() + 6) % 7;
    const n = new Date(mois.getFullYear(), mois.getMonth() + 1, 0).getDate();
    grille.innerHTML = '<span></span>'.repeat(vide) + Array.from({ length: n }, (_, i) => {
      const d = new Date(mois.getFullYear(), mois.getMonth(), i + 1), ouvre = d > auj && d.getDay() % 6 !== 0;
      return `<button type="button" ${ouvre ? `class="dispo${jour && +d === +jour ? ' choisi' : ''}" data-jour="${+d}"` : 'disabled'}>${i + 1}</button>`;
    }).join('');
  };
  cal.querySelectorAll('[data-mois]').forEach(b => b.addEventListener('click', () => { mois.setMonth(mois.getMonth() + +b.dataset.mois); dessine(); }));
  grille.addEventListener('click', e => {
    const b = e.target.closest('[data-jour]'); if (!b) return;
    jour = new Date(+b.dataset.jour); dessine();
    cal.querySelector('[data-jour-choisi]').textContent = `Créneaux du ${fmt(jour, { weekday: 'long', day: 'numeric', month: 'long' })}`;
    cal.querySelector('[data-creneaux]').innerHTML = HEURES.map(h => `<button type="button">${h}</button>`).join('');
    blocCreneaux.hidden = false;
  });
  cal.querySelector('[data-creneaux]').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    cal.querySelector('[data-resume]').textContent = `Diagnostic du ${fmt(jour, { weekday: 'long', day: 'numeric', month: 'long' })} à ${b.textContent}`;
    jours.hidden = blocCreneaux.hidden = true; form.hidden = false;
  });
  form.querySelector('[data-retour]').addEventListener('click', () => { form.hidden = true; jours.hidden = blocCreneaux.hidden = false; });
  form.addEventListener('submit', e => {
    e.preventDefault();
    const manque = [...form.querySelectorAll('[required]')].find(c => !c.checkValidity());
    if (manque) { manque.reportValidity(); return; }
    form.querySelectorAll('label, .deux, .bouton, [data-retour]').forEach(el => el.hidden = true);
    form.querySelector('.merci').hidden = false;
  });
  dessine();
});

// Méthode : la ligne qui relie les cases du parcours, recalculée selon leur position réelle
document.querySelectorAll('[data-chemin]').forEach(svg => {
  const boite = svg.parentElement, trait = svg.querySelector('path');
  const trace = () => {
    const b = boite.getBoundingClientRect(), pas = [...boite.querySelectorAll('.pas')].map(e => e.getBoundingClientRect());
    svg.setAttribute('viewBox', `0 0 ${b.width} ${b.height}`);
    let d = '';
    pas.slice(1).forEach((c, i) => {
      const a = pas[i], versDroite = c.left > a.left;
      const x1 = (versDroite ? a.right : a.left)-b.left, y1 = a.top + a.height * .55-b.top;
      const x2 = c.left + c.width / 2-b.left, y2 = c.top-b.top;
      d += `M${x1} ${y1}C${x1 + (versDroite ? 140 : -140)} ${y1} ${x2} ${y2-110} ${x2} ${y2}`;
    });
    trait.setAttribute('d', d);
  };
  trace(); addEventListener('load', trace); addEventListener('resize', trace);
  if ('ResizeObserver' in window) new ResizeObserver(trace).observe(boite);
});
