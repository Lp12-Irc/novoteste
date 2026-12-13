'use strict';

const header = document.querySelector('.top');
const nav = document.getElementById('mobileNav');
const navLinks = Array.from(nav.querySelectorAll('a'));
const toggle = document.getElementById('menuBtn');
const smallScreen = window.matchMedia('(max-width: 920px)');

function setMenu(open) {
  nav.classList.toggle('is-open', open);
  toggle.setAttribute('aria-expanded', String(open));
  toggle.setAttribute('aria-label', open ? 'Fechar menu' : 'Abrir menu');
}

toggle.addEventListener('click', event => {
  const open = !nav.classList.contains('is-open');
  setMenu(open);
  if (open && event.detail === 0) nav.querySelector('a').focus();
});
nav.addEventListener('keydown', event => {
  if (!nav.classList.contains('is-open') || !['ArrowDown', 'ArrowUp'].includes(event.key)) return;
  event.preventDefault();
  const direction = event.key === 'ArrowDown' ? 1 : -1;
  const destination = (navLinks.indexOf(document.activeElement) + direction + navLinks.length) % navLinks.length;
  navLinks[destination].focus();
});
document.addEventListener('click', event => {
  if (nav.classList.contains('is-open') && !toggle.contains(event.target)) setMenu(false);
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && nav.classList.contains('is-open')) {
    setMenu(false);
    toggle.focus();
  }
});
header.addEventListener('focusout', event => {
  if (event.relatedTarget && !header.contains(event.relatedTarget)) setMenu(false);
});
smallScreen.addEventListener('change', () => setMenu(false));
window.addEventListener('hashchange', () => setMenu(false));

// Sinaliza a seção visível sem reescrever a URL usada na campanha.
const sections = Array.from(document.querySelectorAll('main > section'));
let current;
function markSection() {
  const line = header.offsetHeight + Math.min(70, innerHeight * .15);
  const atEnd = scrollY + innerHeight >= document.documentElement.scrollHeight - 2;
  const active = atEnd ? sections[sections.length - 1]
    : sections.filter(section => section.getBoundingClientRect().top <= line).pop();
  if (active === current) return;
  current = active;
  for (const link of navLinks) {
    if (active && link.hash === '#' + active.id) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  }
}
window.addEventListener('scroll', markSection, { passive: true });
window.addEventListener('resize', markSection);
markSection();

// A imagem da capa só muda por ação do visitante.
const photos = Array.from(document.querySelectorAll('.hero-photo'));
const controls = document.querySelector('.gallery');
const position = document.getElementById('frame');
const track = controls.querySelector('.progress i');
const caption = document.getElementById('legenda');
let photoIndex = 0;
let requested = 0;
async function changePhoto(step) {
  requested = (requested + step + photos.length) % photos.length;
  const next = requested;
  const image = photos[next].querySelector('img');
  photos[next].hidden = false;
  image.loading = 'eager';
  if (!image.complete || !image.naturalWidth) {
    try {
      await image.decode();
    } catch {
      if (next === requested) {
        requested = photoIndex;
        caption.textContent = 'Não foi possível carregar a foto.';
      }
      return;
    }
  }
  if (next !== requested) return;
  photoIndex = next;
  photos.forEach((photo, index) => {
    photo.classList.toggle('is-current', index === photoIndex);
    photo.setAttribute('aria-hidden', String(index !== photoIndex));
  });
  position.textContent = String(photoIndex + 1).padStart(2, '0');
  track.style.transform = 'translateX(' + photoIndex * 100 + '%)';
  caption.textContent = 'Foto ' + (photoIndex + 1) + ' de ' + photos.length + '. ' + photos[photoIndex].querySelector('img').alt;
}
controls.hidden = false;
controls.querySelectorAll('button').forEach(button => {
  button.addEventListener('click', () => changePhoto(Number(button.dataset.step)));
});

controls.addEventListener('keydown', event => {
  if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
    event.preventDefault();
    changePhoto(event.key === 'ArrowLeft' ? -1 : 1);
  }
});

const hero = document.getElementById('inicio');
let startPoint;
hero.addEventListener('touchstart', event => {
  startPoint = event.touches.length === 1 && !event.target.closest('a,button') ? event.touches[0] : null;
}, { passive: true });
hero.addEventListener('touchend', event => {
  if (!startPoint) return;
  const dx = event.changedTouches[0].clientX - startPoint.clientX;
  const dy = event.changedTouches[0].clientY - startPoint.clientY;
  if (Math.abs(dx) > 48 && Math.abs(dx) > 2 * Math.abs(dy)) changePhoto(dx < 0 ? 1 : -1);
  startPoint = null;
}, { passive: true });

const form = document.getElementById('pedido');
const originField = document.getElementById('origem');
const destinationField = document.getElementById('destino');
const itemField = document.getElementById('item');
const directLink = document.querySelector('.main-cta');
form.hidden = false;
for (const link of document.querySelectorAll('[data-example]')) {
  link.addEventListener('click', () => {
    itemField.placeholder = link.dataset.example;
  });
}

document.getElementById('trocar').addEventListener('click', () => {
  [originField.value, destinationField.value] = [destinationField.value, originField.value];
});

// Não persiste os campos. A mensagem segue para o WhatsApp para revisão.
form.addEventListener('submit', event => {
  event.preventDefault();
  const message = [
    'Olá, Objetivo Express! Gostaria de um orçamento.',
    'Coleta em ' + originField.value.trim(),
    'Entrega em ' + destinationField.value.trim(),
    'Preciso enviar ' + itemField.value.trim(),
    'Qual seria o valor e o prazo?'
  ].join('\n');
  const url = new URL(directLink.href);
  url.searchParams.set('text', message);
  window.open(url.href, '_blank', 'noopener,noreferrer');
});
