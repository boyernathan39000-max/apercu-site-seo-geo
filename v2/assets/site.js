// Animations reprises de la page d'origine : mots qui apparaissent un par un, apparitions,
// maquettes qui s'inclinent au défilement, horloges, menu téléphone.

// Mots : chaque mot apparaît 75 ms après le précédent, 300 ms après l'entrée à l'écran.
document.querySelectorAll('[data-mots]').forEach(bloc => {
  const mots = bloc.textContent.trim().split(/\s+/);
  bloc.innerHTML = mots.map((m, i) => `<span class="mot" style="transition-delay:${300 + i * 75}ms">${m}</span>`).join(' ');
});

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
