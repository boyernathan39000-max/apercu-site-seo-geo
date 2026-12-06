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
  const blocs = [...document.querySelectorAll('main > *')].filter(b => b.offsetHeight);
  // un clair collé à un foncé commence (ou finit) au bord exact du foncé : la marge crème passe dans le clair
  blocs.forEach(b => { ['margin-top', 'padding-top', 'margin-bottom', 'padding-bottom'].forEach(x => b.style.removeProperty(x)); delete b.dataset.absorbe; delete b.dataset.chevauche; });
  const met = (b, x, v) => b.style.setProperty(x, v + 'px', 'important');
  // deux foncés collés : le second chevauche le premier d'un pixel, la jointure (souvent à une fraction de pixel) ne laisse plus de trait sur les bandes
  blocs.forEach((b, i) => { const av = blocs[i - 1]; if (av && b.matches(SOMBRE) && av.matches(SOMBRE)) { met(b, 'margin-top', parseFloat(getComputedStyle(b).marginTop) - 1); met(b, 'padding-top', parseFloat(getComputedStyle(b).paddingTop) + 1); b.dataset.chevauche = ''; } });
  blocs.forEach((b, i) => {
    if (b.matches(SOMBRE)) return;
    const av = blocs[i - 1], ap = blocs[i + 1], s = getComputedStyle(b);
    if (av && av.matches(SOMBRE)) { const g = b.getBoundingClientRect().top - av.getBoundingClientRect().bottom; if (g > 0) { met(b, 'margin-top', -g); met(b, 'padding-top', parseFloat(s.paddingTop) + g); b.dataset.absorbe = g; } }
    if (ap && ap.matches(SOMBRE)) { const g = ap.getBoundingClientRect().top - b.getBoundingClientRect().bottom; if (g > 0) { met(b, 'margin-bottom', -g); met(b, 'padding-bottom', parseFloat(s.paddingBottom) + g); } }
  });
  const runs = []; let cur = null;
  for (const b of blocs) { const s = b.matches(SOMBRE); if (cur && cur.s === s) cur.m.push(b); else runs.push(cur = { s, m: [b] }); }
  // une seule paire par écran : la paire d'une suite trop proche de la précédente est masquée (la première est gardée)
  let dernierBas = -Infinity;
  runs.forEach((r, n) => {
    const R = r.m.map(m => m.getBoundingClientRect());
    // data-sans-bandes : les premiers blocs de la suite ainsi marqués n'ont pas de bandes, la paire commence au bloc suivant (accueil : la méthode)
    let d0 = 0; while (d0 < r.m.length - 1 && r.m[d0].hasAttribute('data-sans-bandes')) d0++;
    const haut = R[d0].top, gauche = Math.min(...R.map(x => x.left)), large = Math.max(...R.map(x => x.right)) - gauche;
    // fin des bandes : un élément marqué data-fin-bandes (capture sous le héros de l'accueil) arrête la paire
    const fin = r.m.map(m => m.querySelector('[data-fin-bandes]')).find(Boolean);
    const bas = fin ? fin.getBoundingClientRect().top : R[R.length - 1].bottom, h = bas - haut;
    const modele = r.m.map(m => m.querySelector(':scope > div.bandes, :scope > .heros > div.bandes')).find(Boolean);
    const garde = !!modele;
    if (garde) dernierBas = bas;
    // longue suite : la paire traverse en diagonale, du quart droit en haut vers la gauche en bas
    const droite = !r.s || r.m[0].matches('.heros, .haut-accueil') ? .18 * large : Math.max(.04 * large, Math.min(.18 * large, large * .5 - .364 * h));
    r.m.forEach((m, k) => {
      const y = R[k].top - haut, yf = R[k].top - R[0].top;
      m.style.setProperty('--suite-y', yf + 'px'); m.style.setProperty('--suite-h', R[R.length - 1].bottom - R[0].top + 'px');
      m.style.setProperty('--suite-x', R[k].left - gauche + 'px'); m.style.setProperty('--suite-w', large + 'px');
      m.style.setProperty('--suite-bas', R[R.length - 1].bottom - R[k].bottom + 'px');
      m.querySelectorAll(':scope > div.bandes, :scope > .heros > div.bandes').forEach(x => { if (x !== modele && !x.dataset.suite) x.remove(); });
      if (!modele || k < d0) { m.querySelector(':scope > div.bandes[data-suite]')?.remove(); return; }
      let bd = m.querySelector(':scope > div.bandes[data-suite]');
      if (!bd) { bd = modele.cloneNode(true); bd.dataset.suite = n; bd.classList.remove('gauche'); m.prepend(bd); }
      Object.assign(bd.style, { top: -y + 'px', height: h + 'px', left: gauche - R[k].left + 'px', width: large + 'px', right: 'auto', bottom: 'auto', visibility: '' });
      bd.style.setProperty('--droite', droite + 'px');
      bd.hidden = !garde || y >= h;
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

// Diagnostic : planning de démonstration (un jour, puis ses heures par demi-heure, puis les coordonnées)
document.querySelectorAll('[data-calendrier]').forEach(cal => {
  const grille = cal.querySelector('[data-grille]'), titre = cal.querySelector('[data-titre-mois]');
  const corps = cal.querySelector('.plan-corps'), form = cal.querySelector('.cal-form'), boite = cal.querySelector('[data-creneaux]');
  const HEURES = Array.from({ length: 20 }, (_, i) => `${String(9 + Math.floor(i / 2)).padStart(2, '0')}:${i % 2 ? '30' : '00'}`);
  const auj = new Date(); auj.setHours(0, 0, 0, 0);
  const debut = new Date(auj.getFullYear(), auj.getMonth(), 1);
  let mois = new Date(debut), jour = null;
  const fmt = (d, o) => d.toLocaleDateString('fr-FR', o);
  const pris = (d, i) => ((d.getDate() * 7 + d.getMonth() * 3 + i * 5) % 9) < 3; // démonstration : quelques heures déjà prises
  const etape = n => cal.querySelectorAll('[data-etape]').forEach(e => e.classList.toggle('actif', +e.dataset.etape <= n));
  const dessine = () => {
    titre.textContent = fmt(mois, { month: 'long', year: 'numeric' });
    cal.querySelector('[data-mois="-1"]').disabled = mois <= debut;
    const vide = (new Date(mois.getFullYear(), mois.getMonth(), 1).getDay() + 6) % 7;
    const n = new Date(mois.getFullYear(), mois.getMonth() + 1, 0).getDate();
    grille.innerHTML = '<span></span>'.repeat(vide) + Array.from({ length: n }, (_, i) => {
      const d = new Date(mois.getFullYear(), mois.getMonth(), i + 1), ouvre = d > auj && d.getDay() % 6 !== 0;
      return `<button type="button" ${ouvre ? `class="dispo${jour && +d === +jour ? ' choisi' : ''}" data-jour="${+d}" aria-label="${fmt(d, { weekday: 'long', day: 'numeric', month: 'long' })}"` : 'disabled'}>${i + 1}</button>`;
    }).join('');
  };
  cal.querySelectorAll('[data-mois]').forEach(b => b.addEventListener('click', () => { mois.setMonth(mois.getMonth() + +b.dataset.mois); dessine(); }));
  grille.addEventListener('click', e => {
    const b = e.target.closest('[data-jour]'); if (!b) return;
    jour = new Date(+b.dataset.jour); dessine();
    const t = cal.querySelector('[data-jour-choisi]'), j = fmt(jour, { weekday: 'long', day: 'numeric', month: 'long' });
    t.textContent = j.charAt(0).toUpperCase() + j.slice(1); t.hidden = false;
    cal.querySelector('[data-invite]').hidden = true; cal.querySelector('[data-legende]').hidden = false;
    boite.innerHTML = HEURES.map((h, i) => pris(jour, i) ? `<button type="button" class="pris" disabled aria-label="${h}, pris">${h}</button>` : `<button type="button" class="libre">${h}</button>`).join('');
  });
  boite.addEventListener('click', e => {
    const b = e.target.closest('button.libre'); if (!b) return;
    cal.querySelector('[data-resume]').textContent = `Diagnostic du ${fmt(jour, { weekday: 'long', day: 'numeric', month: 'long' })} à ${b.textContent}`;
    corps.hidden = true; form.hidden = false; etape(2);
  });
  form.querySelector('[data-retour]').addEventListener('click', () => { form.hidden = true; corps.hidden = false; etape(1); });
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

// Carrousels de résultats (série 3, 06/12/2026), même principe que « Nos réalisations » du site d'OBT :
// trois copies de la série, on démarre au milieu et on recale sans transition quand on en sort.
document.querySelectorAll('[data-carrousel]').forEach(root => {
  const piste = root.querySelector('[data-car-piste]'), vue = root.querySelector('.car-vue');
  const origine = [...piste.children], n = origine.length; if (!n) return;
  const copie = () => { const f = document.createDocumentFragment(); origine.forEach(o => { const c = o.cloneNode(true); c.dataset.carCopie = ''; f.appendChild(c); }); return f; };
  piste.prepend(copie()); piste.append(copie());
  const diapos = [...piste.children]; let i = n, garde;
  const place = (anime) => {
    const a = diapos[i]; piste.style.transition = anime ? '' : 'none';
    const dx = (vue.clientWidth - a.offsetWidth) / 2 - a.offsetLeft;
    piste.style.transform = 'translateX(' + dx + 'px)';
    if (!anime) { void piste.offsetWidth; piste.style.transition = ''; }
    diapos.forEach((d, k) => { d.setAttribute('aria-hidden', k === i ? 'false' : 'true'); d.classList.toggle('proche', k === i - 1 || k === i + 1); });
  };
  const recale = () => { const avant = i; while (i < n) i += n; while (i >= 2 * n) i -= n; if (i !== avant) place(false); };
  const va = (p) => { const s = i + p; if (s < 0 || s >= 3 * n) return; i = s; place(true); clearTimeout(garde); garde = setTimeout(recale, 1000); };
  piste.addEventListener('transitionend', e => { if (e.target === piste && e.propertyName === 'transform') recale(); });
  root.querySelector('[data-car-prec]').addEventListener('click', () => va(-1));
  root.querySelector('[data-car-suiv]').addEventListener('click', () => va(1));
  root.addEventListener('keydown', e => { if (e.key === 'ArrowLeft') va(-1); if (e.key === 'ArrowRight') va(1); });
  let t; addEventListener('resize', () => { clearTimeout(t); t = setTimeout(() => place(false), 120); });
  place(false); addEventListener('load', () => place(false));
});
