// Menu qui se fonce au défilement, menu mobile, apparitions, texte qui s'allume, vidéo, cookies.
const menu = document.querySelector('.menu');
const majMenu = () => menu.classList.toggle('defile', scrollY > 30);
addEventListener('scroll', majMenu, { passive: true });
majMenu();

const burger = document.querySelector('.burger');
const nav = document.querySelector('.menu nav');
burger?.addEventListener('click', () => {
  const ouvert = nav.classList.toggle('ouvert');
  burger.setAttribute('aria-expanded', ouvert);
});
nav?.querySelectorAll('a').forEach(a => a.addEventListener('click', () => nav.classList.remove('ouvert')));

const vu = new IntersectionObserver(entrees => entrees.forEach(e => {
  if (e.isIntersecting) { e.target.classList.add('vu'); vu.unobserve(e.target); }
}), { threshold: .12 });
document.querySelectorAll('.apparait').forEach(el => vu.observe(el));

// Chaque mot s'allume quand il passe au-dessus des deux tiers de l'écran.
const mots = [...document.querySelectorAll('.revele')].flatMap(bloc => {
  bloc.innerHTML = bloc.innerHTML.replace(/(<span class="orange">)(.*?)(<\/span>)|([^\s<]+)/g,
    (m, o, txt) => o ? txt.split(' ').map(w => `<span class="mot orange">${w}</span>`).join(' ') : `<span class="mot">${m}</span>`);
  return [...bloc.querySelectorAll('.mot')];
});
const allume = () => {
  const ligne = innerHeight * 0.72;
  mots.forEach(m => m.classList.toggle('allume', m.getBoundingClientRect().top < ligne));
};
if (mots.length) { addEventListener('scroll', allume, { passive: true }); allume(); }

// Vidéo YouTube : ne charge le lecteur qu'au clic (page plus rapide).
document.querySelectorAll('.video[data-youtube]').forEach(v => {
  const id = v.dataset.youtube;
  if (!id) return;
  v.querySelector('.attente small').textContent = 'Lancer la vidéo';
  v.style.cursor = 'pointer';
  v.addEventListener('click', () => {
    v.innerHTML = `<iframe src="https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0" title="Vidéo de présentation" allow="autoplay; encrypted-media; picture-in-picture" allowfullscreen></iframe>`;
  }, { once: true });
});

// Bandeau cookies : rien n'est déposé tant que le visiteur n'a pas répondu.
const bandeau = document.querySelector('.cookies');
if (bandeau && !localStorage.getItem('cookies-choix')) bandeau.classList.add('visible');
bandeau?.querySelectorAll('[data-choix]').forEach(b => b.addEventListener('click', () => {
  localStorage.setItem('cookies-choix', b.dataset.choix);
  bandeau.classList.remove('visible');
}));

document.querySelectorAll('[data-annee]').forEach(el => el.textContent = new Date().getFullYear());

// Filtres des cas clients par secteur
document.querySelectorAll('.filtres').forEach(groupe => {
  const cartes = document.querySelectorAll('[data-liste-cas] .cas');
  groupe.addEventListener('click', e => {
    const b = e.target.closest('button[data-filtre]');
    if (!b) return;
    groupe.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x === b));
    cartes.forEach(c => { c.hidden = b.dataset.filtre !== 'Tous' && c.dataset.secteur !== b.dataset.filtre; });
  });
});
